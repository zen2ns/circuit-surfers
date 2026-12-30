// Circuit Surfers: game rules only (no graphics), so runs can be simulated and tested.
(function () {
  const LANE = 2.8, HILL = 2.6, RAMP = 9, AHEAD = 170;
  const laneX = l => (l - 1) * LANE;
  const POWERS = ['capacitor', 'inductor', 'transistor', 'diode', 'fuse', 'transformer', 'led'];
  const TIME = { capacitor: 4.5, inductor: 9, transistor: 10, diode: 10, transformer: 10, led: 10 };
  const OHMS = [[100, 6], [220, 8], [330, 9], [470, 10], [1000, 13], [4700, 16], [10000, 20]];
  // A chip reaches from CHIP[0] before its middle (where Cappy's head meets it) to CHIP[1] after.
  const CHIP = [1.5, 1.5];
  const smooth = t => t * t * (3 - 2 * t);

  class Sim {
    constructor(opt = {}) {
      this.rnd = opt.rnd || Math.random;
      this.s = 0; this.lane = 1; this.x = 0; this.y = 0; this.vy = 0; this.grounded = true;
      this.duck = 0; this.jumpBuf = 0; this.charge = 0; this.got = 0; this.score = 0; this.speed = 12; this.slow = 0;
      this.fx = {}; this.fuse = false; this.inv = 0; this.dead = null; this.t = 0;
      this.ents = []; this.gaps = []; this.hills = []; this.path = [{ s: 0, lane: 1, sp: 20 }];
      this.spawned = []; this.wires = []; this.events = [];
      this.nextS = opt.intro ? 48 : 40; this.wireTo = [-30, -30, -30]; this.bag = []; this.sincePower = 0;
      this.intro = opt.intro ? ['solder', 'low', 'high', 'resistor', 'power'] : [];
      this.extend();
    }
    get volts() { return 5 + 19 * (1 - Math.exp(-this.charge / 600)); }
    baseSpeed() { return 14 + 23 * (this.volts - 5) / 19; }
    emit(type, o) { this.events.push(Object.assign({ type }, o)); }

    // ---------- track building ----------
    add(e) { this.ents.push(e); this.spawned.push(e); return e; }
    plain(l, to) { if (this.wireTo[l] < to) { this.wires.push({ l, s0: this.wireTo[l], s1: to }); this.wireTo[l] = to; } }
    gap(l, s, len) { this.add({ type: 'solder', l, s, len }); this.gaps.push({ l, s0: s, s1: s + len }); this.wireTo[l] = s + len; }
    hill(l, s0, s1) { this.plain(l, s0); this.wires.push({ l, s0, s1, hill: true }); this.hills.push({ l, s0, s1 }); this.wireTo[l] = s1; }
    height(l, s) {
      for (const h of this.hills) if (h.l === l && s > h.s0 && s < h.s1)
        return HILL * smooth(Math.min(1, (s - h.s0) / RAMP, (h.s1 - s) / RAMP));
      return 0;
    }
    busy(l, a, b) { return this.gaps.some(g => g.l === l && g.s1 > a && g.s0 < b) || this.hills.some(h => h.l === l && h.s1 > a && h.s0 < b); }
    onHill(l, s) { return this.hills.some(h => h.l === l && s > h.s0 && s < h.s1 + 3); }
    extend() { while (this.nextS < this.s + AHEAD) this.row(); }
    ob(kind, l, s) {
      const e = { type: kind, l, s };
      if (kind === 'resistor') { const n = Math.min(OHMS.length, 3 + Math.floor(s / 500)); [e.ohms, e.drain] = OHMS[Math.floor(this.rnd() * n)]; }
      this.add(e);
    }
    row() {
      const r = this.rnd, s = this.nextS, diff = Math.min(1, s / 3500);
      const prev = this.path[this.path.length - 1], sp = s - prev.s;
      for (let l = 0; l < 3; l++) this.plain(l, s);
      const intro = this.intro.shift();
      // The safe lane moves at most one wire over, and only into a wire that is already open.
      let opts = [prev.lane - 1, prev.lane + 1].filter(l => l >= 0 && l <= 2 && !this.busy(l, s - sp * .62, s + 1));
      const wasHill = this.onHill(prev.lane, s);
      let lane = opts.length && r() < (wasHill ? .25 : .6) ? opts[Math.floor(r() * opts.length)] : prev.lane;
      if (intro === 'solder') lane = 0; else if (intro) lane = prev.lane;
      const dropped = lane !== prev.lane && this.onHill(prev.lane, s - sp * .5);
      let action = null;
      const next = Math.max(17, this.baseSpeed() * (1.2 - .22 * diff)) * (intro ? 1.35 : 1);
      if (intro === 'solder') this.gap(1, s, 12);
      else if (intro === 'low' || intro === 'high') { action = intro; for (let l = 0; l < 3; l++) this.ob(intro, l, s); }
      else if (intro === 'resistor') { for (let l = 0; l < 3; l++) if (l !== 1) this.ob('resistor', l, s); lane = 1; }
      else if (intro !== 'power') {
        if (!this.onHill(lane, s) && !dropped && r() < .16 + .34 * diff) { action = r() < .5 ? 'low' : r() < .75 ? 'high' : 'resistor'; this.ob(action, lane, s); }
        for (let l = 0; l < 3; l++) {
          if (l === lane || this.busy(l, s - 5, s + 1)) continue;
          const q = r(), wall = .3 + .22 * diff;
          if (q < wall) this.gap(l, s, r() < .3 ? next * (1 + r() * .6) : 5 + r() * next * .22);
          else if (q < wall + .13) this.ob('low', l, s);
          else if (q < wall + .26) this.ob('high', l, s);
          else if (q < wall + .42) this.ob('resistor', l, s);
        }
        if (!action && s > 150 && !this.hills.some(h => h.s1 > s) && r() < .28) {
          const l = r() < .7 ? lane : (lane + 1) % 3;
          if (!this.busy(l, s, s + 6)) this.hill(l, s + 4, s + 4 + RAMP * 2 + next * (1.1 + r()));
        }
      }
      if (intro) this.add({ type: 'hint', kind: intro, s, l: lane });
      this.path.push({ s, lane, sp, action });
      // Component pickups sit on the safe lane, just before the row.
      this.sincePower += sp;
      let ps = null;
      if (intro === 'power' || (!intro && this.sincePower > 170 && s > 200)) {
        this.sincePower = 0;
        if (!this.bag.length) this.bag = POWERS.slice().sort(() => r() - .5);
        let kind = this.bag.pop(); if (intro) { this.bag = this.bag.concat(kind).filter(k => k !== 'capacitor'); kind = 'capacitor'; }
        ps = s - sp * .22; this.add({ type: 'power', kind, l: lane, s: ps });
      }
      // Charge trails mostly mark the safe lane, and arc over anything you should jump.
      if (r() < .78) {
        const arc = action === 'low' || action === 'resistor', w = this.baseSpeed() * .38;
        for (let c = s - sp * .32; c < s + next * .3; c += 2.3) {
          if (ps !== null && Math.abs(c - ps) < 2.5) continue;
          if (!arc && action && Math.abs(c - s) < 1) continue;
          const d = (c - s) / w; this.add({ type: 'coin', l: lane, s: c, up: arc && Math.abs(d) < 1 ? 2.1 * (1 - d * d) : 0 });
        }
      }
      if (r() < .3) { const l = (lane + 1 + Math.floor(r() * 2)) % 3; if (!this.busy(l, s - sp * .3, s + 12)) for (let i = 0; i < 4; i++) this.add({ type: 'coin', l, s: s + 3.5 + i * 2.3, up: 0 }); }
      this.nextS = s + next;
    }
    pathLane(s) {
      for (let i = 1; i < this.path.length; i++) { const p = this.path[i]; if (s < p.s - p.sp * .5) return this.path[i - 1].lane; if (s <= p.s) return p.lane; }
      return this.path[this.path.length - 1].lane;
    }

    // ---------- playing ----------
    input(k) {
      if (this.dead) return;
      if (k === 'up') this.jumpBuf = .16;
      else if (k === 'down') { this.duck = .75; this.jumpBuf = 0; if (!this.grounded) this.vy = Math.min(this.vy, -24); this.emit('duck'); }
      else {
        const d = k === 'left' ? -1 : 1, n = this.lane + d;
        if (n < 0 || n > 2) return;
        if (this.gaps.some(g => g.l === n && this.s > g.s0 - .7 && this.s < g.s1 - 1)) return this.clip('gap', d);
        if (this.chipAt(n)) return this.clip('chip', d);
        if (this.height(n, this.s) - this.y > 1.1) return this.clip('hill', d);
        this.lane = n; this.emit('move', { d });
      }
    }
    chipAt(l) { return this.ents.find(e => e.type === 'high' && !e.dead && e.l === l && this.s >= e.s - CHIP[0] && this.s < e.s + CHIP[1]); }
    lose(n) { if (this.fx.diode > 0) { this.emit('blocked'); return 0; } n = Math.min(n, Math.floor(this.charge)); this.charge -= n; return n; }
    clip(why, d) { if (this.inv > 0) return; this.slow = Math.max(this.slow, .6); this.inv = .35; this.emit('clip', { why, d, lost: this.lose(8) }); }
    crash(e) {
      if (this.inv > .4) return;
      if (this.fuse) { this.fuse = false; this.inv = 2; e.dead = true; this.emit('fuseblow', { e }); return; }
      this.dead = e.type; this.vy = 0;
      // Stop against the front of whatever was hit, then bounce back a little.
      const front = { high: CHIP[0], low: .8 }[e.type];
      if (front) { this.s = Math.min(this.s, e.s - front); this.back = .6; }
      this.emit('crash', { e });
    }
    take(kind) {
      this.emit('power', { kind });
      if (kind === 'fuse') this.fuse = true; else this.fx[kind] = TIME[kind];
      if (kind === 'capacitor') { this.charge += 20; this.got += 20; }
    }
    step(dt) {
      if (this.dead) {
        const l = Math.max(0, Math.min(2, Math.round(this.x / LANE) + 1)), b = Math.min(this.back || 0, dt * 5);
        this.s -= b; this.back -= b; this.vy -= 31 * dt; this.y = Math.max(this.height(l, this.s), this.y + this.vy * dt);
        return;
      }
      this.t += dt; this.inv = Math.max(0, this.inv - dt); this.duck = Math.max(0, this.duck - dt);
      this.jumpBuf = Math.max(0, this.jumpBuf - dt); this.slow = Math.max(0, this.slow - dt * .5);
      for (const k in this.fx) if (this.fx[k] > 0 && (this.fx[k] -= dt) <= 0) { this.fx[k] = 0; this.emit('expire', { kind: k }); }
      const want = this.baseSpeed() * (this.fx.capacitor > 0 ? 1.25 : 1) * (1 - .45 * Math.min(1, this.slow));
      this.speed += (want - this.speed) * Math.min(1, dt * 3);
      const prev = this.s, ds = this.speed * dt; this.s += ds;
      this.score += ds * this.volts / 10 * (this.fx.transformer > 0 ? 2 : 1);
      const tx = laneX(this.lane), mv = LANE / .15 * dt;
      this.x += Math.max(-mv, Math.min(mv, tx - this.x));
      const near = Math.max(0, Math.min(2, Math.round(this.x / LANE) + 1)), g = this.height(near, this.s);
      // No standing up or jumping while still under a chip.
      if (this.duck > 0 && this.chipAt(near)) { this.duck = Math.max(this.duck, .08); this.jumpBuf = 0; }
      if (this.jumpBuf > 0 && this.grounded) { this.vy = 12.4; this.grounded = false; this.jumpBuf = 0; this.duck = 0; this.emit('jump'); }
      if (this.grounded && this.y - g < .9) this.y = g;
      else { this.grounded = false; this.vy -= 31 * dt; this.y += this.vy * dt; if (this.y <= g) { this.y = g; this.vy = 0; this.grounded = true; this.emit('land'); } }
      const up = this.y - g;
      for (const e of this.ents) {
        if (e.dead) continue;
        if (e.type === 'coin') {
          if (this.fx.inductor > 0 && !e.pull && e.s - this.s < 16 && e.s > this.s) e.pull = .001;
          if (e.pull) { e.pull += dt / .28; if (e.pull >= 1) this.coin(e); continue; }
        }
        const at = e.type === 'solder' ? e.s - .8 : e.type === 'high' ? e.s - CHIP[0] : e.s;
        if (!(prev < at && this.s >= at)) continue;
        if (e.type === 'solder') {
          const off = Math.abs(this.x - laneX(e.l));
          if (off < .8) { if (up < .4) { this.crash(e); this.cross(e); } }
          else if (this.lane === e.l) { const d = Math.sign(laneX(e.l) - this.x); this.lane = e.l - d; this.clip('gap', d); }
        }
        else if (e.type === 'coin') { if (Math.abs(this.x - laneX(e.l)) < 1.15 && Math.abs(this.y - this.height(e.l, e.s) - e.up) < 1.5) this.coin(e); }
        else if (e.type === 'power') { if (Math.abs(this.x - laneX(e.l)) < 1.3) { e.dead = true; this.take(e.kind); } }
        else if (e.type === 'high' && near !== e.l && this.lane === e.l) { const d = Math.sign(laneX(e.l) - this.x); this.lane = e.l - d; this.clip('chip', d); }
        else if (e.type !== 'hint' && near === e.l) {
          if (e.type === 'low' && up < .75) this.crash(e);
          else if (e.type === 'high' && this.duck <= 0) this.crash(e);
          else if (e.type === 'resistor' && up < .8) { e.hit = true; this.slow = 1; this.emit('resistor', { e, lost: this.lose(e.drain) }); }
        }
        if (this.dead) return;
      }
      // Hopping over a gap is fine, but coming down where there is no wire is a crash.
      for (const w of this.gaps) if (!w.done && w.l === near && this.grounded && this.s > w.s0 && this.s < w.s1 - .8 && Math.abs(this.x - laneX(w.l)) < .8) {
        const e = { type: 'solder', l: w.l, s: w.s0 }; this.crash(e); w.done = true; if (this.dead) return;
      }
      if (this.ents.length && this.ents[0].s < this.s - 30) this.ents = this.ents.filter(e => e.s + (e.len || 0) > this.s - 12);
      const old = o => o.s1 > this.s - 20; this.gaps = this.gaps.filter(old); this.hills = this.hills.filter(old);
      while (this.path.length > 2 && this.path[1].s < this.s - 5) this.path.shift();
      this.extend();
    }
    cross(e) { for (const g of this.gaps) if (g.l === e.l && g.s0 === e.s) g.done = true; }
    coin(e) { e.dead = true; const n = this.fx.transistor > 0 ? 2 : 1; this.charge += n; this.got += n; this.emit('coin', { n, e }); }

    // Plays by itself: used behind the title screen and to test that every track can be beaten.
    bot() {
      if (this.dead) return;
      const want = this.pathLane(this.s + .5);
      if (want !== this.lane && Math.abs(this.x - laneX(this.lane)) < .1) this.input(want < this.lane ? 'left' : 'right');
      for (const e of this.ents) {
        if (e.dead || e.l !== this.lane) continue;
        const t = (e.s - this.s) / this.speed;
        if (t < 0 || t > .3) continue;
        if ((e.type === 'low' || e.type === 'resistor') && this.grounded && !this.jumpBuf) this.input('up');
        if (e.type === 'high' && t < .25 && (this.duck < .3)) this.input('down');
      }
    }
  }
  Object.assign(Sim, { LANE, HILL, RAMP, TIME, POWERS, laneX });
  window.Sim = Sim;
})();
