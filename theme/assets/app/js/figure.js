// The little fighter that shows each move: a jointed figure drawn as SVG and moved between two or three poses.
//   mountFigure(el, motion, label) -> stop()     motions are named in moves.js
// Angles are absolute, in degrees: 0 = down, 90 = forward (right), 180 = up, -90 = back. The glove always continues
// the forearm in a straight line: a wrist never bends (rule for every figure in this app).

const RAD = Math.PI / 180;
const L = { torso: 50, upper: 25, fore: 22, thigh: 36, shin: 36, foot: 13 };
const go = ([x, y], a, len) => [x + Math.sin(a * RAD) * len, y + Math.cos(a * RAD) * len];

// near side = n, far side = f. u/e = upper arm / forearm, t/s = thigh / shin, a = foot angle
const STAND = { hip: [100, 100], b: 180, un: 8, en: 14, uf: -6, ef: 6, tn: 0, sn: 0, tf: 0, sf: 0, an: 90, af: 90 };
const SIT = { hip: [82, 122], b: 180, un: 24, en: 62, uf: 18, ef: 58, tn: 90, sn: 0, tf: 90, sf: 0, an: 90, af: 90 };
const LIE = { hip: [112, 146], b: -90, un: 84, en: 88, uf: 84, ef: 88, tn: 138, sn: 38, tf: 138, sf: 38, an: 90, af: 90 };
const LONG = { ...LIE, tn: 90, sn: 90, tf: 90, sf: 90, an: 170, af: 170, hip: [92, 146] };
// front view: angles mirror for the far side by themselves
const FRONT = { front: true, hip: [100, 100], b: 180, un: 10, en: 8, uf: 10, ef: 8, tn: 3, sn: 0, tf: 3, sf: 0, an: 60, af: 60 };
const FSIT = { ...FRONT, hip: [100, 122], sit: true, un: 24, en: -8, uf: 24, ef: -8, tn: 18, sn: 0, tf: 18, sf: 0 };
const GUARD = { un: 30, en: 142, uf: 24, ef: 136 };

const p = (base, ...poses) => [base, ...poses.map((x) => ({ ...base, ...x }))];
const alt = (base, x, y) => [base, { ...base, ...x }, base, { ...base, ...y }];

