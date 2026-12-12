/**
 * Multiplayer lobby — penfight notebook style.
 * Host creates offer code; client pastes it and sends back an answer code.
 * Ruled paper, hand-drawn buttons, connection status slip.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useGameStore, LEVEL_IDS } from '@/store/useGameStore';
import { DEFAULT_ARENAS } from '@/types/game';
import { isValidCode } from '@/multiplayer/signaling';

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
  onCreateHost: () => void;
  onJoinWithOffer: (code: string) => void;
  onSetAnswer: (code: string) => void;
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
  onCreateHost,
  onJoinWithOffer,
  onSetAnswer,
}) => {
  const { profile, setProfile } = useGameStore();
  const [offerInput, setOfferInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setOpponentName(opponentName);
  }, [opponentName, setOpponentName]);

  const createHost = useCallback(() => {
    setError('');
    onCreateHost();
  }, [onCreateHost, setError]);

  const joinWithOffer = useCallback(() => {
    const code = offerInput.trim();
    if (!isValidCode(code)) {
      setError('Invalid connection code. Paste the offer code from the host.');
      return;
    }
    setError('');
    onJoinWithOffer(code);
  }, [offerInput, onJoinWithOffer, setError]);

  const submitAnswer = useCallback(() => {
    const code = (answerInput.trim() || pendingAnswerCode || '');
    if (!isValidCode(code)) {
      setError('Invalid answer code.');
      return;
    }
    setError('');
    onSetAnswer(code);
  }, [answerInput, pendingAnswerCode, onSetAnswer, setError]);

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
    if (role === 'none') { setError('Create or join a match first'); return; }
    onStartMatch(selectedLevel, role);
  };

  const arena = DEFAULT_ARENAS.find((a) => a.id === selectedLevel);
  const status = STATUS_LABEL[connStatus];

  return (
    <div className="pf-diary">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <button className="pf-btn-outline" onClick={onBack} style={{ width: 46, height: 46, padding: 0, minHeight: 'auto', minWidth: 'auto', transform: 'none' }}>
          ←
        </button>
        <h2 style={{ fontFamily: "'Anton', sans-serif", fontSize: 20, fontWeight: 400, lineHeight: 1, letterSpacing: '0.1em', textTransform: 'uppercase', flex: 1 }}>
          Multiplayer Lobby
        </h2>
        <span
          style={{
            display: 'inline-block',
            fontFamily: "'Anton', sans-serif",
            fontSize: 12,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: role === 'host' || role === 'client' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)',
          }}
        >
          {role === 'host' ? 'HOST' : role === 'client' ? 'CLIENT' : '—'}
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
            <div
              style={{
                display: 'inline-block',
                padding: '2px 7px',
                background: '#24428f',
                color: '#f6efe0',
                fontFamily: "'Anton', sans-serif",
                fontSize: 10,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginTop: 4,
                border: '1px solid rgba(255,255,255,0.6)',
              }}
            >
              {profile.color}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
            <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 4 }}>
              Opponent
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#bf3b2b' }}>{opponentName || 'Waiting…'}</div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 6,
                fontSize: 12,
                color: connStatus === 'connected' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)',
              }}
            >
              <span
                style={{ width: 8, height: 8, borderRadius: '50%', background: connStatus === 'connected' ? '#4ade80' : 'rgba(36, 66, 143, 0.66)', display: 'inline-block' }}
              />
              {status.label}
            </div>
          </div>
        </div>
      </div>

      {/* Connection codes */}
      <div className="pf-card" style={{ padding: '8px 12px 9px', marginBottom: 14 }}>
        <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', marginBottom: 8 }}>
          Connection code
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {role === 'host' ? (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="pf-input"
                  value={myConnectionCode || ''}
                  readOnly
                  style={{ flex: 1, fontFamily: 'monospace', fontSize: 13 }}
                />
                <button className="pf-btn ghost" onClick={copyCode} style={{ width: 86, minHeight: 36, padding: 6, fontSize: 12 }}>
                  Copy
                </button>
              </div>
              <div style={{ marginTop: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, cursor: 'pointer' }}>
                  <input
                    className="pf-input"
                    placeholder="Paste opponent's answer code"
                    value={answerInput}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button className="pf-btn" onClick={submitAnswer} style={{ width: 94, minHeight: 38, fontSize: 13 }}>
                    Submit
                  </button>
                </label>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="pf-input"
                  placeholder="Paste host's offer code"
                  value={offerInput}
                  onChange={(e) => setOfferInput(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button className="pf-btn" onClick={joinWithOffer} style={{ width: 86, minHeight: 36, fontSize: 12 }}>
                  Join
                </button>
              </div>
              {pendingAnswerCode && (
                <div style={{ marginTop: 8 }}>
                  <span style={{ fontSize: 11, color: 'rgba(36, 66, 143, 0.66)', marginBottom: 4, display: 'block' }}>
                    Your answer code (send back to host):
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="pf-input" value={pendingAnswerCode} readOnly style={{ flex: 1, fontFamily: 'monospace', fontSize: 13 }} />
                    <button className="pf-btn ghost" onClick={copyCode} style={{ width: 94, minHeight: 36, fontSize: 12 }}>
                      Copy answer
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <p style={{ marginTop: 8, fontSize: 13, color: '#24428f', lineHeight: 1.4 }}>
          {role === 'host'
            ? 'Click Create Match, copy the offer code and send it to your friend. When they reply with an answer code, paste it here and submit.'
            : "Paste the host's offer code and click Join. Then copy your answer code and send it back to the host."}
        </p>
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
