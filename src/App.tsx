/**
 * Eraser Fight Arena — GitHub Pages Edition.
 * penfight.xyz inspired UI: warm desk background, cream ruled-paper notebook,
 * ink-blue & red accents, Patrick Hand + Anton fonts, hand-drawn buttons.
 *
 * Multiplayer: short room codes (6 chars). Host creates a room, shares the code.
 * Clients join by pasting the code. Host accepts answers to establish connections.
 * Host can accept multiple clients (star topology). No backend.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CssBaseline, Snackbar, Alert } from '@mui/material';
import { theme } from '@/theme/theme';
import { ThemeProvider } from '@mui/material/styles';
import { Menu } from '@/components/Menu/Menu';
import { Lobby } from '@/components/Lobby/Lobby';
import { LevelSelector } from '@/components/LevelSelector/LevelSelector';
import { GameHUD } from '@/components/GameHUD/GameHUD';
import { Results } from '@/components/Results/Results';
import { GameScreen } from '@/components/GameScreen';
import { useGameStore } from '@/store/useGameStore';
import { EraserPeer } from '@/multiplayer/peer';
import { DEFAULT_ARENAS, type ArenaConfig } from '@/types/game';
import { matchEnd, type GameMessage } from '@/multiplayer/protocol';
import { GameSynchronizer } from '@/multiplayer/synchronization';
import { PhysicsEngine } from '@/game/engine/physicsEngine';
import '@/styles/penfight.css';

export default function App() {
  const {
    phase,
    setPhase,
    profile,
    role,
    setRole,
    connStatus,
    setConnStatus,
    myConnectionCode,
    setMyConnectionCode,
    pendingAnswerCode,
    setPendingAnswerCode,
    opponentName,
    setOpponentName,
    selectedLevel,
    setSelectedLevel,
    turn,
    setTurn,
    round,
    setRound,
    scores,
    setScores,
    matchWinner,
    setMatchWinner,
    stats,
    incrementMatchWins,
    settings,
    setSettings,
  } = useGameStore();

  const peerRef = useRef<EraserPeer | null>(null);
  const syncRef = useRef<GameSynchronizer | null>(null);
  const snapshotRef = useRef<any>(null);
  const [snack, setSnack] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const notify = (msg: string, severity: 'success' | 'error' = 'success') => {
    setSnack({ message: msg, severity });
    setTimeout(() => setSnack(null), 2500);
  };

  // ---- Create a room (host) ----
  const createRoom = useCallback(() => {
    const p = new EraserPeer();
    peerRef.current = p;
    const sync = new GameSynchronizer(
      {
        send: (m: GameMessage, clientId?: string) => p.send(m, clientId),
        broadcast: (m: GameMessage) => p.broadcast(m),
      },
      {
        onState: (snap: any) => {
          // Host doesn't apply snapshots; it generates them.
        },
        onRoundEnd: (winner: string | null, s: { local: number; remote: number }, rnd: number) => {
          setScores(s);
          setRound(rnd + 1);
          setTurn(winner === 'local' ? 'remote' : 'local');
          notify(winner === 'local' ? 'You won the round!' : 'A client won the round');
        },
        onMatchEnd: (winner: string | null, st: any) => {
          setMatchWinner(winner as 'local' | 'remote' | null);
          setPhase('results');
          if (winner === 'local') incrementMatchWins();
        },
      },
      { sendIntervalMs: 20 }
    );
    syncRef.current = sync;

    p.createRoom({
      onMessage: (msg: GameMessage, clientId: string) => {
        switch (msg.type) {
          case 'hello':
            setOpponentName(msg.name);
            break;
          case 'level-select':
            if (selectedLevel !== msg.levelId) setSelectedLevel(msg.levelId);
            break;
          case 'flick':
            // Host applies the flick to its physics simulation
            break;
          default:
            break;
        }
      },
      onStatusChange: (s) => setConnStatus(s),
      onCodeReady: (code) => {
        setMyConnectionCode(code);
        notify('Room code created — share it with your friends');
      },
      onAnswerReady: () => {},
    });

    setRole('host');
    setConnStatus('connecting');
    setPhase('lobby');
  }, [setConnStatus, setMyConnectionCode, setPendingAnswerCode, setOpponentName, setSelectedLevel, setTurn, setRound, setScores, setMatchWinner, setPhase, incrementMatchWins, notify, selectedLevel]);

  // ---- Join a room (client) ----
  const joinRoom = useCallback((code: string) => {
    const p = new EraserPeer();
    peerRef.current = p;
    const sync = new GameSynchronizer(
      {
        send: (m: GameMessage) => p.send(m),
        broadcast: () => {}, // client doesn't broadcast
      },
      {
        onState: (snap: any) => {
          setTurn(snap.turn);
          setRound(snap.round);
          setScores(snap.scores);
        },
        onRoundEnd: (winner: string | null, s: { local: number; remote: number }, rnd: number) => {
          setScores(s);
          setRound(rnd + 1);
          setTurn(winner === 'local' ? 'remote' : 'local');
          notify(winner === 'local' ? 'You won the round!' : 'Opponent won the round');
        },
        onMatchEnd: (winner: string | null, st: any) => {
          setMatchWinner(winner as 'local' | 'remote' | null);
          setPhase('results');
        },
      },
      { sendIntervalMs: 20 }
    );
    syncRef.current = sync;

    p.joinRoom(code, {
      onMessage: (msg: GameMessage) => {
        switch (msg.type) {
          case 'hello':
            setOpponentName(msg.name);
            break;
          case 'level-select':
            if (selectedLevel !== msg.levelId) setSelectedLevel(msg.levelId);
            break;
          default:
            break;
        }
      },
      onStatusChange: (s) => setConnStatus(s),
      onCodeReady: () => {},
      onAnswerReady: (code) => {
        setPendingAnswerCode(code);
        notify('Answer code generated — send it to the host');
      },
    });

    setRole('client');
    setConnStatus('connecting');
    setPhase('lobby');
  }, [setConnStatus, setPendingAnswerCode, setOpponentName, setSelectedLevel, setTurn, setRound, setScores, setMatchWinner, setPhase, notify, selectedLevel]);

  // ---- Host accepts an answer code from a client ----
  const acceptAnswer = useCallback((code: string) => {
    peerRef.current?.acceptAnswer(code).then(() => {
      setPendingAnswerCode(null);
      notify('Client connected');
    });
  }, [setPendingAnswerCode, notify]);

  const startMatch = useCallback((levelId: string, r: 'host' | 'client') => {
    const level = DEFAULT_ARENAS.find((a: ArenaConfig) => a.id === levelId);
    if (!level) return;
    setSelectedLevel(levelId);
    setScores({ local: 0, remote: 0 });
    setRound(1);
    setTurn('local');
    setMatchWinner(null);
    setPhase('playing');
  }, [setSelectedLevel, setScores, setRound, setTurn, setMatchWinner, setPhase]);

  const endMatch = useCallback((winner: 'local' | 'remote' | null) => {
    setMatchWinner(winner);
    setPhase('results');
    if (winner === 'local') incrementMatchWins();
    peerRef.current?.send(matchEnd(winner, { localFlicks: 0, remoteFlicks: 0 }));
  }, [setMatchWinner, setPhase, incrementMatchWins]);

  const backToMenu = useCallback(() => {
    peerRef.current?.disconnect();
    syncRef.current = null;
    setPhase('menu');
    setRole('none');
    setConnStatus('disconnected');
    setMyConnectionCode(null);
    setPendingAnswerCode(null);
    setSelectedLevel(null);
    setMatchWinner(null);
  }, [setPhase, setRole, setConnStatus, setMyConnectionCode, setPendingAnswerCode, setSelectedLevel, setMatchWinner]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="pf-desk" />
      <div className="pf-vignette" />

      {snack && (
        <Snackbar anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} open autoHideDuration={2500}
          onClose={() => setSnack(null)}
        >
          <Alert onClose={() => setSnack(null)} severity={snack.severity} sx={{ width: 'full' }}>
            {snack.message}
          </Alert>
        </Snackbar>
      )}

      {phase === 'menu' && (
        <Menu
          onCreateMatch={createRoom}
          onJoinMatch={() => setPhase('lobby')}
          onPlayOnline={() => setPhase('lobby')}
          onSelectLevel={(id: string) => setSelectedLevel(id)}
          onOpenProfile={() => {}}
          onOpenSettings={() => setPhase('settings')}
        />
      )}

      {phase === 'lobby' && selectedLevel ? (
        <Lobby
          onBack={backToMenu}
          onStartMatch={(levelId: string, r: 'host' | 'client') => startMatch(levelId, r)}
          role={role}
          setRole={setRole}
          connStatus={connStatus}
          myConnectionCode={myConnectionCode}
          setMyConnectionCode={setMyConnectionCode}
          pendingAnswerCode={pendingAnswerCode}
          setPendingAnswerCode={setPendingAnswerCode}
          opponentName={opponentName}
          setOpponentName={setOpponentName}
          selectedLevel={selectedLevel}
          setSelectedLevel={setSelectedLevel}
          createRoom={createRoom}
          joinRoom={joinRoom}
          acceptAnswer={acceptAnswer}
        />
      ) : null}

      {phase === 'lobby' && !selectedLevel && (
        <LevelSelector onClose={backToMenu} onSelect={(id: string) => setSelectedLevel(id)} selectedLevel={selectedLevel} />
      )}

      {phase === 'playing' && selectedLevel && peerRef.current && syncRef.current && (
        <GameScreen
          level={DEFAULT_ARENAS.find((a: ArenaConfig) => a.id === selectedLevel) as ArenaConfig}
          role={role as 'host' | 'client'}
          peer={peerRef.current}
          sync={syncRef.current}
          snapshot={snapshotRef}
          profile={profile}
          opponentName={opponentName}
          onMatchEnd={endMatch}
        />
      )}

      {phase === 'results' && (
        <Results
          winner={matchWinner}
          levelName={(DEFAULT_ARENAS.find((a: ArenaConfig) => a.id === selectedLevel)?.name) || 'Arena'}
          localRoundWins={scores.local}
          remoteRoundWins={scores.remote}
          localFlicks={0}
          remoteFlicks={0}
          onRematch={() => {
            setMatchWinner(null);
            setScores({ local: 0, remote: 0 });
            setRound(1);
            setTurn('local');
            setPhase('playing');
          }}
          onMenu={backToMenu}
        />
      )}

      {phase === 'settings' && (
        <SettingsPanel settings={settings} setSettings={setSettings} onBack={() => setPhase('menu')} />
      )}
    </ThemeProvider>
  );
}

function SettingsPanel({ settings, setSettings, onBack }: { settings: any; setSettings: any; onBack: () => void }) {
  return (
    <div className="pf-diary">
      <div className="pf-section-title"><h2>Settings</h2></div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, cursor: 'pointer' }}>
          <input
            type="checkbox"
            defaultChecked={settings.sound}
            onChange={() => setSettings({ sound: !settings.sound })}
            style={{ width: 20, height: 20, accentColor: '#24428f' }}
          />
          <span>Sound</span>
        </label>
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, cursor: 'pointer' }}>
          <input
            type="checkbox"
            defaultChecked={settings.music}
            onChange={() => setSettings({ music: !settings.music })}
            style={{ width: 20, height: 20, accentColor: '#24428f' }}
          />
          <span>Music</span>
        </label>
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, cursor: 'pointer' }}>
          <input
            type="checkbox"
            defaultChecked={settings.reducedMotion}
            onChange={() => setSettings({ reducedMotion: !settings.reducedMotion })}
            style={{ width: 20, height: 20, accentColor: '#24428f' }}
          />
          <span>Reduced motion</span>
        </label>
      </div>
      <button className="pf-btn ghost" onClick={onBack} style={{ marginTop: 12 }}>Back</button>
    </div>
  );
}