// frames, props (chair, desk, wall, bed, pillow), glow (where you should feel it), slow (seconds per pose)
const M = {
  // seated
  sitmarch: { f: alt(SIT, { tn: 122, sn: 8 }, { tf: 122, sf: 8 }), props: ['chair'] },
  legext: { f: alt(SIT, { sn: 82, an: 165 }, { sf: 82, af: 165 }), props: ['chair'] },
  sithover: { f: p({ ...SIT, sn: 84, sf: 84, an: 165, af: 165, un: -10, en: 20 }, { sn: 88, sf: 88 }), props: ['chair'], glow: 'thigh' },
  sitcalf: { f: p(SIT, { tn: 97, tf: 97, an: 42, af: 42 }), props: ['chair'], glow: 'calf' },
  sittoe: { f: p(SIT, { an: 128, af: 128 }), props: ['chair'], glow: 'calf' },
  sitrock: { f: [{ ...SIT, tn: 96, tf: 96, an: 45, af: 45 }, { ...SIT, an: 125, af: 125 }], props: ['chair'], glow: 'calf' },
  sitcircle: { f: [{ ...SIT, sn: 24, an: 60 }, { ...SIT, sn: 24, an: 100 }, { ...SIT, sn: 24, an: 140 }, { ...SIT, sn: 24, an: 100 }], props: ['chair'], glow: 'calf' },
  sitfeet: { f: p({ ...SIT, tn: 96, tf: 96 }, { tn: 98, tf: 98 }), props: ['chair'], glow: 'belly' },
  sitquad: { f: p({ ...SIT, sn: 34, sf: 34, an: 150, af: 150 }, { sn: 38, sf: 38 }), props: ['chair'], glow: 'thigh' },
  sitglute: { f: p(SIT, { hip: [82, 119] }), props: ['chair'], glow: 'hip' },
  sitbrace: { f: p(SIT, { b: 174 }), props: ['chair'], glow: 'belly' },
  sitknees: { f: p({ ...FSIT, tn: 14, tf: 14 }, { tn: 4, tf: 4 }), props: ['stool'], glow: 'knees' },
  sitopen: { f: p({ ...FSIT, tn: 6, tf: 6 }, { tn: 34, tf: 34, sn: 6, sf: 6 }), props: ['stool'], glow: 'knees' },
  sittall: { f: p({ ...SIT, b: 176 }, { b: 181, hip: [82, 120] }), props: ['chair'], glow: 'spine', slow: 1.6 },
  sitbreath: { f: p(SIT, { b: 184, un: 18 }), props: ['chair'], glow: 'chest', slow: 2.6 },
  sitshrug: { f: p(FSIT, { lift: 7 }), props: ['stool'], glow: 'shoulders' },
  sitneck: { f: [FSIT, { ...FSIT, look: 6 }, FSIT, { ...FSIT, look: -6 }], props: ['stool'], slow: 1.4 },
  sitside: { f: [FSIT, { ...FSIT, b: 162 }, FSIT, { ...FSIT, b: 198 }], props: ['stool'], slow: 1.4 },
  sittwist: { f: [{ ...FSIT, un: 58, en: -62, uf: 58, ef: -62 }, { ...FSIT, un: 40, en: -80, uf: 76, ef: -40, look: 6, turn: 5 }, { ...FSIT, un: 58, en: -62, uf: 58, ef: -62 }, { ...FSIT, un: 76, en: -40, uf: 40, ef: -80, look: -6, turn: -5 }], props: ['stool'] },
  sitreach: { f: p(SIT, { un: 172, en: 176, uf: 168, ef: 174 }), props: ['chair'] },
  sitfwd: { f: p(SIT, { un: 88, en: 90, uf: 84, ef: 88 }), props: ['chair'] },
  sitblade: { f: p({ ...SIT, un: 20, en: 96, uf: 16, ef: 92 }, { un: -34, en: 78, uf: -28, ef: 78 }), props: ['chair'], glow: 'shoulders' },
  sittuck: { f: p({ ...SIT, b: 194, un: -8, en: 20, uf: -8, ef: 20 }, { tn: 126, tf: 126, sn: 20, sf: 20 }), props: ['chair'], glow: 'belly' },
  sitpress: { f: p({ ...SIT, un: 46, en: 88, uf: 42, ef: 86 }, { un: 40, en: 84, uf: 36, ef: 82, hip: [82, 120] }), props: ['chair', 'desk'], glow: 'arms' },
  sitarms: { f: p({ ...SIT, un: 14, en: 52, uf: 10, ef: 48 }, { un: 8, en: 40, uf: 4, ef: 38, hip: [82, 119] }), props: ['chair'], glow: 'arms' },
  palms: { f: p({ ...FSIT, un: 52, en: -112, uf: 52, ef: -112 }, { un: 46, en: -106, uf: 46, ef: -106 }), props: ['stool'], glow: 'arms' },
  sitlean: { f: p(SIT, { b: 142, un: 30, en: 70 }), props: ['chair'], glow: 'hip' },
  sitstand: { f: [SIT, { ...SIT, b: 146, un: 60, en: 88, uf: 56, ef: 84 }, { ...STAND, hip: [104, 88], b: 180 }, { ...SIT, b: 146, un: 60, en: 88, uf: 56, ef: 84 }], props: ['chair'] },
  sitpunch: { f: alt({ ...SIT, ...GUARD }, { un: 88, en: 91 }, { uf: 86, ef: 90 }), props: ['chair'], slow: 0.42 },
  sitcrunch: { f: [{ ...SIT, un: 110, en: 160, uf: 110, ef: 160 }, { ...SIT, b: 168, un: 72, en: 128, uf: 110, ef: 160, tf: 122, sf: 10 }, { ...SIT, un: 110, en: 160, uf: 110, ef: 160 }, { ...SIT, b: 168, un: 110, en: 160, uf: 72, ef: 128, tn: 122, sn: 10 }], props: ['chair'], glow: 'belly' },
  sithug: { f: p({ ...SIT, tn: 128, sn: 24, un: 46, en: 74 }, { tn: 136, sn: 30 }), props: ['chair'], glow: 'hip', slow: 1.8 },
  sitjacks: { f: p({ ...FSIT, tn: 8, tf: 8 }, { un: 118, en: 124, uf: 118, ef: 124, tn: 36, tf: 36, sn: 10, sf: 10 }), props: ['stool'] },
  // standing
  squat: { f: p(STAND, { hip: [82, 124], b: 152, tn: 74, sn: -22, tf: 74, sf: -22, un: 78, en: 88, uf: 74, ef: 86 }) },
  calf: { f: p({ ...STAND, un: 40, en: 82 }, { hip: [100, 92], an: 38, af: 38 }), props: ['high'], glow: 'calf' },
  standtoe: { f: p(STAND, { an: 122, af: 122 }), glow: 'calf' },
  pushup: { f: p({ ...STAND, hip: [92, 104], b: 158, un: 84, en: 92, uf: 82, ef: 90, tn: -22, sn: -22, tf: -22, sf: -22 }, { hip: [98, 106], b: 150, un: 40, en: 128, uf: 38, ef: 126, tn: -26, sn: -26, tf: -26, sf: -26 }), props: ['wall'], glow: 'arms' },
  punch: { f: alt({ ...STAND, ...GUARD, tn: 14, sn: 4, tf: -16, sf: -20 }, { un: 88, en: 91, b: 176 }, { uf: 86, ef: 90, b: 176 }), slow: 0.42 },
  march: { f: [STAND, { ...STAND, tn: 82, sn: 4, uf: 40, ef: 96, un: -30, en: 20 }, STAND, { ...STAND, tf: 82, sf: 4, un: 40, en: 96, uf: -30, ef: 20 }] },
  sideleg: { f: [FRONT, { ...FRONT, tn: 34, sn: 34, un: 34, en: 30 }, FRONT, { ...FRONT, tf: 34, sf: 34, uf: 34, ef: 30 }] },
  lunge: { f: p(STAND, { hip: [96, 122], tn: 80, sn: 0, tf: -24, sf: -72, un: 30, en: 80, uf: 26, ef: 76, af: 30 }) },
  stepback: { f: p(STAND, { hip: [98, 103], tf: -32, sf: -34, tn: 10, sn: 6, af: 60 }) },
  hinge: { f: p({ ...STAND, un: 14, en: 60, uf: 12, ef: 58 }, { hip: [88, 101], b: 116, un: 20, en: 40, uf: 16, ef: 38, tn: 14, sn: -2, tf: 14, sf: -2 }), glow: 'hip' },
  crunch: { f: [{ ...STAND, un: 120, en: 165, uf: 120, ef: 165 }, { ...STAND, b: 166, un: 66, en: 130, uf: 120, ef: 165, tf: 104, sf: 14 }, { ...STAND, un: 120, en: 165, uf: 120, ef: 165 }, { ...STAND, b: 166, uf: 66, ef: 130, un: 120, en: 165, tn: 104, sn: 14 }], glow: 'belly' },
  jacks: { f: p(FRONT, { un: 142, en: 160, uf: 142, ef: 160, tn: 22, sn: 20, tf: 6, sf: 4 }) },
  wallsit: { f: p({ ...STAND, hip: [70, 128], b: 180, tn: 84, sn: 0, tf: 84, sf: 0, un: 20, en: 60 }, { hip: [70, 129] }), props: ['backwall'], glow: 'thigh' },
  flamingo: { f: p({ ...FRONT, un: 84, en: 88, uf: 84, ef: 88, tn: 28, sn: -46 }, { un: 92, en: 94, uf: 78, ef: 82, b: 177 }), slow: 1.6 },
  standglute: { f: p(STAND, { hip: [104, 99], b: 184 }), glow: 'hip' },
  standbrace: { f: p(STAND, { b: 177 }), glow: 'belly' },
  standtall: { f: p({ ...STAND, b: 177 }, { hip: [100, 98], b: 181 }), glow: 'spine', slow: 1.8 },
  standlegfwd: { f: alt(STAND, { tn: 44, sn: 46, an: 130 }, { tf: 44, sf: 46, af: 130 }) },
  heelcurl: { f: alt(STAND, { tn: -4, sn: -92, an: 0 }, { tf: -4, sf: -92, af: 0 }) },
  standshrug: { f: p(FRONT, { lift: 7 }), glow: 'shoulders' },
  standneck: { f: [FRONT, { ...FRONT, look: 6 }, FRONT, { ...FRONT, look: -6 }], slow: 1.4 },
  standside: { f: [FRONT, { ...FRONT, b: 160, uf: 150, ef: 200 }, FRONT, { ...FRONT, b: 200, un: 150, en: 200 }], slow: 1.4 },
  standtwist: { f: [{ ...FRONT, un: 40, en: -96, uf: 40, ef: -96 }, { ...FRONT, un: 26, en: -90, uf: 60, ef: -104, look: 6, turn: 5 }, { ...FRONT, un: 40, en: -96, uf: 40, ef: -96 }, { ...FRONT, un: 60, en: -104, uf: 26, ef: -90, look: -6, turn: -5 }] },
  standreach: { f: p(STAND, { un: 172, en: 176, uf: 168, ef: 174 }) },
  standblade: { f: p({ ...STAND, un: 14, en: 90, uf: 10, ef: 88 }, { un: -36, en: 74, uf: -30, ef: 74 }), glow: 'shoulders' },
  standpress: { f: p({ ...STAND, b: 172, un: 30, en: 52, uf: 26, ef: 50 }, { un: 26, en: 46, uf: 22, ef: 44, b: 170 }), props: ['high'], glow: 'arms' },
  standcircle: { f: alt({ ...STAND, un: 40, en: 82, tn: 16, sn: -6, an: 40 }, { an: 20, sn: -12 }, { an: 60, sn: 0 }), props: ['high'], glow: 'calf' },
  // lying
  bridge: { f: p(LIE, { hip: [112, 124], b: -66, tn: 112, sn: 12, tf: 112, sf: 12, un: 62, en: 90, uf: 62, ef: 90 }), props: ['bed'], glow: 'hip' },
  legraise: { f: alt(LONG, { tn: 166, sn: 168 }, { tf: 166, sf: 168 }), props: ['bed'] },
  lieglow: { f: p(LIE, { hip: [112, 144] }), props: ['bed'], glow: 'hip' },
  liepump: { f: p(LONG, { an: 100, af: 100 }), props: ['bed'], glow: 'calf' },
  scissor: { f: [{ ...LONG, tn: 118, sn: 118, tf: 102, sf: 102 }, { ...LONG, tn: 102, sn: 102, tf: 118, sf: 118 }], props: ['bed'] },
  heelslide: { f: alt(LONG, { tn: 138, sn: 38, an: 90 }, { tf: 138, sf: 38, af: 90 }), props: ['bed'] },
  clam: { f: p({ ...LIE, tn: 108, sn: 66, tf: 108, sf: 66 }, { tn: 150, sn: 34 }), props: ['bed'], glow: 'hip' },
  deadbug: { f: alt({ ...LIE, tn: 180, sn: 90, tf: 180, sf: 90, un: 180, en: 180, uf: 180, ef: 180 }, { tn: 112, sn: 100, uf: 240, ef: 240 }, { tf: 112, sf: 100, un: 240, en: 240 }), props: ['bed'], glow: 'belly' },
  liesqueeze: { f: p(LIE, { tn: 141, tf: 135 }), props: ['bed', 'pillow'], glow: 'knees' },
  bicycle: { f: [{ ...LIE, tn: 170, sn: 70, tf: 122, sf: 108 }, { ...LIE, tn: 122, sn: 108, tf: 170, sf: 70 }], props: ['bed'] },
  kneehug: { f: p({ ...LIE, tn: 208, sn: 60, tf: 206, sf: 60, un: 112, en: 118, uf: 112, ef: 118 }, { tn: 214, sn: 64, tf: 212, sf: 64 }), props: ['bed'], glow: 'spine', slow: 2 },
};
export const hasMotion = (id) => !!M[id];
export const MOTION_IDS = Object.keys(M);

