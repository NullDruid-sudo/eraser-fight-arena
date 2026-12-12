/**
 * Multiplayer lobby.
 * Host: creates match -> peer generates offer code -> copy -> share.
 * Client: paste host's offer code -> peer generates answer code -> copy -> send back.
 * Host: paste answer code -> submit -> connection established.
 * Both: connection status, player info, arena selection, ready indicator.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import { ContentCopy, Send, KeyboardArrowLeft, CheckCircle, ErrorOutline, HourglassEmpty, Wifi, People } from '@mui/icons-material';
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
  // Signaling callbacks wired to the central peer in App
  onCreateHost: () => void;
  onJoinWithOffer: (code: string) => void;
  onSetAnswer: (code: string) => void;
}

const STATUS_LABEL: Record<string, { label: string; icon: React.ElementType }> = {
  disconnected: { label: 'Disconnected', icon: Wifi },
  connecting: { label: 'Connecting…', icon: HourglassEmpty },
  connected: { label: 'Connected', icon: CheckCircle },
  failed: { label: 'Connection failed', icon: ErrorOutline },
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
    if (connStatus !== 'connected' && connStatus !== 'connecting') {
      setError('Wait for the connection to establish');
      return;
    }
    onStartMatch(selectedLevel, role);
  };

  const arena = DEFAULT_ARENAS.find((a) => a.id === selectedLevel);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Button size="small" startIcon={<KeyboardArrowLeft />} onClick={onBack}>
          Back
        </Button>
        <Typography variant="h6" flex={1}>Multiplayer Lobby</Typography>
        <Chip label={role === 'host' ? 'Host' : role === 'client' ? 'Client' : '—'} size="small" color={role === 'host' || role === 'client' ? 'success' : 'default'} />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card sx={{ flex: 1, p: 3, display: 'flex', flexDirection: 'column', gap: 2.5, overflow: 'hidden' }}>
        <CardContent sx={{ flex: 1, overflowY: 'auto' }}>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 1 }}>
            <Box sx={{ minWidth: '45%' }}>
              <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.7rem', mb: 0.5 }}>You</Typography>
              <Typography variant="subtitle1" component="div">{profile.name}</Typography>
              <Chip label={profile.color} size="small" color="primary" />
            </Box>
            <Box sx={{ minWidth: '45%' }}>
              <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.7rem', mb: 0.5 }}>Opponent</Typography>
              <Typography variant="subtitle1" component="div">{opponentName || 'Waiting…'}</Typography>
              <Chip label={connStatus} size="small" color={connStatus === 'connected' ? 'success' : 'default'} />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            {(() => {
              const Info = STATUS_LABEL[connStatus as keyof typeof STATUS_LABEL]?.icon ?? Wifi;
              return <Info />;
            })()}
            <Typography variant="body2" color={connStatus === 'connected' ? 'success' : 'text.secondary'} fontWeight={600}>
              {STATUS_LABEL[connStatus as keyof typeof STATUS_LABEL]?.label ?? '—'}
            </Typography>
          </Box>

          {/* Connection codes */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.75rem', mb: 0.5 }}>Connection code</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {role === 'host' ? (
                <>
                  <TextField fullWidth size="small" value={myConnectionCode || ''} inputProps={{ readOnly: true }} sx={{ flex: 1, fontFamily: 'monospace', fontSize: '0.8rem' }} />
                  <Button size="small" startIcon={<ContentCopy />} onClick={copyCode}>Copy offer</Button>
                  <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <TextField fullWidth size="small" label="Paste opponent's answer code" value={answerInput} onChange={(e) => setAnswerInput(e.target.value)} sx={{ flex: 1 }} InputLabelProps={{ shrink: true }} />
                    <Button size="small" startIcon={<Send />} variant="contained" onClick={submitAnswer}>Submit answer</Button>
                  </Box>
                </>
              ) : (
                <>
                  <TextField fullWidth size="small" label="Paste host's offer code" value={offerInput} onChange={(e) => setOfferInput(e.target.value)} sx={{ flex: 1 }} InputLabelProps={{ shrink: true }} />
                  <Button size="small" startIcon={<Send />} variant="contained" onClick={joinWithOffer}>Join</Button>
                  {pendingAnswerCode && (
                    <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="caption" color="text.secondary">Your answer code (send back to host):</Typography>
                      <TextField size="small" value={pendingAnswerCode} inputProps={{ readOnly: true }} sx={{ flex: 1, fontFamily: 'monospace', fontSize: '0.8rem' }} />
                      <Button size="small" startIcon={<ContentCopy />} onClick={copyCode}>Copy answer</Button>
                    </Box>
                  )}
                </>
              )}
            </Box>
          </Box>

          <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(34,211,238,0.08)', border: '1px dashed rgba(34,211,238,0.35)', borderRadius: 2 }}>
            <Typography variant="caption" color="primary">
              {role === 'host'
                ? 'Click Create Match, copy the offer code and send it to your friend. When they reply with an answer code, paste it here and submit.'
                : "Paste the host's offer code and click Join. Then copy your answer code and send it back to the host."}
            </Typography>
          </Box>

          {/* Arena selection */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.75rem', mb: 0.5 }}>Arena</Typography>
            <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', px: 0.5, mb: 0.5 }}>
              {DEFAULT_ARENAS.map((a) => {
                const idx = LEVEL_IDS.indexOf(a.id);
                const unlocked = selectedLevel ? LEVEL_IDS.indexOf(selectedLevel) >= idx : idx === 0;
                const sel = selectedLevel === a.id;
                return (
                  <Button key={a.id} size="small" variant={sel ? 'contained' : 'outlined'} disabled={!unlocked} onClick={() => setSelectedLevel(a.id)} sx={{ whiteSpace: 'nowrap', color: sel ? '#0f172a' : undefined, bgcolor: sel ? '#22d3ee' : undefined, opacity: unlocked ? 1 : 0.5 }}>
                    {a.name}
                  </Button>
                );
              })}
            </Box>
            {arena && <Typography variant="caption" color="text.secondary">{arena.description}</Typography>}
          </Box>
        </CardContent>

        <Box sx={{ pt: 1, px: 2, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Button size="small" variant="outlined" onClick={onBack} disabled={connStatus === 'connecting' || connStatus === 'connected'}>Cancel</Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {role === 'none' ? (
              <>
                <Button size="small" variant="outlined" onClick={createHost}>Create Match</Button>
                <Button size="small" variant="contained" disabled={!selectedLevel} onClick={start}>Start Match</Button>
              </>
            ) : (
              <Button size="small" variant="contained" disabled={!selectedLevel || connStatus === 'connecting'} onClick={start}>Start Match</Button>
            )}
          </Box>
        </Box>
      </Card>
    </Box>
  );
};
