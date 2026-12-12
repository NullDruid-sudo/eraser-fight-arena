/**
 * Ten progressive levels. Each card shows name, difficulty, unlock state.
 * Clicking an unlocked level selects it for the match.
 */

import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Typography,
} from '@mui/material';
import { Lock, LockOpen, Star } from '@mui/icons-material';
import { useGameStore, LEVEL_IDS } from '@/store/useGameStore';
import { DEFAULT_ARENAS } from '@/types/game';

const DIFFICULTY_COLOR: Record<string, string> = {
  Easy: '#4ade80',
  Normal: '#fbbf24',
  Hard: '#fb923c',
  Expert: '#f472b6',
  Master: '#a78bfa',
  Final: '#22d3ee',
};

interface LevelSelectorProps {
  onClose: () => void;
  onSelect: (levelId: string) => void;
  selectedLevel: string | null;
}

const difficultyFor = (unlockAt: number): string => {
  if (unlockAt <= 2) return 'Easy';
  if (unlockAt <= 4) return 'Normal';
  if (unlockAt <= 6) return 'Hard';
  if (unlockAt <= 8) return 'Expert';
  if (unlockAt === 9) return 'Master';
  return 'Final';
};

export const LevelSelector: React.FC<LevelSelectorProps> = ({ onClose, onSelect, selectedLevel }) => {
  const { isLevelUnlocked } = useGameStore();
  const selectedIndex = selectedLevel ? LEVEL_IDS.indexOf(selectedLevel) : -1;

  return (
    <Box sx={{ position: 'fixed', inset: 0, bgcolor: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(8px)', zIndex: 1600, display: 'flex', flexDirection: 'column', p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" color="primary">
          Level Selection
        </Typography>
        <Button size="small" variant="outlined" onClick={onClose}>
          Close
        </Button>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 1 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.75rem' }}>
          Arenas
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, width: '100%' }}>
          {DEFAULT_ARENAS.map((arena) => {
            const unlocked = isLevelUnlocked(arena.id);
            const difficultyLabel = difficultyFor(arena.unlockAt);
            const sel = selectedLevel === arena.id;
            // Only allow selecting levels up to (and including) the currently unlocked progression frontier.
            const frontier = selectedIndex >= 0 ? selectedIndex + 1 : 1;
            const canSelect = unlocked && frontier >= LEVEL_IDS.indexOf(arena.id) + 1;
            return (
              <Card
                key={arena.id}
                sx={{
                  bgcolor: unlocked ? 'rgba(30,41,59,0.9)' : 'rgba(15,23,42,0.6)',
                  border: `1px solid ${unlocked ? 'rgba(34,211,238,0.35)' : 'rgba(148,163,184,0.15)'}`,
                  cursor: canSelect ? 'pointer' : 'default',
                  '&:hover': { bgcolor: unlocked && canSelect ? 'rgba(34,211,238,0.12)' : 'rgba(15,23,42,0.6)' },
                  transition: 'all 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                }}
                onClick={canSelect ? () => onSelect(arena.id) : undefined}
              >
                <CardContent sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight={700} color={canSelect ? 'primary' : 'text.disabled'}>
                      {arena.name}
                    </Typography>
                    <Chip
                      label={difficultyLabel}
                      size="small"
                      sx={{
                        bgcolor: DIFFICULTY_COLOR[difficultyLabel],
                        color: '#0f172a',
                        fontWeight: 700,
                        border: 'none',
                      }}
                    />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, fontSize: '0.85rem', flex: 1 }}>
                    {arena.description}
                  </Typography>
                  <Box sx={{ mt: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
                    {canSelect ? (
                      <Button size="small" fullWidth variant="contained" disabled={sel} onClick={() => onSelect(arena.id)}>
                        {sel ? 'Selected' : 'Select'}
                      </Button>
                    ) : !unlocked ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.disabled', fontSize: '0.8rem' }}>
                        <Lock fontSize="small" /> Locked
                      </Box>
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.disabled', fontSize: '0.8rem' }}>
                        <LockOpen fontSize="small" /> Not yet unlocked
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
