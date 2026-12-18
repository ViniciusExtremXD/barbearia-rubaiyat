/* =========================================================================
   Barbearia Rubaiyat: o ritual.

     0  abertura   a navalha aberta, no escuro
     1  a toalha   vapor; a foto aparece por trás dele
     2  a navalha  a lâmina atravessa a tela e o que ela corta vira a próxima foto
     3  o corte    ela vira e passa de novo, para o outro lado
     4  (fim)      o espelho da lâmina enche a tela: claro
     final         três pontos, as três unidades, viram o ponto do letreiro
   ========================================================================= */
import { play, view, type Disc, type Film, type Stage } from './stage';
import type { Frame, Item, Mat, V3 } from './scene';
import { FIO, HEEL, TIP, WORD } from './shapes';
import { PI, add, apply, lin, max, min, mix, mix3, mul, ramp, rot, sin, turnZ } from './math';

const PHOTOS = ['toalha', 'navalha', 'corte'];
const MID = (HEEL + TIP) / 2;

/** a navalha inteira: lâmina, e o cabo aberto em phi (0 = fechada) */
function razor(f: Frame, c: V3, s: number, m: Mat, phi: number, o: Partial<Item> = {}) {
  const cabo = mul(m, turnZ(phi));
  f.items.push({ mesh: 'blade', c, s, m, ...o }, { mesh: 'handle', c, s, m: cabo, ...o }, { mesh: 'pins', c, s, m: cabo, ...o });
}
const turnX = (a: number): Mat => rot(0, a);

let spots: Disc[] = [], sign = { x: 0, y: 0, w: 1 }, hot = -1;

/** onde a navalha descansa na abertura */
function rest(S: Stage): Disc {
  if (S.wide) return { x: 0.71 * S.w, y: 0.5 * S.h, r: min(0.24 * S.w, 0.42 * S.h) };
  const top = min(S.foot(0), S.h * 0.7), free = S.h - top;
  return { x: 0.5 * S.w, y: top + free * 0.5, r: min(0.44 * S.w, free * 0.5) };
}

