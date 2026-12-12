/**
 * WebRTC peer connection manager.
 * Supports two roles:
 *  - host: creates offer, sends offer code, waits for answer code.
 *  - client: receives offer code, creates answer, sends answer code.
 *
 * Signaling is manual copy/paste via encodeConnectionCode/decodeConnectionCode.
 * ICE candidates are gathered and appended to the code payload.
 */

import {
  encodeConnectionCode,
  decodeConnectionCode,
  isValidCode,
  type CodePayload,
} from './signaling';
import { serialize, deserialize } from './protocol';
import type { GameMessage } from './protocol';

type MessageHandler = (msg: GameMessage) => void;

export interface PeerEvents {
  onMessage?: MessageHandler;
  onStatusChange?: (status: 'disconnected' | 'connecting' | 'connected' | 'failed') => void;
  onCodeReady?: (code: string) => void;        // host: new offer code
  onAnswerReady?: (code: string) => void;      // client: new answer code
}

export class EraserPeer {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private role: 'host' | 'client' | 'none' = 'none';
  private status: 'disconnected' | 'connecting' | 'connected' | 'failed' = 'disconnected';
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private remoteCandidates: RTCIceCandidateInit[] = [];
  private events: PeerEvents = {};
  private localDescriptionSet = false;
  private answerReceived = false;

  // STUN servers only (public, no TURN relay -> matches "no external backend" goal)
  private readonly configuration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  connect(role: 'host' | 'client', events: PeerEvents): void {
    this.role = role;
    this.events = events;
    this.status = 'connecting';
    this.events.onStatusChange?.('connecting');

    this.pc = new RTCPeerConnection(this.configuration);

    this.pc.onicecandidate = (evt) => {
      if (evt.candidate) {
        this.pendingCandidates.push(evt.candidate.toJSON());
      } else {
        // Gathering complete.
        if (this.role === 'host' && this.localDescriptionSet && !this.answerReceived) {
          this.events.onCodeReady?.(this.buildCode('offer'));
        }
      }
    };

    this.pc.onconnectionstatechange = () => {
      const st = this.pc!.connectionState;
      if (st === 'connected') {
        this.status = 'connected';
        this.events.onStatusChange?.('connected');
      } else if (st === 'failed' || st === 'closed' || st === 'disconnected') {
        this.status = 'failed';
        this.events.onStatusChange?.('failed');
      }
    };

    this.pc.ondatachannel = (evt) => {
      this.dc = evt.channel;
      this.setupDataChannel(this.dc);
    };

    if (role === 'host') {
      this.dc = this.pc.createDataChannel('game');
      this.setupDataChannel(this.dc);
      this.createOffer();
    } else {
      // client: wait for offer code via setOfferCode()
    }
  }

  private async createOffer(): Promise<void> {
    if (!this.pc) return;
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    this.localDescriptionSet = true;
    // onicecandidate will fire onCodeReady once gathering completes.
  }

  /** Client: apply the host's offer code, then generate an answer code. */
  async setOfferCode(code: string): Promise<void> {
    if (!this.pc) throw new Error('Peer not initialized');
    const payload = decodeConnectionCode(code);
    const desc = new RTCSessionDescription({ sdp: payload.sdp, type: payload.type as RTCSdpType });
    await this.pc.setRemoteDescription(desc);
    payload.candidates.forEach((c) => this.pc!.addIceCandidate(new RTCIceCandidate(c)));
    this.remoteCandidates = payload.candidates;

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    this.localDescriptionSet = true;
    // onicecandidate -> build answer code once gathering completes.
    // ICE gathering may already be complete for answer; force a code now too.
    setTimeout(() => this.events.onAnswerReady?.(this.buildCode('answer')), 250);
  }

  /** Host: apply the client's answer code to complete the handshake. */
  async setAnswerCode(code: string): Promise<void> {
    if (!this.pc) throw new Error('Peer not initialized');
    const payload = decodeConnectionCode(code);
    const desc = new RTCSessionDescription({ sdp: payload.sdp, type: payload.type as RTCSdpType });
    await this.pc.setRemoteDescription(desc);
    payload.candidates.forEach((c) => this.pc!.addIceCandidate(new RTCIceCandidate(c)));
    this.remoteCandidates = payload.candidates;
    this.answerReceived = true;
  }

  private buildCode(type: 'offer' | 'answer'): string {
    if (!this.pc) throw new Error('No peer connection');
    const desc = this.pc.localDescription!;
    const payload: CodePayload = {
      sdp: desc.sdp!,
      type: desc.type as 'offer' | 'answer',
      candidates: [...this.pendingCandidates],
    };
    return encodeConnectionCode(payload);
  }

  private setupDataChannel(dc: RTCDataChannel): void {
    dc.onopen = () => {
      this.status = 'connected';
      this.events.onStatusChange?.('connected');
    };
    dc.onclose = () => {
      this.status = 'disconnected';
      this.events.onStatusChange?.('disconnected');
    };
    dc.onerror = () => {
      this.status = 'failed';
      this.events.onStatusChange?.('failed');
    };
    dc.onmessage = (evt) => {
      const msg = deserialize(evt.data as string);
      if (msg) this.events.onMessage?.(msg);
    };
  }

  send(msg: GameMessage): void {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(serialize(msg));
    }
  }

  disconnect(): void {
    this.dc?.close();
    this.pc?.close();
    this.pc = null;
    this.dc = null;
    this.role = 'none';
    this.status = 'disconnected';
    this.events.onStatusChange?.('disconnected');
  }

  getStatus(): 'disconnected' | 'connecting' | 'connected' | 'failed' {
    return this.status;
  }
}
