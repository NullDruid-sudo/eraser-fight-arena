/**
 * In-game HUD — penfight style.
 * Minimal: turn slip/cue at the bottom, score chips top corners.
 * The canvas itself is full-screen; this is HTML overlay only.
 */

import React from 'react';
import { useGameStore } from '@/store/useGameStore';

interface GameHUDProps {
  localName: string;
  remoteName: string;
  localColor: string;
  remoteColor: string;
  turn: 'local' | 'remote';
  round: number;
  scores: { local: number; remote: number };
  power: number; // 0..1
  aiming: boolean;
  onPauseToggle: () => boolean;
  paused: boolean;
  onRematch: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  localName,
  remoteName,
  localColor,
  remoteColor,
  turn,
  round,
  scores,
  power,
  aiming,
  onPauseToggle,
  paused,
  onRematch,
}) => {
  const anchorRef = React.useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const handlePause = () => {
    const nowPaused = onPauseToggle();
    setMenuOpen(nowPaused);
  };

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: 16, zIndex: 60, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      {/* Top: scores */}
      <div style={{ pointerEvents: 'auto', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ minWidth: '40%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
            <span style={{ width: 8, height: 24, background: localColor, borderRadius: 2 }} />
            <strong style={{ color: localColor, fontFamily: "'Anton', sans-serif", fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{localName}</strong>
            <span
              style={{
                display: 'inline-block',
                padding: '1px 7px',
                background: '#4ade80',
                color: '#0f172a',
                fontFamily: "'Anton', sans-serif",
                fontSize: 11,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                border: '1px solid rgba(255,255,255,0.6)',
              }}
            >
              {scores.local}
            </span>
          </div>
        </div>
        <div style={{ minWidth: '40%', textAlign: 'right' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginBottom: 2 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '1px 7px',
                background: '#4ade80',
                color: '#0f172a',
                fontFamily: "'Anton', sans-serif",
                fontSize: 11,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                border: '1px solid rgba(255,255,255,0.6)',
              }}
            >
              {scores.remote}
            </span>
            <strong style={{ color: remoteColor, fontFamily: "'Anton', sans-serif", fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{remoteName}</strong>
            <span style={{ width: 8, height: 24, background: remoteColor, borderRadius: 2 }} />
          </div>
        </div>
      </div>

      {/* Center: turn slip */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          className="pf-slip show"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 14px 8px',
            transform: 'none',
            clipPath: 'none',
            borderRadius: 3,
            background: 'rgba(233, 226, 207, 0.95)',
            boxShadow: '0 2px 3px rgba(20, 12, 4, 0.3), 0 6px 12px rgba(20, 12, 4, 0.35)',
          }}
        >
          <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(36, 66, 143, 0.66)' }}>
            Round {round} &bull; Turn
          </span>
          <strong style={{ color: turn === 'local' ? '#4ade80' : '#bf3b2b', fontFamily: "'Anton', sans-serif", fontSize: 15, textTransform: 'uppercase' }}>
            {turn === 'local' ? 'YOUR FLICK' : remoteName.toUpperCase()}
          </strong>
        </div>
      </div>

      {/* Bottom: power bar */}
      <div
        style={{
          pointerEvents: 'auto',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <div style={{ width: 'min(300px, 75vw)', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(36, 66, 143, 0.66)', marginBottom: 2 }}>
            <span>Flick power</span>
            <span>{Math.round(power * 100)}%</span>
          </div>
          <div
            style={{
              height: 10,
              borderRadius: 0,
              background: 'rgba(255, 255, 255, 0.15)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.round(power * 100)}%`,
                background: power < 0.5 ? '#4ade80' : power < 0.8 ? '#fbbf24' : '#bf3b2b',
                transition: 'width 0.1s linear',
              }}
            />
          </div>
          {aiming && (
            <span style={{ fontSize: 13, color: '#22d3ee', textAlign: 'center', fontFamily: "'Patrick Hand', cursive" }}>
              Drag back to aim • Release to flick
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handlePause}
            style={{
              width: 46,
              height: 46,
              borderRadius: '50%',
              border: '1.5px solid #24428f',
              background: 'rgba(15, 23, 42, 0.55)',
              color: '#f8fafc',
              fontSize: 20,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {paused ? '▶' : '⏸'}
          </button>
          <button
            onClick={onRematch}
            disabled
            style={{
              padding: '7px 14px 5px',
              border: '1.5px solid #24428f',
              color: '#24428f',
              background: 'transparent',
              fontFamily: "'Anton', sans-serif",
              fontSize: 11,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              cursor: 'not-allowed',
              opacity: 0.5,
              transform: 'rotate(-0.6deg)',
            }}
          >
            Rematch
          </button>
        </div>
      </div>
    </div>
  );
};
