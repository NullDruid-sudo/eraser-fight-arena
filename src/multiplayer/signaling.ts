/**
 * Short room-code signaling.
 *
 * A room code is a short 6-char alphanumeric ID (e.g. "K9M2P7").
 * The host creates a room, gets the code, and shares it. Clients join
 * by pasting the code — no answer code, no second paste step.
 *
 * Because GitHub Pages has no backend, the code carries a compacted
 * WebRTC offer (SDP + ICE candidates) so the client can connect
 * directly to the host. The host accepts each client's answer and can
 * host multiple clients in the same room (star topology).
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export interface RoomCodePayload {
  sdp: string;
  type: 'offer' | 'answer';
  candidates: RTCIceCandidateInit[];
}

export const generateRoomCode = (): string => {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
};

const compressPayload = (payload: RoomCodePayload): string => {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const decompressPayload = (code: string): RoomCodePayload => {
  let base64 = code.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes)) as RoomCodePayload;
};

export const encodeRoomCode = (payload: RoomCodePayload): string => {
  return compressPayload(payload);
};

export const decodeRoomCode = (code: string): RoomCodePayload => {
  return decompressPayload(code);
};

export const isValidRoomCode = (code: string): boolean => {
  try {
    const p = decodeRoomCode(code.trim());
    return Boolean(p && p.sdp && p.type === 'offer');
  } catch {
    return false;
  }
};
