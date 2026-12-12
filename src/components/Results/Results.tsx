/**
 * Results screen: winner announcement, match statistics, level progression,
 * unlockable rewards, rematch button.
 */

import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Typography,
  Divider,
} from '@mui/material';
import { EmojiEvents, CheckCircle, Replay, LocalFireDepartment } from '@mui/icons-material';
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
    <Box sx={{ position: 'fixed', inset: 0, bgcolor: 'rgba(15,23,42,0.9)', backdropFilter: 'blur(10px)', zIndex: 1700, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, mb: 2 }}>
        <EmojiEvents fontSize="large" color="warning" />
        <Typography variant="h3" color={isWinner ? 'success' : isDraw ? 'text.secondary' : 'error'} fontWeight={800}>
          {isWinner ? 'You win!' : isDraw ? 'Draw' : 'Defeat'}
        </Typography>
      </Box>

      <Card sx={{ p: 3, minWidth: 'min(400px, 90vw)', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <CardContent>
          <Box sx={{ mb: 1 }}>
            <Typography variant="subtitle1" color="text.secondary">
              Arena: {levelName}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ flex: 1, p: 1.5, bgcolor: 'rgba(34,211,238,0.1)', borderRadius: 2, border: '1px solid rgba(34,211,238,0.3)', minWidth: 160 }}>
              <Typography variant="caption" color="#22d3ee">You</Typography>
              <Typography variant="h5" fontWeight={800} color={isWinner ? '#22d3ee' : '#cbd5e1'}>
                {localRoundWins}
              </Typography>
              <Typography variant="caption" color="text.secondary">Flicks: {localFlicks}</Typography>
            </Box>
            <Box sx={{ flex: 1, p: 1.5, bgcolor: 'rgba(244,114,182,0.1)', borderRadius: 2, border: '1px solid rgba(244,114,182,0.3)', minWidth: 160 }}>
              <Typography variant="caption" color="#f472b6">Opponent</Typography>
              <Typography variant="h5" fontWeight={800} color={winner === 'remote' ? '#f472b6' : '#cbd5e1'}>
                {remoteRoundWins}
              </Typography>
              <Typography variant="caption" color="text.secondary">Flicks: {remoteFlicks}</Typography>
            </Box>
          </Box>
        </CardContent>
        <Divider sx={{ my: 1 }} />
        <CardContent>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap', mb: 1 }}>
            <Chip label={`${stats.matchesPlayed + 1} Matches`} size="small" color="primary" />
            <Chip label={`${stats.roundWins + (isWinner ? 1 : 0)} Round wins`} size="small" color="success" />
          </Box>
          <Box sx={{ mt: 1 }}>
            {isWinner && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'center', color: '#22d3ee' }}>
                <CheckCircle fontSize="small" />
                <Typography variant="body2" fontWeight={600}>
                  Victory recorded — progression saved locally
                </Typography>
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

      <Box sx={{ mt: 3, display: 'flex', gap: 1.5 }}>
        <Button size="large" startIcon={<Replay />} variant="outlined" onClick={onRematch} disabled={!winner}>
          Rematch
        </Button>
        <Button size="large" startIcon={<LocalFireDepartment />} variant="contained" onClick={onMenu}>
          Main Menu
        </Button>
      </Box>
    </Box>
  );
};
