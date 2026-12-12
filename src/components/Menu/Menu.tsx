/**
 * Main menu: Play Online, Create Match, Join Match, Level Selection,
 * Eraser Collection, Player Profile, Settings.
 */

import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  TextField,
  Stack,
  Divider,
  Chip,
} from '@mui/material';
import { PlayArrow, People, Settings as SettingsIcon, Person, Build, Tablet } from '@mui/icons-material';
import { useGameStore } from '@/store/useGameStore';
import { DEFAULT_PLAYER } from '@/types/game';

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
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, p: 3 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h1" component="h1" sx={{ color: '#22d3ee', mb: 1 }}>
          ERASER FIGHT
        </Typography>
        <Typography variant="h2" component="h2" sx={{ color: '#94a3b8', fontWeight: 700, mb: 1 }}>
          Arena
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.9rem' }}>
          GitHub Pages Edition &bull; Free online multiplayer &bull; WebRTC P2P
        </Typography>
      </Box>

      <Card sx={{ width: 'min(420px, 92vw)', p: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <CardContent>
          <Stack spacing={1.5}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.75rem' }}>
              Player
            </Typography>
            <TextField
              fullWidth
              label="Player name"
              value={profile.name}
              onChange={(e) => setProfile({ name: e.target.value })}
              size="small"
              sx={{ mb: 1 }}
            />
            <Chip label={profile.color} size="small" color="primary" sx={{ mx: 'auto' }} />
          </Stack>
        </CardContent>

        <Divider sx={{ mb: 0.5 }} />
        <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.75rem' }}>
          Play
        </Typography>
        <Stack spacing={1.5} sx={{ width: '100%' }}>
          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={<PlayArrow />}
            onClick={onPlayOnline}
            sx={{ height: 52 }}
          >
            Play Online
          </Button>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<People />}
            onClick={onCreateMatch}
            sx={{ height: 48 }}
          >
            Create Match (Host)
          </Button>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<Tablet />}
            onClick={onJoinMatch}
            sx={{ height: 48 }}
          >
            Join Match (Client)
          </Button>
        </Stack>
      </Card>

      <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button size="small" startIcon={<Build />} onClick={() => onSelectLevel(unlockedLevels[0])}>
          Quick Level
        </Button>
        <Button size="small" startIcon={<Person />} onClick={onOpenProfile}>
          Profile
        </Button>
        <Button size="small" startIcon={<SettingsIcon />} onClick={onOpenSettings}>
          Settings
        </Button>
      </Box>

      <Box sx={{ mt: 'auto', opacity: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>
        Matches played: {stats.matchesPlayed} &bull; Wins: {stats.matchWins} &bull; Rounds won: {stats.roundWins}
      </Box>
    </Box>
  );
};