const KEYS = ['b', 'un', 'en', 'uf', 'ef', 'tn', 'sn', 'tf', 'sf', 'an', 'af', 'lift', 'look', 'turn'];
function mix(a, b, k) {
  const o = { front: a.front, hip: [a.hip[0] + (b.hip[0] - a.hip[0]) * k, a.hip[1] + (b.hip[1] - a.hip[1]) * k] };
  for (const key of KEYS) o[key] = (a[key] || 0) + ((b[key] || 0) - (a[key] || 0)) * k;
  return o;
}

export function joints(q) {
  const m = q.front ? -1 : 1; // the far side mirrors in the front view
  const sh = go(q.hip, q.b, L.torso);
  const off = q.front ? 14 : 0, hoff = q.front ? 9 : 0;
  const lift = q.lift || 0, turn = q.turn || 0;
  const one = (side, u, e) => {
    const s = [sh[0] + side * off + turn * 0.4, sh[1] - lift + 4];
    const el = go(s, u * (side < 0 ? m : 1), L.upper);
    const wr = go(el, e * (side < 0 ? m : 1), L.fore);
    return [s, el, wr, go(el, e * (side < 0 ? m : 1), L.fore + 6)]; // the glove sits on the forearm's own line
  };
  const leg = (side, t, s, a) => {
    const f = side < 0 ? m : 1;
    const h = [q.hip[0] + side * hoff, q.hip[1]];
    const kn = go(h, t * f, q.front && t > 12 ? L.thigh * 0.72 : L.thigh);
    const an = go(kn, s * f, L.shin);
    return [h, kn, an, go(an, a * f, q.front ? 8 : L.foot)];
  };
  return { hip: q.hip, sh: [sh[0] + turn * 0.4, sh[1]], head: go(sh, q.b, 20), look: q.look || 0,
    near: one(1, q.un, q.en), far: one(-1, q.uf, q.ef), legN: leg(1, q.tn, q.sn, q.an), legF: leg(-1, q.tf, q.sf, q.af) };
}

