// Codec: Uint8Array <-> base64url(gzip(bytes))
// One byte per card, position = card.id - 1, value = quantity (capped at 255).

export function isCodecAvailable() {
  return typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str) {
  if (!/^[A-Za-z0-9_-]*$/.test(str)) throw new Error("Invalid base64url");
  let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4;
  if (pad) b64 += "=".repeat(4 - pad);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function streamThrough(transform, input) {
  const stream = new Blob([input]).stream().pipeThrough(transform);
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

/** Encode a Uint8Array of quantities -> base64url(gzip). Caps each byte at 255. */
export async function encode(quantities) {
  if (!isCodecAvailable()) throw new Error("CompressionStream unavailable");
  const capped = new Uint8Array(quantities.length);
  for (let i = 0; i < quantities.length; i++) {
    const v = quantities[i] | 0;
    capped[i] = v > 255 ? 255 : v < 0 ? 0 : v;
  }
  const gz = await streamThrough(new CompressionStream("gzip"), capped);
  return bytesToBase64Url(gz);
}

/** Decode base64url(gzip) -> Uint8Array of quantities. Throws on invalid input. */
export async function decode(str) {
  if (!isCodecAvailable()) throw new Error("CompressionStream unavailable");
  if (typeof str !== "string" || str.length === 0) throw new Error("Empty input");
  const bytes = base64UrlToBytes(str);
  const out = await streamThrough(new DecompressionStream("gzip"), bytes);
  return out;
}
