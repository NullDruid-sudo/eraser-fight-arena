/**
 * Main menu — penfight.xyz inspired home page.
 * Ruled-paper notebook, profile header, play modes, rivals list, ranking.
 */

import React from 'react';
import { useGameStore } from '@/store/useGameStore';
import { DEFAULT_ARENAS, DEFAULT_PLAYER } from '@/types/game';

interface MenuProps {
  onCreateMatch: () => void;
  onJoinMatch: () => void;
  onPlayOnline: () => void;
  onSelectLevel: (levelId: string) => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export const Menu: React.FC<MenuProps> = ({
  onCreateMatch,
  onJoinMatch,
  onPlayOnline,
  onSelectLevel,
  onOpenProfile,
  onOpenSettings,
}) => {
  const { profile, setProfile, stats, unlockedLevels, isLevelUnlocked } = useGameStore();

  return (
    <div className="pf-diary">
      {/* Brand / header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
        <div className="pf-brand" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 46, color: '#24428f' }}>
          <span className="pf-mark" style={{ display: 'block', width: 'auto', height: 22 }} />
          <h1 style={{ margin: 0, fontFamily: "'Anton', sans-serif", fontSize: 19, fontWeight: 400, lineHeight: 1, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            ERASER FIGHT
          </h1>
        </div>
        <button
          className="pf-btn-outline"
          onClick={onOpenSettings}
          style={{ width: 46, height: 46, padding: 0, minHeight: 'auto', minWidth: 'auto', transform: 'none' }}
        >
          ⚙
        </button>
      </div>

      {/* Profile */}
      <div className="pf-home-profile" style={{ marginTop: 'clamp(17px, 4.5vh, 34px)' }}>
        <h2
          style={{
            display: 'flex',
            alignItems: 'center',
            maxWidth: 'calc(100% - 12px)',
            color: '#24428f',
            fontSize: 'clamp(34px, 10vw, 48px)',
            fontWeight: 400,
            lineHeight: 0.96,
            letterSpacing: '0.035em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {profile.name}
        </h2>
        <div
          className="pf-home-standing"
          style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 4, marginTop: 9, fontSize: 'clamp(17px, 4.8vw, 21px)', lineHeight: 1.15 }}
        >
          <strong style={{ color: '#bf3b2b', fontWeight: 400 }}>{stats.matchWins}</strong>
          <span style={{ color: 'rgba(36, 66, 143, 0.66)' }}>{` / ${stats.matchesPlayed} matches`}</span>
        </div>

        <div className="pf-home-progress" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
            <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(90, 103, 136, 0.55)', flexShrink: 0 }}>
              Unlocked arenas
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              {unlockedLevels.map((id, i) => {
                const arena = DEFAULT_ARENAS.find((a) => a.id === id);
                return (
                  <span
                    key={id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      marginRight: 8,
                      fontSize: 13,
                      color: 'rgba(36, 66, 143, 0.66)',
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 2,
                        background: isLevelUnlocked(id) ? '#24428f' : '#e9e2cf',
                        border: '1px solid rgba(36, 66, 143, 0.3)',
                      }}
                    />
                    {arena?.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Play modes */}
      <div style={{ marginTop: 'clamp(27px, 5.5vh, 44px)' }}>
        <div className="pf-section-title" style={{ marginBottom: 9 }}>
          <h2>Play</h2>
        </div>
        <div className="pf-home-modes" style={{ display: 'flex', flexDirection: 'column', borderTop: '1.5px solid rgba(36,66,143,0.32)', borderBottom: '1.5px solid rgba(36,66,143,0.32)' }}>
          <button
            className="pf-mode"
            onClick={onPlayOnline}
            style={{
              gridTemplateColumns: '34px minmax(0,1fr) 18px',
              padding: '8px 5px',
            }}
          >
            <span className="pf-mode-icon" style={{ width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(36,66,143,0.14)', filter: 'drop-shadow(0.5px 0.7px 0 rgba(36,66,143,0.14))' }}>
              👥
            </span>
            <div className="pf-mode-copy">
              <div className="pf-mode-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <strong>Play Online</strong>
              </div>
              <small>Two phones, one match — WebRTC peer-to-peer</small>
            </div>
            <span className="pf-mode-arrow" style={{ width: 17, height: 17, color: '#24428f', opacity: 0.82 }}>▸</span>
          </button>

          <button
            className="pf-mode"
            onClick={() => onSelectLevel(unlockedLevels[0])}
            style={{
              gridTemplateColumns: '34px minmax(0,1fr) 18px',
              padding: '8px 5px',
            }}
          >
            <span className="pf-mode-icon" style={{ width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(36,66,143,0.14)', filter: 'drop-shadow(0.5px 0.7px 0 rgba(36,66,143,0.14))', transform: 'rotate(-2.2deg)' }}>
              🏆
            </span>
            <div className="pf-mode-copy">
              <div className="pf-mode-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <strong>Practise</strong>
              </div>
              <small>Solo against the desk</small>
            </div>
            <span className="pf-mode-arrow" style={{ width: 17, height: 17, color: '#24428f', opacity: 0.82 }}>▸</span>
          </button>
        </div>
      </div>

      {/* Create / Join online (connection codes) */}
      <div style={{ marginTop: 20 }}>
        <div className="pf-section-title" style={{ marginBottom: 13 }}>
          <h2>Online match</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="pf-btn secondary" onClick={onCreateMatch}>Create Match — Host</button>
          <button className="pf-btn ghost" onClick={onJoinMatch}>Join Match — Client</button>
        </div>
        <p style={{ marginTop: 10, fontSize: 14, color: 'rgba(36, 66, 143, 0.66)', textAlign: 'center', lineHeight: 1.4 }}>
          Host creates an offer code and sends it. The client pastes it and sends back an answer code.<br />
          No server — the browsers connect directly.
        </p>
      </div>

      <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4, fontSize: 11, color: 'rgba(36, 66, 143, 0.55)', lineHeight: 1.35 }}>
        Eraser Fight Arena &bull; GitHub Pages Edition &bull; Free online multiplayer &bull; No backend
      </div>
    </div>
  );
};
