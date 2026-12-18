/* As peças em metal, feitas por conta: a navalha, o ponto e o letreiro.
   Unidade: o raio de ação da navalha. x vai do eixo para a ponta, y para as costas da lâmina. */
import earcut from 'earcut';
import logo from './logo.json';
import nota from './nota.json';

export interface Geo { v: Float32Array; n: Float32Array; idx: Uint32Array }
type P3 = [number, number, number];
const { sin, cos, PI, hypot, max, min, abs, sign } = Math;
const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** malha de uma grade de pontos, com normais pela própria superfície */
function grid(nu: number, nv: number, at: (u: number, v: number) => P3, loopV = false): Geo {
  const v = new Float32Array((nu + 1) * (nv + 1) * 3), n = new Float32Array(v.length), idx = new Uint32Array(nu * nv * 6);
  const e = 1e-3; let k = 0;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k += 3) {
    const a = i / nu, b = j / nv, p = at(a, b);
    const wrap = (q: number) => (loopV ? q : clamp(q));
    const u0 = at(clamp(a - e), b), u1 = at(clamp(a + e), b), v0 = at(a, wrap(b - e)), v1 = at(a, wrap(b + e));
    const U = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]], V = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
    const c = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = hypot(c[0], c[1], c[2]) || 1;
    for (let q = 0; q < 3; q++) { v[k + q] = p[q]; n[k + q] = c[q] / l; }
  }
  let q = 0;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx[q++] = a; idx[q++] = b; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b + 1; }
  return { v, n, idx };
}
export function join(...g: Geo[]): Geo {
  const nv = g.reduce((s, a) => s + a.v.length, 0), ni = g.reduce((s, a) => s + a.idx.length, 0);
  const o: Geo = { v: new Float32Array(nv), n: new Float32Array(nv), idx: new Uint32Array(ni) };
  let a = 0, b = 0;
  for (const x of g) { o.v.set(x.v, a); o.n.set(x.n, a); for (let i = 0; i < x.idx.length; i++) o.idx[b + i] = x.idx[i] + a / 3; a += x.v.length; b += x.idx.length; }
  return o;
}

/* ------------------------------------------------------------- a navalha */

