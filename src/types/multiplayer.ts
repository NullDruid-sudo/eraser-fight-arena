export type PeerRole = 'host' | 'client' | 'none';
export type ConnStatus = 'disconnected' | 'connecting' | 'connected' | 'failed';

export interface ConnectionCodePayload {
  sdp: string;
  type: 'offer' | 'answer';
  candidates: RTCIceCandidateInit[];
}

export type GameMessage =
  | { type: 'hello'; side: PlayerSide; name: string; color: string; skin: string }
  | { type: 'ready'; ready: boolean }
  | { type: 'level-select'; levelId: string }
  | { type: 'flick'; eraserId: string; impulseX: number; impulseY: number; torque: number; timestamp: number }
  | { type: 'state'; snapshot: import('./game').RoundSnapshot }
  | { type: 'round-end'; winner: PlayerSide | null; scores: { local: number; remote: number }; round: number }
  | { type: 'match-end'; winner: PlayerSide | null; stats: any }
  | { type: 'pause'; paused: boolean }
  | { type: 'ping'; timestamp: number }
  | { type: 'pong'; timestamp: number };

export type PlayerSide = 'local' | 'remote';
