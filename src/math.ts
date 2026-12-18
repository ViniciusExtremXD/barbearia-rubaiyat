/* Contas pequenas. Matrizes 3×3, colunas = eixos da peça. */
import type { Mat, V3 } from './scene';

export const { PI, sin, cos, min, max, abs, hypot, floor, exp } = Math;
export const TAU = PI * 2;
export const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const lin = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export const ramp = (x: number, a: number, b: number) => { const t = lin(x, a, b); return t * t * (3 - 2 * t); };
export const unit = (v: V3): V3 => { const l = hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
export const rnd = (n: number) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };

export const mul = (A: Mat, B: Mat): Mat => {
  const o: Mat = [];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[r + 3] * B[c * 3 + 1] + A[r + 6] * B[c * 3 + 2]);
  return o;
};
/** giro em y, depois em x, depois em z */
export const rot = (yaw: number, pitch = 0, roll = 0): Mat => {
  const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll);
  return mul(mul([a, 0, -b, 0, 1, 0, b, 0, a], [1, 0, 0, 0, c, d, 0, -d, c]), [e, f, 0, -f, e, 0, 0, 0, 1]);
};
export const turnZ = (a: number): Mat => [cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1];
export const apply = (M: Mat, v: V3): V3 => [0, 1, 2].map((r) => M[r] * v[0] + M[r + 3] * v[1] + M[r + 6] * v[2]) as V3;
export const unapply = (M: Mat, v: V3): V3 => [0, 1, 2].map((c) => M[c * 3] * v[0] + M[c * 3 + 1] * v[1] + M[c * 3 + 2] * v[2]) as V3;