export const TIP = 1.46, HEEL = 0.4;
/** contorno da lâmina: costas (em cima) e fio (embaixo) */
const back = (x: number) => {
  const tail = x < 0 ? 0.035 * (x / 0.3) ** 2 : 0;
  return mix(0.04 + tail, 0.062 + 0.004 * sin(((x - HEEL) / (TIP - HEEL)) * PI), smooth(0.34, 0.47, x)) - 0.07 * (1 - Math.sqrt(1 - clamp((x - TIP + 0.085) / 0.085) ** 2));
};
const edge = (x: number) => {
  const tail = x < 0 ? 0.055 * (x / 0.3) ** 2 : 0;
  return mix(-0.042 + tail, -0.212 - 0.006 * sin(((x - HEEL) / (TIP - HEEL)) * PI), smooth(HEEL - 0.01, HEEL + 0.055, x)) + 0.16 * (1 - Math.sqrt(1 - clamp((x - TIP + 0.17) / 0.17) ** 2));
};
/** o fio, para o corte da tela seguir a lâmina de verdade */
export const FIO: [P3, P3] = [[HEEL + 0.06, -0.214, 0], [TIP - 0.12, -0.214, 0]];
const half = (x: number, v: number) => {
  const shank = 0.034 * (1 - abs(2 * v - 1) ** 5) ** 0.4;
  const hollow = v < 0.86 ? 0.0012 + 0.033 * (v / 0.86) ** 2.5 : 0.0342 * Math.sqrt(max(0, 1 - ((v - 0.86) / 0.14) ** 2));
  const tip = 1 - 0.55 * smooth(TIP - 0.2, TIP, x), tail = x < -0.16 ? Math.sqrt(max(0, 1 - ((-x - 0.16) / 0.145) ** 2)) : 1;
  return mix(shank, hollow, smooth(HEEL - 0.03, HEEL + 0.07, x)) * tip * tail;
};
export function blade(nu: number, nv: number): Geo {
  // mais pontos no ombro e na ponta
  const X = (u: number) => { const a = -0.303, w = u + 0.045 * sin(u * 2 * PI * 1.5) * 0.6; return mix(a, TIP - 0.0005, clamp(w)); };
  const side = (s: number) => grid(nu, nv, (u, v) => { const x = X(u), q = s > 0 ? 1 - v : v; return [x, mix(edge(x), back(x), q), s * half(x, q)]; });
  return join(side(1), side(-1));
}
/** o cabo: duas talas com uma curva leve, a lâmina fecha entre elas */
const curve = (t: number) => 0.055 * sin(t * PI) - 0.05;
const wide = (t: number) => (0.066 + 0.034 * sin(clamp(t * 1.04) * PI) + 0.012 * t) * Math.sqrt(max(0, 1 - abs(2 * t - 1) ** 14));
export function handle(nu: number, nv: number): Geo {
  const tala = (s: number) => grid(nu, nv, (u, v) => {
    const t = clamp(u, 0.0008, 0.9992), x = mix(-0.1, 1.6, t), a = -s * v * 2 * PI, w = wide(t), sc = sign(cos(a)) * abs(cos(a)) ** 0.72, ss = sign(sin(a)) * abs(sin(a)) ** 0.62;
    return [x, curve(t) + w * sc, s * 0.061 + 0.0215 * ss * Math.sqrt(max(0, 1 - abs(2 * t - 1) ** 10))];
  }, true);
  return join(tala(1), tala(-1));
}
const disc = (x: number, y: number, r: number, z: number): Geo => grid(40, 8, (u, v) => { const a = -u * 2 * PI, q = v < 0.5 ? v * 2 : 1, h = v < 0.5 ? z + 0.006 * (1 - (v * 2) ** 2) : z - (v - 0.5) * 0.05; return [x + cos(a) * r * max(q, 0.001), y + sin(a) * r * max(q, 0.001), h]; });
const flip = (g: Geo): Geo => { const o = { v: g.v.slice(), n: g.n.slice(), idx: g.idx.slice() }; for (let i = 2; i < o.v.length; i += 3) { o.v[i] *= -1; o.n[i] *= -1; } for (let i = 0; i < o.idx.length; i += 3) { const t = o.idx[i]; o.idx[i] = o.idx[i + 1]; o.idx[i + 1] = t; } return o; };
export function pins(): Geo {
  const at: [number, number, number][] = [[0, 0, 0.03], [0.82, 0.004, 0.02], [1.47, -0.028, 0.024]];
  const s = join(...at.map(([x, y, r]) => disc(x, y, r, 0.083)));
  // o calço do fim do cabo, entre as talas
  const block = grid(24, 12, (u, v) => { const x = mix(1.36, 1.585, u), a = -v * 2 * PI, t = (x + 0.1) / 1.7; return [x, curve(t) + wide(t) * 0.9 * sign(cos(a)) * abs(cos(a)) ** 0.5, 0.042 * sign(sin(a)) * abs(sin(a)) ** 0.5]; }, true);
  return join(s, flip(s), block);
}

/* ----------------------------------------------------- letreiro e ponto */