const pt = (a) => `${a[0].toFixed(1)},${a[1].toFixed(1)}`;
const line = (pts, w, c) => `<polyline points="${pts.map(pt).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const PROPS = {
  chair: '<path d="M62 134h42M66 134v32M100 134v32M62 134V84" class="fg-prop"/>',
  stool: '<path d="M76 136h48M82 136v32M118 136v32" class="fg-prop"/>',
  high: '<path d="M116 100h62M170 100v80" class="fg-prop"/>',
  desk: '<path d="M128 112h50M170 112v54" class="fg-prop"/>',
  wall: '<path d="M158 24v156" class="fg-prop"/>',
  backwall: '<path d="M56 24v156" class="fg-prop"/>',
  bed: '<path d="M14 160h172M22 160v18M178 160v18" class="fg-prop"/>',
  pillow: '<ellipse cx="140" cy="120" rx="9" ry="13" fill="#7fb7ff" opacity=".8"/>',
};

function draw(q, m) {
  const j = joints(q), skin = '#ffd2a1', far = '#c98f62', kit = '#ff6b2c', glove = '#e2464f', gloveFar = '#a32f38';
  const spot = { hip: j.hip, belly: [(j.hip[0] * 2 + j.sh[0]) / 3, (j.hip[1] * 2 + j.sh[1]) / 3], chest: [(j.hip[0] + j.sh[0] * 3) / 4, (j.hip[1] + j.sh[1] * 3) / 4],
    spine: [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2], shoulders: j.sh, arms: j.near[1], thigh: [(j.legN[0][0] + j.legN[1][0]) / 2, (j.legN[0][1] + j.legN[1][1]) / 2],
    knees: [(j.legN[1][0] + j.legF[1][0]) / 2, (j.legN[1][1] + j.legF[1][1]) / 2], calf: [(j.legN[1][0] + j.legN[2][0]) / 2, (j.legN[1][1] + j.legN[2][1]) / 2] }[m.glow];
  const [hx, hy] = j.head;
  const lie = Math.abs(q.b) < 100, eye = q.front ? j.look : 6;
  const face = lie ? `<circle cx="${hx.toFixed(1)}" cy="${(hy - 6).toFixed(1)}" r="1.8" fill="#2a1712"/>`
    : (q.front ? [-5, 5] : [0]).map((d) => `<circle cx="${(hx + d + eye).toFixed(1)}" cy="${(hy - 1).toFixed(1)}" r="1.8" fill="#2a1712"/>`).join('');
  return line(j.far.slice(0, 3), 9, q.front ? skin : far) + `<circle cx="${j.far[3][0].toFixed(1)}" cy="${j.far[3][1].toFixed(1)}" r="8" fill="${q.front ? glove : gloveFar}"/>`
    + line(j.legF, 11, q.front ? skin : far) + line([j.legF[0], [(j.legF[0][0] + j.legF[1][0]) / 2, (j.legF[0][1] + j.legF[1][1]) / 2]], 14, '#b8461a')
    + line([j.hip, j.sh], q.front ? 26 : 22, skin) + line([j.hip, [j.hip[0] * 0.8 + j.sh[0] * 0.2, j.hip[1] * 0.8 + j.sh[1] * 0.2]], q.front ? 27 : 23, kit)
    + line(j.legN, 11, skin) + line([j.legN[0], [(j.legN[0][0] + j.legN[1][0]) / 2, (j.legN[0][1] + j.legN[1][1]) / 2]], 15, kit)
    + `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="14" fill="${skin}"/>` + (lie ? '' : `<path d="M${(hx - 14).toFixed(1)} ${(hy - 5).toFixed(1)}h28" stroke="${glove}" stroke-width="5"/>`) + face
    + (spot ? `<circle cx="${spot[0].toFixed(1)}" cy="${spot[1].toFixed(1)}" r="17" class="fg-glow"/>` : '')
    + line(j.near.slice(0, 3), 9, skin) + `<circle cx="${j.near[3][0].toFixed(1)}" cy="${j.near[3][1].toFixed(1)}" r="8" fill="${glove}"/>`;
}

const ease = (k) => (1 - Math.cos(k * Math.PI)) / 2;

export function figureSVG(motion, t = null) {
  const m = M[motion] || M.standtall;
  const n = m.f.length;
  let body;
  if (t === null) body = draw(m.f[1], m); // still: the working end of the move
  else {
    const step = m.slow || 0.85, u = (t / step) % n, i = Math.floor(u);
    body = draw(mix(m.f[i], m.f[(i + 1) % n], ease(Math.min(1, (u - i) * 1.25))), m);
  }
  const has = (x) => (m.props || []).includes(x);
  const floor = has('bed') ? '' : `<path d="M20 ${has('chair') ? 168 : 184}h160" class="fg-floor"/>`;
  return floor + (m.props || []).map((x) => PROPS[x]).join('') + body;
}

export function mountFigure(el, motion, label) {
  if (!el) return () => {};
  if (el.__fig) el.__fig();
  el.innerHTML = `<svg viewBox="0 0 200 190" role="img" aria-label="${String(label || 'How the move looks').replace(/[<>"&]/g, '')}"></svg>`;
  const svg = el.firstChild;
  let raf = 0, dead = false, seen = 0;
  const start = performance.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = () => { dead = true; cancelAnimationFrame(raf); if (el.__fig === stop) el.__fig = null; };
  el.__fig = stop;
  if (calm) { svg.innerHTML = figureSVG(motion); return stop; }
  const tick = (now) => {
    if (dead) return;
    if (!el.isConnected && seen++ > 30) return stop();
    svg.innerHTML = figureSVG(motion, Math.max(0, now - start) / 1000);
    raf = requestAnimationFrame(tick);
  };
  tick(start);
  return stop;
}

// Test: in every pose of a motion the glove lies on the straight line elbow -> wrist
export function checkWrists(id) {
  return M[id].f.every((q) => { const j = joints(mix(q, q, 0)); return [j.near, j.far].every(([, e, w, g]) => Math.abs((w[0] - e[0]) * (g[1] - e[1]) - (w[1] - e[1]) * (g[0] - e[0])) < 0.01); });
}
