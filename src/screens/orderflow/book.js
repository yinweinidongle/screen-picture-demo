/* SPDX-License-Identifier: MIT */
import { seed } from '../../shared/voyage/math.js';
export const hz = 8,
  duration = 180,
  levels = 24,
  history = 128;
export const price = (p) => (p * 0.01).toFixed(2);
// Integer ticks and lots. Immutable entries let the depth history share unchanged queues.
export function exchange() {
  const bids = [],
    asks = [];
  let id = 0;
  const book = (side) => (side > 0 ? bids : asks);
  function send(side, limit, qty) {
    const fills = [],
      against = book(-side),
      own = book(side),
      incoming = ++id;
    while (qty > 0 && against.length && side * (limit - against[0].price) >= 0) {
      const level = against[0],
        maker = level.orders[0];
      const size = Math.min(maker.qty, qty);
      fills.push({ price: level.price, qty: size, side, maker: maker.id, taker: incoming });
      qty -= size;
      if (level.qty === size) against.shift();
      else {
        const orders = level.orders.slice(1);
        if (maker.qty > size) orders.unshift({ id: maker.id, qty: maker.qty - size });
        against[0] = { price: level.price, qty: level.qty - size, orders };
      }
    }
    if (qty > 0) {
      const key = own.findIndex((o) => side * (limit - o.price) >= 0),
        old = own[key];
      const order = { id: incoming, qty };
      if (old && old.price === limit)
        own[key] = { price: limit, qty: old.qty + qty, orders: [...old.orders, order] };
      else own.splice(key < 0 ? own.length : key, 0, { price: limit, qty, orders: [order] });
    }
    return fills;
  }
  function cancel(side, rank, index) {
    const set = book(side),
      lvl = set[rank];
    if (!lvl?.orders[index]) return;
    if (lvl.orders.length === 1) set.splice(rank, 1);
    else
      set[rank] = {
        price: lvl.price,
        qty: lvl.qty - lvl.orders[index].qty,
        orders: lvl.orders.filter((_, i) => i !== index),
      };
  }
  return { bids, asks, send, cancel };
}
export function replay() {
  const r = seed(1745),
    market = exchange(),
    { bids, asks, send, cancel } = market;
  const frames = [],
    trades = [],
    base = 13240;
  const wave = (k, t, dir) => {
    const peak = (x, d) => Math.exp(-((k - x) ** 2) / (2 * d * d));
    return (
      22 +
      peak(4 + 3 * Math.sin(t * 0.33 + dir), 2) * 112 +
      peak(13 + 4 * Math.sin(t * 0.22 + dir * 2), 2.3) * (145 + 108 * Math.cos(t * 0.78 + dir)) +
      peak(21 + Math.sin(t * 0.9), 2.1) * (76 - 65 * Math.sin(t * 0.56 + dir))
    );
  };
  function refill(side, k, t, first = false) {
    const set = side > 0 ? bids : asks;
    const p = set.length ? set.at(-1).price - side : base + (side < 0 ? 1 : 0);
    const n = first ? 4 : 2;
    for (let j = 0; j < n; j++)
      send(side, p, Math.ceil((wave(k, t, side) * (0.56 + r() * 0.85)) / n));
  }
  for (const side of [1, -1]) for (let k = 0; k < levels; k++) refill(side, k, 0, true);
  let last = base,
    volume = 0,
    high = last,
    low = last;
  for (let step = -history; step < hz * duration; step++) {
    const t = step / hz,
      pressure = Math.sin(0.15 * t) + Math.sin(0.53 * t) * 0.63 + Math.cos(0.072 * t) * 0.4;
    const side = r() < 0.5 + 0.27 * pressure ? 1 : -1;
    const opp = side > 0 ? asks : bids;
    const qty = Math.ceil(6 + 55 * r() ** 2 + (r() < 0.081 ? 96 : 0));
    const fills =
      r() < 0.63 ? send(side, opp[2].price, Math.min(qty, opp[0].qty + opp[1].qty)) : [];
    for (const f of fills) {
      last = f.price;
      volume += f.qty;
      low = Math.min(low, last);
      high = Math.max(high, last);
      // Pre-roll seeds the depth surface only. Every displayed trade must be seekable.
      if (step >= 0) trades.push({ ...f, step, index: trades.length });
    }
    for (const direction of [1, -1]) {
      const set = direction > 0 ? bids : asks;
      if (asks[0].price - bids[0].price > 1 && r() < 0.26)
        send(direction, set[0].price + direction, Math.ceil(9 + 52 * r()));
      while (set.length < levels) refill(direction, set.length, t);
      for (let j = 0; j < 4; j++) {
        const k = Math.floor(r() * levels),
          lvl = set[k],
          target = wave(k, t, direction) * (0.7 + r() * 0.68);
        if (lvl.orders.length > 1 && (target < lvl.qty || r() < 0.23))
          cancel(direction, k, Math.floor(lvl.orders.length * r()));
        const delta = target - set[k].qty;
        if (delta > 3) send(direction, lvl.price, Math.ceil(delta * (0.3 + 0.51 * r())));
      }
      while (set.length > levels) set.pop();
    }
    frames.push({
      step,
      bids: bids.slice(),
      asks: asks.slice(),
      last,
      high,
      low,
      volume,
      done: trades.length,
      fills,
    });
    if (step === -1) {
      low = high = last;
      volume = 0;
    }
  }
  return { frames, trades, opening: frames[history - 1].last };
}
