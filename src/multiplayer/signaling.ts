/**
 * Manual offer/answer signaling via copy-paste connection codes.
 * No external signaling server. Codes are JSON payloads (offer/answer + ICE
 * candidates) serialized to a short base64 string the players exchange
 * through any messaging app.
 */

export interface CodePayload {
  sdp: string;
  type: 'offer' | 'answer';
  candidates: RTCIceCandidateInit[];
}

export const encodeConnectionCode = (payload: CodePayload): string => {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return btoa(String.fromCharCode(...bytes));
};

export const decodeConnectionCode = (code: string): CodePayload => {
  const base64 = code.trim();
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes)) as CodePayload;
};

export const isValidCode = (code: string): boolean => {
  try {
    const p = decodeConnectionCode(code);
    return Boolean(p && p.sdp && (p.type === 'offer' || p.type === 'answer'));
  } catch {
    return false;
  }
};