const film: Film = {
  rest, day: (x, n) => x > n + 0.62,

  start(S) {
    return Promise.all(PHOTOS.map(async (p, i) => {
      try { const b = await (await fetch(`${import.meta.env.BASE_URL}img/${p}-${S.wide ? 1200 : 720}.webp`)).blob(); S.scene.setPhoto(i, await createImageBitmap(b)); } catch { /* fica o escuro */ }
    }));
  },
  measure(S) {
    const clear = (s: string) => document.querySelector<HTMLElement>(s);
    spots = [...document.querySelectorAll('[data-dot]')].map((e) => S.disc(e));
    const e = clear('[data-word]'); if (e) { const r = e.getBoundingClientRect(); sign = { x: r.left, y: r.bottom, w: r.width }; }
  },
  write(S, atEnd) {
    const st = document.documentElement.style, q = S.q, u = atEnd ? ramp(q, 0.3, 0.36) * (1 - ramp(q, 0.6, 0.66)) : 0, e = atEnd ? ramp(q, 0.84, 0.93) : 0;
    st.setProperty('--units', u.toFixed(3)); st.setProperty('--end', e.toFixed(3));
    const U = document.querySelector<HTMLElement>('.units')!, E = document.querySelector<HTMLElement>('.end')!;
    U.style.visibility = u > 0.01 ? 'visible' : 'hidden'; U.inert = u < 0.5; E.style.visibility = e > 0.01 ? 'visible' : 'hidden'; E.inert = e < 0.5;
    U.querySelectorAll<HTMLElement>('li').forEach((li, i) => li.style.setProperty('--on', (atEnd ? ramp(q, 0.31 + i * 0.03, 0.37 + i * 0.03) : 0).toFixed(3)));
  },

  compose(S) {
    const { w, h, wide, x, t } = S, { f, at, wr, px } = view(S), D = rest(S), look = S.mx * 0.4, nod = S.my * 0.25;
    f.env = [S.mx * 0.55 + x * 0.5 + 0.06 * sin(t * 0.35) + 0.22 * (1 - ramp(x, 0.5, 1)), S.my * 0.3];

    /* ---------- a foto ---------- */
    const i0 = Math.min(3, Math.floor(x)), foot = mix(S.foot(i0), S.foot(i0 + 1), ramp(x, i0 + 0.8, i0 + 1.1)), top = wide ? 0 : min(foot - h * 0.11, h * 0.3);
    f.box = wide ? [w * 0.485, 0, w, h] : [0, top, w, h];
    f.fade = wide ? [w * 0.15, 1, 1, 1] : [1, h * 0.27, 1, 1];
    const come = ramp(x, 0.86, 1.2), gone = 1 - ramp(x, 4.02, 4.3), slow = (a: number) => 1.1 - 0.1 * lin(x, a - 0.2, a + 1);
    f.a = { tex: 0, focus: wide ? [0.5, 0.5] : [0.5, 0.46], zoom: slow(1), on: come };
    f.steam = (0.16 * ramp(x, 0.2, 0.8) + 0.9 * ramp(x, 0.8, 1.06) - 0.55 * ramp(x, 1.2, 1.7)) * (1 - ramp(x, 1.86, 2.2)) + 0.10 * (1 - ramp(x, 0.1, 0.8));
    f.warm = 0.9 * come * gone * (1 - 0.5 * ramp(x, 3.9, 4.2)); f.mirror = x < 2 ? 0 : x < 3.05 ? 1 : 2;

    /* ---------- a passada: pos = onde está o fio, side = para onde ele aponta ---------- */
    const first = x < 2.5, L = wide ? 0.98 * h : 1.2 * w, s = wr(L / (TIP - HEEL)), sp = L / (TIP - HEEL);
    const A = wide ? w * 1.22 : h * 1.2, B = wide ? w * 0.485 : max(S.foot(2) + 0.06 * h, h * 0.40), go1 = ramp(x, 1.8, 2.2), flip = ramp(x, 2.66, 2.92), go2 = ramp(x, 2.88, 3.24);
    const pos = first ? mix(A, B, go1) : mix(B, wide ? w * 1.30 : h * 1.24, go2) + (wide ? 1 : 1) * 0.0;
    const there = go1 > 0 && go2 < 1;
    const ahead = mix(PI, 0, flip); // o fio aponta para a frente do movimento
    const lean = (wide ? 0.10 : 0.07) * (first ? 1 - go1 * 0.75 : 0.25 + go2 * 0.9), breathe = 0.012 * sin(t * 0.7);
    const E0 = wide ? PI / 2 + lean + breathe : lean + breathe;
    if (there) {
      const m = mul(mul(rot(wide ? 0 : look * 0.2, wide ? nod * 0.3 : 0), turnZ(E0)), turnX(ahead + (wide ? look : nod) * 0.5 + 0.16 * sin(go1 * PI) - 0.1));
      const off = 0.214 * sp * Math.cos(ahead); // do eixo ao fio
      const c = wide ? at(pos - off, h * 0.5 + MID * sp) : at(w * 0.5 - MID * sp, pos - off);
      razor(f, c, s, m, PI - 0.16 * (first ? 1 - go1 : go2) - 0.05);
      const p0 = px(add(c, apply(m, FIO[0].map((v) => v * s) as V3))), p1 = px(add(c, apply(m, FIO[1].map((v) => v * s) as V3)));
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l;
      const cx = p0[0] - nx * 9, want = first ? 1 : -1; // o lado já cortado
      if ((wide ? nx : ny) * want < 0) { nx = -nx; ny = -ny; }
      void cx; f.cut = [nx, ny, -(nx * p0[0] + ny * p0[1])];
    } else f.cut = [0, 0, x < 2 ? -1e4 : 1e4];
    if (first) f.b = { tex: 1, focus: wide ? [0.62, 0.55] : [0.6, 0.52], zoom: slow(2), on: ramp(x, 1.8, 1.82) };
    else { f.a = { tex: 1, focus: wide ? [0.62, 0.55] : [0.6, 0.52], zoom: slow(2), on: 1 }; f.b = { tex: 2, focus: wide ? [0.66, 0.36] : [0.62, 0.36], zoom: slow(3), on: gone }; }
    if (x > 4) f.a!.on = 0;

    /* ---------- a abertura: ela flutua, e desce quando o vapor sobe ---------- */
    const leave = ramp(x, 0.74, 1.1);
    if (leave < 1) {
      const k = wr(D.r) * 0.94, open = mix(2.42, 2.9, ramp(x, 0, 0.8)) + 0.03 * sin(t * 0.5);
      const m = mul(mul(rot(look - 0.30 + 0.05 * sin(t * 0.4), 0.16 + nod), turnZ((wide ? 1.16 : 0.92) + x * 0.16 + leave * 0.5)), turnX(0.42 + 0.06 * sin(t * 0.33) + x * 0.4));
      const c0 = at(D.x + (wide ? 0.06 : 0.0) * D.r, D.y + 0.20 * D.r + leave * h * 0.95);
      razor(f, [c0[0] + wr(leave * 0.12 * w), c0[1], c0[2]], k, m, open);
    }

    /* ---------- o espelho: a face da lâmina vira para a câmera e enche a tela ---------- */
    const into = lin(x, 3.86, 4.78);
    if (into > 0) {
      // a câmera mira o nome gravado: ele cresce até caber na tela, e aí passa por ela
      const a = ramp(into, 0, 0.46), near = ramp(into, 0.30, 0.70), past = ramp(into, 0.70, 1) ** 1.4, z = 0.3 * near + 0.7 * past;
      const k = wr(mix(mix((wide ? 0.36 : 0.66) * w, 1.98 * w, near), max(w, h * 1.4) * 6.4, past));
      const m = mul(mul(rot((1 - a) * 1.2 + look * (1 - a), 0.10 * (1 - z)), turnZ(mix(-0.5, -0.10, a) * (1 - ramp(z, 0, 0.3)))), turnX(mix(1.5, 0.10, a)));
      const mid = apply(m, mix3([MID * k, -0.085 * k, 0], [0.81 * k, -0.100 * k, 0], ramp(into, 0.2, 0.6))), c = at(mix(w * 1.35, w * 0.5, a), h * 0.5);
      razor(f, [c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]], k, m, PI, { fill: ramp(into, 0.74, 0.97), lit: 1 + 0.5 * z });
      f.day = into >= 1 ? 1 : 0; if (into >= 1) f.items = [];
    }
    if (x > 4.78) { f.day = 1; f.items = []; f.a = f.b = undefined; }
    return f;
  },

  last(S) {
    const { w, h, q, t } = S, { f, at, wr } = view(S), look = S.mx * 0.35, nod = S.my * 0.22;
    // no fim a luz desce sobre a frente das letras, em diagonal, como na fachada
    const down = ramp(q, 0.70, 0.95); f.env = [S.mx * 0.7 + mix(0.5 * sin(q * 5), -0.30 + 0.16 * sin(t * 0.28), down), S.my * 0.4 + mix(0.12, 0.585, down) + 0.035 * sin(t * 0.21)]; f.box = [0, 0, w, h]; f.steam = 0.10;
    const H = sign.w / WORD.w, fly = (i: number) => ramp(q, 0.62 + i * 0.02, 0.76 + i * 0.02), up = ramp(q, 0.68, 0.88);
    const [x0, y0, x1, y1] = WORD.dot, end = { x: sign.x + ((x0 + x1) / 2) * H, y: sign.y - ((y0 + y1) / 2) * H, s: (x1 - x0) * H };
    const tilt = rot(look * 0.35, nod * 0.35);
    spots.forEach((d, i) => {
      const a = ramp(q, 0.12 + i * 0.04, 0.30 + i * 0.03), b = fly(i), boss = i === 2; if (a <= 0) return;
      const size = mix(d.r * 2 * (hot === i ? 1.14 : 1), end.s, b) * (boss ? 1 : 1 - ramp(q, 0.75 + i * 0.02, 0.79 + i * 0.02)); if (size < 0.5) return;
      const p0 = at(d.x, d.y - (1 - a) * h * 0.9), p1 = at(end.x, end.y), c = mix3(p0, p1, b); c[1] += sin(b * PI) * wr(h * 0.10);
      const spin = (1 - b) * (0.55 + 0.25 * sin(t * 0.5 + i) + (1 - a) * 3) + b * 0, m = mul(tilt, mul(rot(spin, 0.34 * (1 - b)), turnZ((1 - a) * 1.2)));
      f.items.push({ mesh: 'dot', c, s: wr(size), m });
    });
    if (up > 0) { // o letreiro se levanta, como na fachada
      const c = at(sign.x, sign.y), m = mul(tilt, rot(0, (1 - up) * -1.5)), off = at(sign.x, sign.y + (1 - up) * h * 0.16);
      f.items.push({ mesh: 'word', c: [c[0], off[1], (1 - up) * -0.6], s: wr(H), m, lit: 0.15 + 0.85 * ramp(up, 0.25, 1) });
    }
    return f;
  },
};

document.querySelectorAll<HTMLElement>('.units li').forEach((li, i) => { li.addEventListener('pointerenter', () => { hot = i; }); li.addEventListener('pointerleave', () => { hot = -1; }); });
export const startFilm = () => play(film);
