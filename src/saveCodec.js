// How a save is written into browser storage. Saves are big (32 full rosters, schedules, box scores,
// draft classes: about 4 MB of JSON) and a site gets about 5 MB, so they are compressed.
//
// "fz1:" (now): deflate, then the bytes packed 15 bits to a character (storage counts characters).
//   About ten times faster than the old format at the same size: a phone writes a save in a fraction of
//   a second, so closing the app right after a game no longer cuts the save off halfway.
// "lz1:" (before): lz-string. Still loads. Anything else is plain JSON from the first versions.
import { deflateSync, inflateSync, strToU8, strFromU8 } from "fflate";
import LZString from "lz-string";

export const FZ = "fz1:", LZ = "lz1:";

function pack(u8) {
  const parts = []; let out = [], acc = 0, bits = 0;
  for (let i = 0; i < u8.length; i++) {
    acc = (acc << 8) | u8[i]; bits += 8;
    if (bits >= 15) { bits -= 15; out.push(32 + ((acc >>> bits) & 0x7fff)); acc &= (1 << bits) - 1; if (out.length >= 8192) { parts.push(String.fromCharCode.apply(null, out)); out = []; } }
  }
  if (bits > 0) out.push(32 + ((acc << (15 - bits)) & 0x7fff));
  parts.push(String.fromCharCode.apply(null, out));
  return parts.join(""); // (32..32799: never a surrogate or a control character)
}

function unpack(s, n) {
  const u8 = new Uint8Array(n); let acc = 0, bits = 0, j = 0;
  for (let i = 0; i < s.length && j < n; i++) {
    acc = (acc << 15) | (s.charCodeAt(i) - 32); bits += 15;
    while (bits >= 8 && j < n) { bits -= 8; u8[j++] = (acc >>> bits) & 255; }
    acc &= (1 << bits) - 1;
  }
  return u8;
}

export function encodeSave(value) {
  const z = deflateSync(strToU8(JSON.stringify(value)), { level: 6 });
  return `${FZ}${z.length}:${pack(z)}`;
}

/** The stored string back to the save's JSON text. */
export function decodeSaveText(raw) {
  if (raw.startsWith(FZ)) { const k = raw.indexOf(":", FZ.length); return strFromU8(inflateSync(unpack(raw.slice(k + 1), +raw.slice(FZ.length, k)))); }
  if (raw.startsWith(LZ)) return LZString.decompressFromUTF16(raw.slice(LZ.length));
  return raw;
}
