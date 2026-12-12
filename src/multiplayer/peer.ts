/**
 * WebRTC peer manager — short room codes, star topology.
 *
 * Host: createRoom() → creates PC + DataChannel → generates offer → short 6-char room code.
 *       Shares the code with friends. Friends join with the code.
 *       Host can call createRoom() again to generate codes for additional clients.
 *
 * Client: joinRoom(code) → sets remote description to host's offer → creates answer
 *         → answer code → shares with host → host accepts → DataChannel connects.
 *
 * No signaling server — everything is manual copy/paste.
 */

import {
  encodeRoomCode,
  decodeRoomCode,
  isValidRoomCode,
  type RoomCodePayload,
} from './signaling';
import { serialize, deserialize, type GameMessage } from './protocol';

type MessageHandler = (msg: GameMessage, clientId: string) => void;

export interface PeerEvents {
  onMessage?: MessageHandler;
  onStatusChange?: (status: 'disconnected' | 'connecting' | 'connected' | 'failed') => void;
  onCodeReady?: (code: string) => void;        // host: new room code
  onAnswerReady?: (code: string) => void;      // client: new answer code
}

export interface ClientConnection {
  clientId: string;
  pc: RTCPeerConnection;
  dc: RTCDataChannel | null;
  status: 'disconnected' | 'connecting' | 'connected' | 'failed';
}

export class EraserPeer {
  private role: 'host' | 'client' | 'none' = 'none';
  private clients = new Map<string, ClientConnection>();
  private hostPc: RTCPeerConnection | null = null;
  private hostDc: RTCDataChannel | null = null;
  private events: PeerEvents = {};
  private clientCounter = 0;

  private readonly configuration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  /* =====================================================================
   * HOST: create a room (one code per client)
   * ===================================================================== */

  createRoom(events: PeerEvents): void {
    this.role = 'host';
    this.events = events;

    const pc = new RTCPeerConnection(this.configuration);
    const dc = pc.createDataChannel('game');
    const clientId = `client-${this.clientCounter++}`;

    this.hostPc = pc;
    this.hostDc = dc;
    this.registerClient(pc, dc, clientId);

    pc.onicecandidate = (evt) => {
      if (evt.candidate) return;
      const desc = pc.localDescription!;
      const payload: RoomCodePayload = {
        sdp: desc.sdp!,
        type: 'offer',
        candidates: [],
      };
      const code = encodeRoomCode(payload);
      this.events.onCodeReady?.(code);
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') this.events.onStatusChange?.('connected');
      else if (st === 'failed' || st === 'closed' || st === 'disconnected') {
        this.events.onStatusChange?.('failed');
      }
    };

    pc.createOffer().then((offer) => pc.setLocalDescription(offer));
  }

  /** Host: accept an answer code from a client. */
  async acceptAnswer(answerCode: string): Promise<void> {
    const payload = decodeRoomCode(answerCode);
    if (!this.hostPc) throw new Error('No host PC available');
    await this.hostPc.setRemoteDescription({ sdp: payload.sdp, type: 'answer' as RTCSdpType });
  }

  /* =====================================================================
   * CLIENT: join a room
   * ===================================================================== */

  /** Client: paste the host's room code. Generates an answer code. */
  async joinRoom(roomCode: string, events: PeerEvents): Promise<void> {
    this.role = 'client';
    this.events = events;

    const payload = decodeRoomCode(roomCode);
    const pc = new RTCPeerConnection(this.configuration);
    this.hostPc = pc;

    pc.onicecandidate = (evt) => {
      if (evt.candidate) return;
      const desc = pc.localDescription!;
      const answerPayload: RoomCodePayload = {
        sdp: desc.sdp!,
        type: 'answer' as 'answer',
        candidates: [],
      };
      this.events.onAnswerReady?.(encodeRoomCode(answerPayload));
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') this.events.onStatusChange?.('connected');
      else if (st === 'failed' || st === 'closed' || st === 'disconnected') {
        this.events.onStatusChange?.('failed');
      }
    };

    pc.ondatachannel = (evt) => {
      this.hostDc = evt.channel;
      this.setupDataChannel(this.hostDc, 'client');
    };

    await pc.setRemoteDescription({ sdp: payload.sdp, type: 'offer' as RTCSdpType });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
  }

  /* =====================================================================
   * COMMON
   * ===================================================================== */

  private registerClient(pc: RTCPeerConnection, dc: RTCDataChannel, clientId: string): void {
    const conn: ClientConnection = { clientId, pc, dc, status: 'connecting' };
    this.clients.set(clientId, conn);
    this.setupDataChannel(dc, clientId);
  }

  private setupDataChannel(dc: RTCDataChannel, clientId: string): void {
    dc.onopen = () => {
      const conn = this.clients.get(clientId);
      if (conn) conn.status = 'connected';
      this.events.onStatusChange?.('connected');
    };
    dc.onclose = () => {
      const conn = this.clients.get(clientId);
      if (conn) conn.status = 'disconnected';
      this.clients.delete(clientId);
      this.events.onStatusChange?.('disconnected');
    };
    dc.onerror = () => {
      const conn = this.clients.get(clientId);
      if (conn) conn.status = 'failed';
      this.events.onStatusChange?.('failed');
    };
    dc.onmessage = (evt) => {
      const msg = deserialize(evt.data as string);
      if (msg) this.events.onMessage?.(msg, clientId);
    };
  }

  send(msg: GameMessage, clientId?: string): void {
    const payload = serialize(msg);
    if (this.role === 'host' && clientId) {
      const conn = this.clients.get(clientId);
      if (conn?.dc && conn.dc.readyState === 'open') conn.dc.send(payload);
    } else if (this.role === 'client' && this.hostDc && this.hostDc.readyState === 'open') {
      this.hostDc.send(payload);
    }
  }

  broadcast(msg: GameMessage): void {
    if (this.role !== 'host') return;
    for (const conn of this.clients.values()) {
      if (conn.dc && conn.dc.readyState === 'open') conn.dc.send(serialize(msg));
    }
  }

  disconnect(): void {
    this.clients.forEach((c) => { c.dc?.close(); c.pc.close(); });
    this.clients.clear();
    this.hostDc?.close();
    this.hostPc?.close();
    this.hostPc = null;
    this.hostDc = null;
    this.role = 'none';
    this.events.onStatusChange?.('disconnected');
  }

  getClientCount(): number {
    return this.clients.size;
  }

  getStatus(): 'disconnected' | 'connecting' | 'connected' | 'failed' {
    if (this.role === 'host') {
      const statuses = Array.from(this.clients.values()).map((c) => c.status);
      if (statuses.some((s) => s === 'connected')) return 'connected';
      if (statuses.some((s) => s === 'connecting')) return 'connecting';
      return 'disconnected';
    }
    return this.hostPc ? 'connected' : 'disconnected';
  }
}
