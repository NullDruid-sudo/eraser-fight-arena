/**
 * Game-state synchronization — host-authoritative, multi-client.
 *
 * Host runs Matter.js and broadcasts snapshots to all connected clients.
 * Clients apply snapshots and send flick inputs to the host.
 */

import {
  stateMsg,
  roundEnd,
  matchEnd,
  flick,
  type GameMessage,
} from '@/multiplayer/protocol';

export interface SyncConfig {
  sendIntervalMs?: number;
}

export interface SyncCallbacks {
  onState: (snapshot: any) => void;
  onRoundEnd: (winner: string | null, scores: { local: number; remote: number }, round: number) => void;
  onMatchEnd: (winner: string | null, stats: any) => void;
}

export class GameSynchronizer {
  private peer: {
    send: (msg: GameMessage, clientId?: string) => void;
    broadcast: (msg: GameMessage) => void;
  };
  private callbacks: SyncCallbacks;
  private intervalId: number | null = null;
  private readonly sendInterval: number;

  constructor(
    peer: { send: (msg: GameMessage, clientId?: string) => void; broadcast: (msg: GameMessage) => void },
    callbacks: SyncCallbacks,
    config: SyncConfig = {}
  ) {
    this.peer = peer;
    this.callbacks = callbacks;
    this.sendInterval = config.sendIntervalMs ?? 20;
  }

  // ---- Host: broadcast authoritative state to all clients ----
  startBroadcast(snapshot: () => any): void {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = window.setInterval(() => {
      this.peer.broadcast(stateMsg(snapshot()));
    }, this.sendInterval);
  }

  stopBroadcast(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  broadcastRoundEnd(winner: string | null, scores: { local: number; remote: number }, round: number): void {
    this.peer.broadcast(roundEnd(winner, scores, round));
  }

  broadcastMatchEnd(winner: string | null, stats: any): void {
    this.peer.broadcast(matchEnd(winner, stats));
  }

  // ---- Client / shared: apply incoming messages ----
  handleMessage(msg: GameMessage, _clientId: string): any | null {
    switch (msg.type) {
      case 'state':
        this.callbacks.onState(msg.snapshot);
        return msg.snapshot;
      case 'round-end':
        this.callbacks.onRoundEnd(msg.winner, msg.scores, msg.round);
        return null;
      case 'match-end':
        this.callbacks.onMatchEnd(msg.winner, msg.stats);
        return null;
      default:
        return null;
    }
  }

  sendFlick(input: { eraserId: string; impulseX: number; impulseY: number; torque: number }, timestamp = Date.now(), clientId?: string): void {
    this.peer.send(flick(input.eraserId, input.impulseX, input.impulseY, input.torque, timestamp), clientId);
  }
}

export const makeSnapshot = (
  erasers: any[],
  turn: string,
  round: number,
  scores: { local: number; remote: number },
  phase: 'playing' | 'round-over' | 'match-over' | null,
  winner: string | null
): any => ({
  erasers,
  turn,
  round,
  scores,
  phase,
  winner,
  timestamp: Date.now(),
});
