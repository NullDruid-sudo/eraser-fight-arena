/**
 * Results screen — penfight diary style.
 */

import React from 'react';
import { useGameStore } from '@/store/useGameStore';

interface ResultsProps {
  winner: 'local' | 'remote' | null;
  levelName: string;
  localRoundWins: number;
  remoteRoundWins: number;
  localFlicks: number;
  remoteFlicks: number;
  onRematch: () => void;
  onMenu: () => void;
}

export const Results: React.FC<ResultsProps> = ({
  winner,
  levelName,
  localRoundWins,
  remoteRoundWins,
  localFlicks,
  remoteFlicks,
  onRematch,
  onMenu,
}) => {
  const { stats } = useGameStore();
  const isWinner = winner === 'local';
  const isDraw = winner === null;

  return (
    <div className="pf-diary">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 14 }}>
        <span
          style={{
            fontFamily: "'Anton', sans-serif",
            fontSize: 26,
            color: isWinner ? '#4ade80' : isDraw ? 'rgba(36, 66, 143, 0.66)' : '#bf3b2b',
          }}
        >
          🏆
        </span>
        <h2
          style={{
            color: isWinner ? '#4ade80' : isDraw ? 'rgba(36, 66, 143, 0.66)' : '#bf3b2b',
            fontFamily: "'Anton', sans-serif",
            fontSize: 'clamp(34px, 10vw, 48px)',
            fontWeight: 400,
            lineHeight: 0.96,
            letterSpacing: '0.035em',
            textTransform: 'uppercase',
          }}
        >
          {isWinner ? 'You win!' : isDraw ? 'Draw' : 'Defeat'}
        </h2>
      </div>

      <div style={{ marginBottom: 10 }}>
        <p style={{ fontSize: 15, color: 'rgba(36, 66, 143, 0.66)', marginBottom: 6 }}>
          Arena: {levelName}
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <div
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 0,
              background: isWinner ? 'rgba(34, 211, 238, 0.12)' : 'rgba(34, 211, 238, 0.06)',
              border: `1.5px solid ${isWinner ? '#22d3ee' : 'rgba(34, 211, 238, 0.3)'}`,
            }}
          >
            <p style={{ fontSize: 11, color: '#22d3ee', marginBottom: 2, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: "'Anton', sans-serif" }}>
              You
            </p>
            <p style={{ fontSize: 28, fontWeight: 600, color: isWinner ? '#22d3ee' : '#24428f' }}>{localRoundWins}</p>
            <p style={{ fontSize: 12, color: 'rgba(36, 66, 143, 0.66)', marginTop: 2 }}>Flicks: {localFlicks}</p>
          </div>
          <div
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 0,
              background: winner === 'remote' ? 'rgba(244, 114, 182, 0.12)' : 'rgba(244, 114, 182, 0.06)',
              border: `1.5px solid ${winner === 'remote' ? '#f472b6' : 'rgba(244, 114, 182, 0.3)'}`,
            }}
          >
            <p style={{ fontSize: 11, color: '#f472b6', marginBottom: 2, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: "'Anton', sans-serif" }}>
              Opponent
            </p>
            <p style={{ fontSize: 28, fontWeight: 600, color: winner === 'remote' ? '#f472b6' : '#24428f' }}>{remoteRoundWins}</p>
            <p style={{ fontSize: 12, color: 'rgba(36, 66, 143, 0.66)', marginTop: 2 }}>Flicks: {remoteFlicks}</p>
          </div>
        </div>
      </div>

      <hr style={{ border: 0, borderTop: '1px solid rgba(36, 66, 143, 0.26)', margin: '14px 0' }} />

      <div style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 8px 3px',
              border: '1.5px solid #24428f',
              color: '#24428f',
              fontFamily: "'Anton', sans-serif",
              fontSize: 11,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
            }}
          >
            {stats.matchesPlayed + 1} Matches
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 8px 3px',
              border: '1.5px solid #4ade80',
              color: '#4ade80',
              fontFamily: "'Anton', sans-serif",
              fontSize: 11,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
            }}
          >
            {stats.roundWins + (isWinner ? 1 : 0)} Round wins
          </span>
        </div>
      </div>

      {isWinner && (
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', color: '#22d3ee' }}>
          <span style={{ fontSize: 16 }}>✓</span>
          <p style={{ fontSize: 15, fontWeight: 600, fontFamily: "'Patrick Hand', cursive" }}>
            Victory recorded — progression saved locally
          </p>
        </div>
      )}

      <div style={{ marginTop: 22, display: 'flex', gap: 10 }}>
        <button
          className="pf-btn-outline"
          onClick={onRematch}
          disabled={!winner}
          style={{
            flex: 1,
            padding: '9px 8px 7px',
            fontSize: 15,
            minHeight: 'auto',
          }}
        >
          Rematch
        </button>
        <button
          className="pf-btn secondary"
          onClick={onMenu}
          style={{ flex: 1, padding: '10px 8px 8px', fontSize: 15, minHeight: 'auto' }}
        >
          Main Menu
        </button>
      </div>
    </div>
  );
};
