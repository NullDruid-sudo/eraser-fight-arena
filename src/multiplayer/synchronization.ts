/**
 * Game-state synchronization between host (authoritative) and client.
 * Host runs the Matter.js simulation and broadcasts snapshots.
 * Client applies received snapshots and sends flick inputs.
 */

import type { RoundSnapshot, FlickInput, PlayerSide } from '@/types/game';
import { stateMsg, roundEnd, matchEnd, flick, type GameMessage } from '@/multiplayer/protocol';

export interface SyncConfig {
  sendIntervalMs?: number;
}

export class GameSynchronizer {
  private peer: { send: (msg: GameMessage) => void };
  private onState: (snapshot: RoundSnapshot) => void;
  private onRoundEnd: (winner: PlayerSide | null, scores: { local: number; remote: number }, round: number) => void;
  private onMatchEnd: (winner: PlayerSide | null, stats: any) => void;
  private intervalId: number | null = null;
  private readonly sendInterval: number;

  constructor(
    peer: { send: (msg: GameMessage) => void },
    callbacks: {
      onState: (snapshot: RoundSnapshot) => void;
      onRoundEnd: (winner: PlayerSide | null, scores: { local: number; remote: number }, round: number) => void;
      onMatchEnd: (winner: PlayerSide | null, stats: any) => void;
    },
    config: SyncConfig = {}
  ) {
    this.peer = peer;
    this.onState = callbacks.onState;
    this.onRoundEnd = callbacks.onRoundEnd;
    this.onMatchEnd = callbacks.onMatchEnd;
    this.sendInterval = config.sendIntervalMs ?? 20; // ~50 fps state broadcast
  }

  // ---- Host: broadcast authoritative state ----
  startBroadcast(snapshot: () => RoundSnapshot): void {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = window.setInterval(() => {
      this.peer.send(stateMsg(snapshot()));
    }, this.sendInterval);
  }

  stopBroadcast(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  broadcastRoundEnd(winner: PlayerSide | null, scores: { local: number; remote: number }, round: number): void {
    this.peer.send(roundEnd(winner, scores, round));
  }

  broadcastMatchEnd(winner: PlayerSide | null, stats: any): void {
    this.peer.send(matchEnd(winner, stats));
  }

  // ---- Client / shared: apply incoming messages ----
  handleMessage(msg: GameMessage): RoundSnapshot | null {
    switch (msg.type) {
      case 'state':
        this.onState(msg.snapshot);
        return msg.snapshot;
      case 'round-end':
        this.onRoundEnd(msg.winner, msg.scores, msg.round);
        return null;
      case 'match-end':
        this.onMatchEnd(msg.winner, msg.stats);
        return null;
      default:
        return null;
    }
  }

  // ---- Flick input (sent by whichever side owns the acting eraser) ----
  sendFlick(input: FlickInput, timestamp = Date.now()): void {
    this.peer.send(flick(input.eraserId, input.impulse.x, input.impulse.y, input.torque, timestamp));
  }
}

export const makeSnapshot = (
  erasers: { id: string; x: number; y: number; angle: number; vx: number; vy: number; angularVelocity: number; sleeping: boolean; skin: string; color: string; owner: 'local' | 'remote' }[],
  turn: 'local' | 'remote',
  round: number,
  scores: { local: number; remote: number },
  phase: 'playing' | 'round-over' | 'match-over' | null,
  winner: 'local' | 'remote' | null
): RoundSnapshot => ({
  erasers,
  turn,
  round,
  scores,
  phase,
  winner,
  timestamp: Date.now(),
});
