/**
 * Multiplayer lobby — short room codes.
 *
 * Host: creates a room → gets a 6-char code → shares it → clients join → host accepts answers.
 * Client: pastes the host's code → gets an answer code → shares it with the host → host accepts.
 * Host can accept multiple clients (star topology).
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useGameStore, LEVEL_IDS } from '@/store/useGameStore';
import { DEFAULT_ARENAS } from '@/types/game';
import { isValidRoomCode } from '@/multiplayer/signaling';

interface LobbyProps {
  onBack: () => void;
  onStartMatch: (levelId: string, role: 'host' | 'client') => void;
  role: 'host' | 'client' | 'none';
  setRole: (role: 'host' | 'client' | 'none') => void;
  connStatus: 'disconnected' | 'connecting' | 'connected' | 'failed';
  myConnectionCode: string | null;
  setMyConnectionCode: (code: string | null) => void;
  pendingAnswerCode: string | null;
  setPendingAnswerCode: (code: string | null) => void;
  opponentName: string;
  setOpponentName: (name: string) => void;
  selectedLevel: string | null;
  setSelectedLevel: (levelId: string | null) => void;
  createRoom: () => void;
  joinRoom: (code: string) => void;
  acceptAnswer: (code: string) => void;
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  disconnected: { label: 'Disconnected', color: 'rgba(36, 66, 143, 0.66)' },
  connecting: { label: 'Connecting…', color: '#c4691a' },
  connected: { label: 'Connected', color: '#4ade80' },
  failed: { label: 'Connection failed', color: '#bf3b2b' },
};

export const Lobby: React.FC<LobbyProps> = ({
  onBack,
  onStartMatch,
  role,
  setRole,
  connStatus,
  myConnectionCode,
  setMyConnectionCode,
  pendingAnswerCode,
  setPendingAnswerCode,
  opponentName,
  setOpponentName,
  selectedLevel,
  setSelectedLevel,
  createRoom,
  joinRoom,
  acceptAnswer,
}) => {
  const { profile, setProfile } = useGameStore();
  const [roomInput, setRoomInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setOpponentName(opponentName);
  }, [opponentName, setOpponentName]);

  const handleCreate = useCallback(() => {
    setError('');
    createRoom();
  }, [createRoom, setError]);

  const handleJoin = useCallback(() => {
    const code = roomInput.trim();
    if (!isValidRoomCode(code)) {
      setError('Invalid room code. Paste the code from the host.');
      return;
    }
    setError('');
    joinRoom(code);
  }, [roomInput, joinRoom, setError]);

  const handleAcceptAnswer = useCallback(() => {
    const code = (answerInput.trim() || pendingAnswerCode || '');
    if (!isValidRoomCode(code)) {
      setError('Invalid answer code.');
      return;
    }
    setError('');
    acceptAnswer(code);
  }, [answerInput, pendingAnswerCode, acceptAnswer, setError]);

  const copyCode = useCallback(() => {
    const code = myConnectionCode || pendingAnswerCode;
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setError('Code copied to clipboard');
      setTimeout(() => setError(''), 1500);
    });
  }, [myConnectionCode, pendingAnswerCode, setError]);

  const start = () => {
    if (!selectedLevel) { setError('Select an arena first'); return; }
    if (role === 'none') { setError('Create or join a room first'); return; }
    if (connStatus !== 'connected') {
      setError('Wait for the connection to establish');
      return;
    }
    onStartMatch(selectedLevel, role);
  };

  const arena = DEFAULT_ARENAS.find((a) => a.id === selectedLevel);
  const status = STATUS_LABEL[connStatus];
  const isHost = role === 'host';
  const clientCount = connStatus === 'connected' ? 1 : 0; // simplified display

  return (
    <div className="pf-diary">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <button className="pf-btn-outline" onClick={onBack} style={{ width: 46, height: 46, padding: 0, minHeight: 'auto', minWidth: 'auto', transform: 'none' }}>
          ←
        </button>
        <h2 style={{ fontFamily: "'Anton', sans-serif", fontSize: 20, fontWeight: 400, lineHeight: 1, letterSpacing: '0.1em', textTransform: 'uppercase', flex: 1 }}>
          {isHost ? 'Create Room' : 'Join Room'}
        </h2>
        <span
          style={{
            display: 'inline-block',
            fontFamily: "'Anton', sans-serif",
            fontSize: 12,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: connStatus === 'connected' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)',
          }}
        >
          {status.label}
        </span>
      </div>

      {error && (
        <div style={{ marginBottom: 12, padding: 7, background: 'rgba(191, 59, 43, 0.12)', border: '1px dashed rgba(191, 59, 43, 0.4)', color: '#bf3b2b', fontFamily: "'Patrick Hand', cursive", fontSize: 15 }}>
          {error}
        </div>
      )}

      {/* Players */}
      <div className="pf-card" style={{ padding: '8px 12px 9px', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 4 }}>
              You
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#24428f' }}>{profile.name}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
            <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 4 }}>
              Opponent
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#bf3b2b' }}>{opponentName || 'Waiting…'}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, color: connStatus === 'connected' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: connStatus === 'connected' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)', display: 'inline-block' }} />
              {status.label}
            </div>
          </div>
        </div>
      </div>

      {/* Room / connection codes */}
      <div className="pf-card" style={{ padding: '8px 12px 9px', marginBottom: 14 }}>
        <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 8 }}>
          Room code
        </div>

        {isHost ? (
          <>
            {/* Host: show the room code to share */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                className="pf-input"
                value={myConnectionCode || ''}
                readOnly
                style={{ flex: 1, fontFamily: 'monospace', fontSize: 13, textTransform: 'uppercase' }}
              />
              <button className="pf-btn ghost" onClick={copyCode} style={{ width: 86, minHeight: 36, padding: 6, fontSize: 12 }}>
                Copy
              </button>
            </div>
            <p style={{ marginBottom: 10, fontSize: 13, color: '#24428f', lineHeight: 1.4 }}>
              Share this code with your friend. They paste it to join.
            </p>

            {/* Host: accept answer codes from clients */}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="pf-input"
                placeholder="Paste client's answer code"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                style={{ flex: 1 }}
              />
              <button className="pf-btn" onClick={handleAcceptAnswer} style={{ width: 100, minHeight: 38, fontSize: 12 }}>
                Accept
              </button>
            </div>
            <p style={{ marginTop: 8, fontSize: 13, color: '#24428f', lineHeight: 1.4 }}>
              When your friend sends back their answer code, paste it here and click Accept.
            </p>
          </>
        ) : (
          <>
            {/* Client: paste host's room code */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                className="pf-input"
                placeholder="Paste host's room code"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                style={{ flex: 1 }}
              />
              <button className="pf-btn" onClick={handleJoin} style={{ width: 86, minHeight: 36, fontSize: 12 }}>
                Join
              </button>
            </div>

            {pendingAnswerCode && (
              <>
                <div style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 11, color: 'rgba(36, 66, 143, 0.66)', marginBottom: 4, display: 'block' }}>
                    Your answer code (send to host):
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="pf-input" value={pendingAnswerCode} readOnly style={{ flex: 1, fontFamily: 'monospace', fontSize: 13, textTransform: 'uppercase' }} />
                    <button className="pf-btn ghost" onClick={copyCode} style={{ width: 100, minHeight: 36, fontSize: 12 }}>
                      Copy answer
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: '#24428f', lineHeight: 1.4 }}>
                  Send this answer code to the host. They paste it and click Accept to connect you.
                </p>
              </>
            )}
          </>
        )}
      </div>

      {/* Arena selection */}
      <div className="pf-card" style={{ padding: '8px 12px 9px', marginBottom: 14 }}>
        <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 8 }}>
          Arena
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6 }}>
          {DEFAULT_ARENAS.map((a) => {
            const idx = LEVEL_IDS.indexOf(a.id);
            const unlocked = selectedLevel ? LEVEL_IDS.indexOf(selectedLevel) >= idx : idx === 0;
            const sel = selectedLevel === a.id;
            return (
              <button
                key={a.id}
                onClick={() => setSelectedLevel(a.id)}
                disabled={!unlocked}
                style={{
                  flexShrink: 0,
                  padding: '7px 12px',
                  border: `1.5px solid ${unlocked ? (sel ? '#24428f' : 'rgba(36, 66, 143, 0.35)') : 'rgba(148, 163, 184, 0.15)'}`,
                  background: sel ? '#24428f' : 'transparent',
                  color: sel ? '#f6efe0' : (unlocked ? '#24428f' : 'rgba(148, 163, 184, 0.5)'),
                  fontFamily: "'Patrick Hand', cursive",
                  fontSize: 14,
                  cursor: unlocked ? 'pointer' : 'default',
                  borderRadius: 0,
                  whiteSpace: 'nowrap',
                  opacity: unlocked ? 1 : 0.5,
                }}
              >
                {a.name}
              </button>
            );
          })}
        </div>
        {arena && (
          <p style={{ marginTop: 6, fontSize: 12.5, color: 'rgba(36, 66, 143, 0.66)' }}>{arena.description}</p>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
        <button className="pf-btn-outline" onClick={onBack} disabled={connStatus === 'connecting' || connStatus === 'connected'} style={{ flex: 1 }}>
          Cancel
        </button>
        <button className="pf-btn" onClick={start} disabled={!selectedLevel || connStatus === 'connecting'} style={{ flex: 1 }}>
          Start Match
        </button>
      </div>
    </div>
  );
};
