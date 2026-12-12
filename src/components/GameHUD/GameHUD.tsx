/**
 * In-game HUD: player identification, flick power meter, direction indicator,
 * round counter, match score, turn indicator, pause controls.
 * Rendered as HTML overlay around the full-screen canvas.
 */

import React from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Typography,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import { MoreVert, Pause, PlayArrow, Replay, LocalFireDepartment } from '@mui/icons-material';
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
  const { setMatchWinner, matchWinner } = useGameStore();

  const anchorRef = React.useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const handlePause = () => {
    const nowPaused = onPauseToggle();
    setMenuOpen(nowPaused);
  };

  return (
    <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', p: 2.5, zIndex: 100, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      {/* Top bar: turn + scores */}
      <Box sx={{ pointerEvents: 'auto', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ minWidth: '45%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Box sx={{ width: 8, height: 24, bgcolor: localColor, borderRadius: 2 }} />
            <Typography variant="subtitle1" fontWeight={700} color={localColor}>
              {localName}
            </Typography>
            <Chip label={scores.local} size="small" color="success" />
          </Box>
        </Box>
        <Box sx={{ minWidth: '45%', textAlign: 'right' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1, mb: 1 }}>
            <Chip label={scores.remote} size="small" color="error" />
            <Typography variant="subtitle1" fontWeight={700} color={remoteColor}>
              {remoteName}
            </Typography>
            <Box sx={{ width: 8, height: 24, bgcolor: remoteColor, borderRadius: 2 }} />
          </Box>
        </Box>
      </Box>

      {/* Center: turn indicator + round */}
      <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 1, borderRadius: 20, bgcolor: 'rgba(15,23,42,0.8)', border: '1px solid rgba(255,255,255,0.12)' }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.7rem' }}>
            Turn
          </Typography>
          <Chip
            label={turn === 'local' ? 'YOU' : remoteName}
            size="small"
            color={turn === 'local' ? 'success' : 'default'}
            sx={{ bgcolor: turn === 'local' ? '#4ade80' : undefined, color: '#0f172a', fontWeight: 800, border: 'none' }}
          />
        </Box>
        <Box sx={{ mt: 1 }}>
          <Typography variant="h6" fontWeight={800} letterSpacing='-0.05em'>
            Round {round}
          </Typography>
        </Box>
      </Box>

      {/* Bottom: power meter + controls */}
      <Box sx={{ pointerEvents: 'auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
        <Box sx={{ width: 'min(340px, 80vw)', display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'text.secondary', mb: 0.25 }}>
            <Typography>Flick power</Typography>
            <Typography>{Math.round(power * 100)}%</Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={Math.round(power * 100)}
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: 'rgba(255,255,255,0.1)',
              '& .MuiLinearProgress-bar': {
                background: power < 0.5 ? '#4ade80' : power < 0.8 ? '#fbbf24' : '#f87171',
                borderRadius: 5,
                transition: 'width 0.1s linear',
              },
            }}
          />
          {aiming && (
            <Typography variant="caption" color="#22d3ee" sx={{ textAlign: 'center', mt: 0.25 }}>
              Drag back to aim • Release to flick
            </Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <IconButton size="large" onClick={handlePause} color="inherit" sx={{ p: 1.5, bgcolor: 'rgba(15,23,42,0.7)', '&:hover': { bgcolor: 'rgba(30,41,59,0.85)' } }}>
            {paused ? <PlayArrow fontSize="large" /> : <Pause fontSize="large" />}
          </IconButton>
          <Button startIcon={<Replay />} size="medium" onClick={onRematch} disabled={!matchWinner}>
            Rematch
          </Button>
        </Box>
      </Box>

      <Menu anchorEl={anchorRef.current} open={menuOpen} onClose={() => setMenuOpen(false)}>
        <MenuItem onClick={() => { setMenuOpen(false); onPauseToggle(); }}>
          {paused ? 'Resume' : 'Pause'}
        </MenuItem>
        <MenuItem onClick={onRematch} disabled={!matchWinner}>
          Rematch
        </MenuItem>
        <MenuItem divider onClick={() => setMenuOpen(false)}>
          Quit to menu
        </MenuItem>
      </Menu>
    </Box>
  );
};
