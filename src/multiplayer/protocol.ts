/**
 * WebRTC DataChannel message protocol.
 * All messages are JSON objects with a `type` discriminator.
 */

export type PlayerSide = 'local' | 'remote';

export interface HelloMessage {
  type: 'hello';
  side: string;
  name: string;
  color: string;
  skin: string;
  clientId: string;
}

export interface ReadyMessage {
  type: 'ready';
  ready: boolean;
}

export interface LevelSelectMessage {
  type: 'level-select';
  levelId: string;
}

export interface FlickMessage {
  type: 'flick';
  eraserId: string;
  impulseX: number;
  impulseY: number;
  torque: number;
  timestamp: number;
}

export interface StateMessage {
  type: 'state';
  snapshot: any;
}

export interface RoundEndMessage {
  type: 'round-end';
  winner: string | null;
  scores: { local: number; remote: number };
  round: number;
}

export interface MatchEndMessage {
  type: 'match-end';
  winner: string | null;
  stats: any;
}

export interface PauseMessage {
  type: 'pause';
  paused: boolean;
}

export interface PingMessage {
  type: 'ping';
  timestamp: number;
}

export interface PongMessage {
  type: 'pong';
  timestamp: number;
}

export type GameMessage =
  | HelloMessage
  | ReadyMessage
  | LevelSelectMessage
  | FlickMessage
  | StateMessage
  | RoundEndMessage
  | MatchEndMessage
  | PauseMessage
  | PingMessage
  | PongMessage;

export const serialize = (msg: GameMessage): string => JSON.stringify(msg);
export const deserialize = (text: string): GameMessage | null => {
  try {
    return JSON.parse(text) as GameMessage;
  } catch {
    return null;
  }
};

export const hello = (side: string, name: string, color: string, skin: string, clientId: string): HelloMessage =>
  ({ type: 'hello', side, name, color, skin, clientId });
export const ready = (ready: boolean): ReadyMessage => ({ type: 'ready', ready });
export const levelSelect = (levelId: string): LevelSelectMessage => ({ type: 'level-select', levelId });
export const flick = (
  eraserId: string,
  impulseX: number,
  impulseY: number,
  torque: number,
  timestamp: number
): FlickMessage => ({ type: 'flick', eraserId, impulseX, impulseY, torque, timestamp });
export const stateMsg = (snapshot: any): StateMessage => ({ type: 'state', snapshot });
export const roundEnd = (
  winner: string | null,
  scores: { local: number; remote: number },
  round: number
): RoundEndMessage => ({ type: 'round-end', winner, scores, round });
export const matchEnd = (winner: string | null, stats: any): MatchEndMessage =>
  ({ type: 'match-end', winner, stats });
export const pauseMsg = (paused: boolean): PauseMessage => ({ type: 'pause', paused });
export const ping = (timestamp: number): PingMessage => ({ type: 'ping', timestamp });
export const pong = (timestamp: number): PongMessage => ({ type: 'pong', timestamp });
