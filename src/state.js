// Module-level singleton state with pub/sub.
// Holds the loaded album and the current collection (id -> qty map).

import { loadCollection, saveCollection } from "./storage.js";

let _album = null; // { name, id, cards: [{id,name,special,code}] }
let _collection = {}; // { [cardId]: qty }
const _subs = new Set();

export function setAlbum(album) {
  _album = album;
  _collection = loadCollection(album.id);
  notify();
}

export function getAlbum() { return _album; }

export function getCollection() { return _collection; }

/** quantity for card id (1-indexed), 0 if missing. */
export function getQty(id) { return _collection[id] | 0; }

export function setQty(id, qty) {
  qty = Math.max(0, Math.min(255, qty | 0));
  if (qty === 0) delete _collection[id];
  else _collection[id] = qty;
  saveCollection(_album.id, _collection);
  notify();
}

export function increment(id) { setQty(id, getQty(id) + 1); }
export function decrement(id) { setQty(id, Math.max(0, getQty(id) - 1)); }

/** Replace whole collection from a Uint8Array of quantities (album order). */
export function replaceFromBytes(bytes) {
  const map = {};
  const n = Math.min(bytes.length, _album.cards.length);
  for (let i = 0; i < n; i++) {
    if (bytes[i] > 0) map[i + 1] = bytes[i];
  }
  _collection = map;
  saveCollection(_album.id, _collection);
  notify();
}

/** Add to current collection from bytes (used when receiving a trade). */
export function addFromBytes(bytes) {
  const n = Math.min(bytes.length, _album.cards.length);
  for (let i = 0; i < n; i++) {
    if (bytes[i] > 0) {
      const id = i + 1;
      _collection[id] = Math.min(255, (_collection[id] | 0) + bytes[i]);
    }
  }
  saveCollection(_album.id, _collection);
  notify();
}

/** Subtract from current collection (used when concluding a trade). */
export function subtractFromBytes(bytes) {
  const n = Math.min(bytes.length, _album.cards.length);
  for (let i = 0; i < n; i++) {
    if (bytes[i] > 0) {
      const id = i + 1;
      const next = Math.max(0, (_collection[id] | 0) - bytes[i]);
      if (next === 0) delete _collection[id];
      else _collection[id] = next;
    }
  }
  saveCollection(_album.id, _collection);
  notify();
}

/** Build full-collection byte array (length = album.cards.length). */
export function toBytes() {
  const arr = new Uint8Array(_album.cards.length);
  for (let i = 0; i < _album.cards.length; i++) {
    arr[i] = _collection[i + 1] | 0;
  }
  return arr;
}

/** Bytes representing missing cards (1 where qty===0). */
export function missingBytes() {
  const arr = new Uint8Array(_album.cards.length);
  for (let i = 0; i < _album.cards.length; i++) {
    arr[i] = (_collection[i + 1] | 0) === 0 ? 1 : 0;
  }
  return arr;
}

export function subscribe(fn) {
  _subs.add(fn);
  return () => _subs.delete(fn);
}

function notify() { for (const fn of _subs) fn(); }