type Ring = [number, number][];
/** recua um contorno para dentro (o chanfro) */
function inset(r: Ring, d: number, ccw: boolean): Ring {
  const n = r.length;
  return r.map((p, i) => {
    const a = r[(i + n - 1) % n], b = r[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]], lu = hypot(u[0], u[1]) || 1, lw = hypot(w[0], w[1]) || 1;
    const k = ccw ? 1 : -1, n1 = [(-u[1] / lu) * k, (u[0] / lu) * k], n2 = [(-w[1] / lw) * k, (w[0] / lw) * k];
    const m = [n1[0] + n2[0], n1[1] + n2[1]], q = max(0.35, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [p[0] + (m[0] / q) * d, p[1] + (m[1] / q) * d];
  });
}
const area = (r: Ring) => r.reduce((s, a, k) => { const b = r[(k + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function extrude(poly: Ring[], depth: number, bevel: number): Geo {
  const rings = poly.map((r, i) => ((area(r) > 0) === (i === 0) ? r : [...r].reverse())); // fora anti-horário, furos horário
  const v: number[] = [], n: number[] = [], idx: number[] = [];
  const top = rings.map((r) => inset(r, bevel, true)), z = depth / 2;
  const face = (zz: number, nz: number) => {
    const flat = top.flat(), holes: number[] = []; let c = 0; top.forEach((r, i) => { if (i) holes.push(c); c += r.length; });
    const b = v.length / 3; flat.forEach((p) => { v.push(p[0], p[1], zz); n.push(0, 0, nz); });
    const t = earcut(flat.flat(), holes); for (let i = 0; i < t.length; i += 3) nz > 0 ? idx.push(b + t[i], b + t[i + 1], b + t[i + 2]) : idx.push(b + t[i + 1], b + t[i], b + t[i + 2]);
  };
  face(z, 1); face(-z, -1);
  const band = (A: Ring, B: Ring, za: number, zb: number) => { for (let i = 0; i < A.length; i++) { // quinas vivas: cada lado com a sua normal, curvas suavizadas
    const j = (i + 1) % A.length, a = A[i], c = A[j], d = B[i], e = B[j], k = v.length / 3;
    const ex = c[0] - a[0], ey = c[1] - a[1], l = hypot(ex, ey) || 1; let nx = ey / l, ny = -ex / l; const s = hypot(d[0] - a[0], d[1] - a[1]), h = abs(zb - za), q = hypot(s, h) || 1, nz = (s / q) * (zb > za ? 1 : -1); const nr = h / q;
    const soft = (m: number) => { const p = A[(m + A.length - 1) % A.length], o = A[m], r = A[(m + 1) % A.length], u = [o[0] - p[0], o[1] - p[1]], w = [r[0] - o[0], r[1] - o[1]], lu = hypot(u[0], u[1]) || 1, lw = hypot(w[0], w[1]) || 1; if ((u[0] * w[0] + u[1] * w[1]) / lu / lw < 0.86) return [nx, ny]; const x = u[1] / lu + w[1] / lw, y = -u[0] / lu - w[0] / lw, g = hypot(x, y) || 1; return [x / g, y / g]; };
    const na = soft(i), nc = soft(j);
    v.push(a[0], a[1], za, c[0], c[1], za, d[0], d[1], zb, e[0], e[1], zb); n.push(na[0] * nr, na[1] * nr, nz, nc[0] * nr, nc[1] * nr, nz, na[0] * nr, na[1] * nr, nz, nc[0] * nr, nc[1] * nr, nz);
    zb > za ? idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) : idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  } };
  rings.forEach((r, i) => { band(r, top[i], z - bevel, z); band(r, top[i], -z + bevel, -z); band(r, r.map((p) => p), -z + bevel, z - bevel); });
  return { v: new Float32Array(v), n: new Float32Array(n), idx: new Uint32Array(idx) };
}
/** largura do letreiro (altura 1) e o lugar do ponto nele */
export const WORD = { w: logo.w, dot: logo.dot as [number, number, number, number] };
export const word = (): Geo => join(...(logo.word as unknown as Ring[][]).map((p) => extrude(p, 0.17, 0.011)));
/** o ponto: um cubo de lado 1, com chanfro, no centro */
export const dot = (): Geo => { const w = logo.dot[2] - logo.dot[0], h = logo.dot[3] - logo.dot[1], k = h / w; return extrude([[[-0.5, -0.5 * k], [0.5, -0.5 * k], [0.5, 0.5 * k], [-0.5, 0.5 * k]]], 0.17 / w, 0.011 / w); };
/** a nota do Google, altura 1, no centro; e uma estrela de raio 1 */
export const NOTA = { w: nota.w };
export const grade = (): Geo => join(...(nota.poly as unknown as Ring[][]).map((p) => extrude(p, 0.2, 0.012)));
export const star = (): Geo => extrude([Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.47 : 1; return [cos(a) * r, sin(a) * r] as [number, number]; })], 0.42, 0.05);
