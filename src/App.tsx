/**
 * Eraser Fight Arena — GitHub Pages Edition.
 * penfight.xyz inspired UI: warm desk background, cream ruled-paper notebook,
 * ink-blue & red accents, Patrick Hand + Anton fonts, hand-drawn buttons.
 *
 * Routing between menu / lobby / playing / results / settings.
 * Centralizes WebRTC peer (manual offer/answer codes), Matter.js host
 * simulation, canvas renderer, and game loop. No backend.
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

  const createPeer = useCallback((r: 'host' | 'client') => {
    const p = new EraserPeer();
    peerRef.current = p;
    const sync = new GameSynchronizer(
      { send: (m: GameMessage) => p.send(m) },
      {
        onState: (snap: any) => {
          setTurn(snap.turn);
          setRound(snap.round);
          setScores(snap.scores);
        },
        onRoundEnd: (winner: 'local' | 'remote' | null, s: { local: number; remote: number }, rnd: number) => {
          setScores(s);
          setRound(rnd + 1);
          setTurn(winner === 'local' ? 'remote' : 'local');
          notify(winner === 'local' ? 'You won the round!' : 'Opponent won the round');
        },
        onMatchEnd: (winner: 'local' | 'remote' | null, st: any) => {
          setMatchWinner(winner);
          setPhase('results');
          if (winner === 'local') incrementMatchWins();
        },
      },
      { sendIntervalMs: 20 }
    );
    syncRef.current = sync;

    p.connect(r, {
      onMessage: (msg: GameMessage) => {
        switch (msg.type) {
          case 'hello':
            setOpponentName(msg.name);
            break;
          case 'level-select':
            if (selectedLevel !== msg.levelId) setSelectedLevel(msg.levelId);
            break;
          case 'state':
            snapshotRef.current = msg.snapshot;
            syncRef.current?.handleMessage(msg);
            break;
          case 'match-end':
            setMatchWinner(msg.winner as 'local' | 'remote' | null);
            setPhase('results');
            break;
          default:
            break;
        }
      },
      onStatusChange: (s: 'disconnected' | 'connecting' | 'connected' | 'failed') => setConnStatus(s),
      onCodeReady: (code: string) => {
        setMyConnectionCode(code);
        notify('Offer code generated — send it to your friend');
      },
      onAnswerReady: (code: string) => {
        setPendingAnswerCode(code);
        notify('Answer code generated — send it back to the host');
      },
    });
    return p;
  }, [setConnStatus, setMyConnectionCode, setPendingAnswerCode, setOpponentName, setSelectedLevel, setTurn, setRound, setScores, setMatchWinner, setPhase, incrementMatchWins, notify, selectedLevel]);

  const startHost = useCallback(() => {
    const p = createPeer('host');
    setRole('host');
    setConnStatus('connecting');
    setPhase('lobby');
  }, [createPeer, setRole, setConnStatus, setPhase]);

  const startClient = useCallback(() => {
    setRole('client');
    setConnStatus('connecting');
    setPhase('lobby');
  }, [setRole, setConnStatus, setPhase]);

  const joinWithOffer = useCallback((code: string) => {
    if (!peerRef.current) createPeer('client');
    const p = peerRef.current!;
    p.setOfferCode(code).then(() => setMyConnectionCode(code));
  }, [createPeer, setMyConnectionCode]);

  const setAnswer = useCallback((code: string) => {
    peerRef.current?.setAnswerCode(code);
  }, []);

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
          onCreateMatch={startHost}
          onJoinMatch={startClient}
          onPlayOnline={startClient}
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
          onCreateHost={startHost}
          onJoinWithOffer={joinWithOffer}
          onSetAnswer={setAnswer}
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
