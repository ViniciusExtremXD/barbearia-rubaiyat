/* =========================================================================
   Barbearia Rubaiyat: o ritual.

     0  abertura   a navalha aberta, no escuro
     1  a toalha   vapor; a foto aparece por trás dele
     2  a navalha  a lâmina atravessa a tela e o que ela corta vira a próxima foto
     3  o corte    ela vira e passa de novo, para o outro lado
     4  a nota     o 5,0 do Google se levanta em aço, e as estrelas entram uma a uma
     5  (fim)      o espelho da lâmina enche a tela: claro
     final         três pontos, as três unidades, viram o ponto do letreiro
   ========================================================================= */
import { play, view, type Disc, type Film, type Stage } from './stage';
import type { Frame, Item, Mat, V3 } from './scene';
import { FIO, HEEL, NOTA, TIP, WORD } from './shapes';
import mapa from './mapa.json';
import { PI, add, apply, lin, max, min, mix, mix3, mul, ramp, rot, sin, turnZ } from './math';

const PHOTOS = ['toalha', 'navalha', 'corte'];
const MID = (HEEL + TIP) / 2;

/** a navalha inteira: lâmina, e o cabo aberto em phi (0 = fechada) */
function razor(f: Frame, c: V3, s: number, m: Mat, phi: number, o: Partial<Item> = {}) {
  const cabo = mul(m, turnZ(phi));
  f.items.push({ mesh: 'blade', c, s, m, ...o }, { mesh: 'handle', c, s, m: cabo, ...o }, { mesh: 'pins', c, s, m: cabo, ...o });
}
const turnX = (a: number): Mat => rot(0, a);

let place: Disc & { h: number } = { x: 0, y: 0, r: 1, h: 1 }, pins: HTMLElement[] = [], halves: number[] = [], sign = { x: 0, y: 0, w: 1 }, hot = -1, lastHot = 0, heat = 0;

/** onde a navalha descansa na abertura */
function rest(S: Stage): Disc {
  if (S.wide) return { x: 0.71 * S.w, y: 0.5 * S.h, r: min(0.24 * S.w, 0.42 * S.h) };
  const top = min(S.foot(0), S.h * 0.7), free = S.h - top;
  return { x: 0.5 * S.w, y: top + free * 0.5, r: min(0.44 * S.w, free * 0.5) };
}

/** as ruas só aparecem no fim: carregam quando a pessoa já passou da metade */
let asked = false;
async function streets(S: Stage) {
  if (asked) return; asked = true;
  try { S.scene.setMap(await createImageBitmap(await (await fetch(`${import.meta.env.BASE_URL}img/mapa.webp`)).blob())); } catch { asked = false; }
}

const film: Film = {
  rest, day: (x, n) => x > n + 0.62,

  start(S) {
    return Promise.all(PHOTOS.map(async (p, i) => {
      try { const b = await (await fetch(`${import.meta.env.BASE_URL}img/${p}-${S.wide || (devicePixelRatio || 1) > 1.4 ? 1200 : 720}.webp`)).blob(); S.scene.setPhoto(i, await createImageBitmap(b)); } catch { /* fica o escuro */ }
    }));
  },
  measure(S) {
    const clear = (s: string) => document.querySelector<HTMLElement>(s);
    const b = clear('[data-mapa]')!.getBoundingClientRect(); place = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2, h: b.height }; pins = [...document.querySelectorAll<HTMLElement>('[data-pino]')]; halves = pins.map((p) => p.offsetWidth / 2 + 10);
    const e = clear('[data-word]'); if (e) { const r = e.getBoundingClientRect(); sign = { x: r.left, y: r.bottom, w: r.width }; }
  },
  write(S, atEnd) {
    const st = document.documentElement.style, q = S.q, u = atEnd ? ramp(q, 0.28, 0.34) * (1 - ramp(q, 0.6, 0.66)) : 0, e = atEnd ? ramp(q, 0.84, 0.93) : 0;
    st.setProperty('--units', u.toFixed(3)); st.setProperty('--end', e.toFixed(3));
    const U = document.querySelector<HTMLElement>('.units')!, E = document.querySelector<HTMLElement>('.end')!;
    U.style.visibility = u > 0.01 ? 'visible' : 'hidden'; U.inert = u < 0.5; E.style.visibility = e > 0.01 ? 'visible' : 'hidden'; E.inert = e < 0.5;
    U.querySelectorAll<HTMLElement>('li').forEach((li, i) => li.style.setProperty('--on', (atEnd ? ramp(q, 0.31 + i * 0.03, 0.37 + i * 0.03) : 0).toFixed(3)));
  },

  compose(S) {
    const { w, h, wide, x, t } = S, { f, at, wr, px } = view(S), D = rest(S), look = S.mx * 0.4, nod = S.my * 0.25;
    if (x > 1.5) streets(S);
    // na cena da nota a luz desce sobre a frente dos números, como no letreiro
    const shine = ramp(x, 3.86, 4.0) * (1 - ramp(x, 4.82, 4.96)), sweep = ramp(x, 3.98, 4.36);
    f.env = [mix(S.mx * 0.55 + (x - ramp(x, 4, 5)) * 0.5 + 0.06 * sin(t * 0.35) + 0.22 * (1 - ramp(x, 0.5, 1)), S.mx * 0.7 + mix(0.7, -0.30 + 0.16 * sin(t * 0.28), sweep), shine), mix(S.my * 0.3, S.my * 0.4 + mix(0.12, wide ? 0.62 : 0.79, sweep) + 0.035 * sin(t * 0.21), shine)];

    /* ---------- a foto ---------- */
    const i0 = Math.min(4, Math.floor(x)), foot = mix(S.foot(i0), S.foot(i0 + 1), ramp(x, i0 + 0.8, i0 + 1.1)), top = wide ? 0 : min(foot - h * 0.11, h * 0.3);
    f.box = wide ? [w * 0.485, 0, w, h] : [0, top, w, h];
    f.fade = wide ? [w * 0.15, 1, 1, 1] : [1, h * 0.27, 1, 1];
    const come = ramp(x, 0.86, 1.2), gone = 1 - ramp(x, 3.84, 4.06), slow = (a: number) => 1.1 - 0.1 * lin(x, a - 0.2, a + 1);
    f.a = { tex: 0, focus: wide ? [0.5, 0.5] : [0.5, 0.46], zoom: slow(1), on: come };
    f.steam = (0.16 * ramp(x, 0.2, 0.8) + 0.9 * ramp(x, 0.8, 1.06) - 0.55 * ramp(x, 1.2, 1.7)) * (1 - ramp(x, 1.86, 2.2)) + 0.10 * (1 - ramp(x, 0.1, 0.8)) + 0.12 * shine;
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
    if (x > 3.4) f.a!.on = 0;

    /* ---------- a abertura: ela flutua, e desce quando o vapor sobe ---------- */
    const leave = ramp(x, 0.74, 1.1);
    if (leave < 1) {
      const k = wr(D.r) * 0.94, open = mix(2.42, 2.9, ramp(x, 0, 0.8)) + 0.03 * sin(t * 0.5);
      const m = mul(mul(rot(look - 0.30 + 0.05 * sin(t * 0.4), 0.16 + nod), turnZ((wide ? 1.16 : 0.92) + x * 0.16 + leave * 0.5)), turnX(0.42 + 0.06 * sin(t * 0.33) + x * 0.4));
      const c0 = at(D.x + (wide ? 0.06 : 0.0) * D.r, D.y + 0.20 * D.r + leave * h * 0.95);
      razor(f, [c0[0] + wr(leave * 0.12 * w), c0[1], c0[2]], k, m, open);
    }

    /* ---------- a nota: 5,0 em aço, e as estrelas ---------- */
    const rise = ramp(x, 3.94, 4.22), fall = ramp(x, 4.84, 5.06);
    if (rise > 0 && fall < 1) {
      const head = S.foot(4), room = h - head, H = wide ? min(0.48 * h, 0.40 * w) : min(room * 0.58, (0.78 * w) / NOTA.w), X = wide ? 0.735 * w : 0.5 * w, Y = wide ? 0.45 * h : head + room * 0.41;
      const yaw = look * 0.9 - (wide ? 0.26 : 0.16) + 0.05 * sin(t * 0.4), tilt = nod * 0.6, lit = (1 - fall) * (0.1 + 0.95 * ramp(rise, 0.2, 1)), z = -1.6 * fall;
      const base = at(X, Y, z), m = rot(yaw, tilt - (1 - rise) * 1.5 + fall * 1.2);
      f.items.push({ mesh: 'grade', c: add(base, [0, -wr((1 - rise) * h * 0.2), 0]), s: wr(H), m, lit });
      for (let i = 0; i < 5; i++) {
        const a = ramp(x, 4.10 + i * 0.03, 4.24 + i * 0.03); if (a <= 0) continue;
        const turn = rot(yaw, tilt + fall * 1.2), p = apply(turn, [wr(H * 0.225) * (i - 2), -wr(H * 0.76) - wr(h * 0.12) * (1 - a), 0]);
        f.items.push({ mesh: 'star', c: add(base, p), s: wr(H * 0.092) * (0.4 + 0.6 * a), m: mul(turn, rot((1 - a) * 4.2)), lit: lit * a * 1.7, fill: 0.34 * lit * a });
      }
    }

    /* ---------- o espelho: a face da lâmina vira para a câmera e enche a tela ---------- */
    const into = lin(x, 4.86, 5.78);
    if (into > 0) {
      // a câmera mira o nome gravado: ele cresce até caber na tela, e aí passa por ela
      const a = ramp(into, 0, 0.46), near = ramp(into, 0.30, 0.70), past = ramp(into, 0.70, 1) ** 1.4, z = 0.3 * near + 0.7 * past;
      const k = wr(mix(mix((wide ? 0.36 : 0.66) * w, 1.98 * w, near), max(w, h * 1.4) * 6.4, past));
      const m = mul(mul(rot((1 - a) * 1.2 + look * (1 - a), 0.10 * (1 - z)), turnZ(mix(-0.5, -0.10, a) * (1 - ramp(z, 0, 0.3)))), turnX(mix(1.5, 0.10, a)));
      const mid = apply(m, mix3([MID * k, -0.085 * k, 0], [0.81 * k, -0.100 * k, 0], ramp(into, 0.2, 0.6))), c = at(mix(w * 1.35, w * 0.5, a), h * 0.5);
      razor(f, [c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]], k, m, PI, { fill: ramp(into, 0.74, 0.97), lit: 1 + 0.5 * z });
      f.day = into >= 1 ? 1 : 0; if (into >= 1) f.items = [];
    }
    if (x > 5.78) { f.day = 1; f.items = []; f.a = f.b = undefined; }
    return f;
  },

  last(S) {
    const { w, h, q, t } = S, { f, at, wr, px } = view(S), look = S.mx * 0.35, nod = S.my * 0.22;
    streets(S);
    // no fim a luz desce sobre a frente das letras, em diagonal, como na fachada
    const down = ramp(q, 0.70, 0.95); f.env = [S.mx * 0.7 + mix(0.5 * sin(q * 5), -0.30 + 0.16 * sin(t * 0.28), down), S.my * 0.4 + mix(0.12, 0.585, down) + 0.035 * sin(t * 0.21)]; f.box = [0, 0, w, h]; f.steam = 0.10;
    const H = sign.w / WORD.w, fly = (i: number) => ramp(q, 0.62 + i * 0.02, 0.76 + i * 0.02), up = ramp(q, 0.68, 0.88);
    const [x0, y0, x1, y1] = WORD.dot, end = { x: sign.x + ((x0 + x1) / 2) * H, y: sign.y - ((y0 + y1) / 2) * H, s: (x1 - x0) * H };
    const tilt = rot(look * 0.35, nod * 0.35);

    /* o mapa: uma placa deitada; a escala põe as três unidades dentro do lugar reservado */
    const flat = S.wide ? -0.86 : -0.72, on = ramp(q, 0.14, 0.28) * (1 - ramp(q, 0.60, 0.68)), A = mapa.w / 2, pts = mapa.unidades.map(([x, y]) => [x / A, y / A]);
    const M = mul(rot(look * 0.22 + (S.wide ? -0.16 : 0), flat + nod * 0.4), turnZ(S.wide ? 0.06 : 0)), mid: V3 = [(pts[0][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2, 0];
    const size = min(place.r * (S.wide ? 1.86 : 1.9), place.h * (S.wide ? 1.9 : 2.2)), K = wr(size), o = at(place.x, place.y + (S.wide ? 0 : 24)), off = apply(M, mid.map((v) => v * K) as V3), C: V3 = [o[0] - off[0], o[1] - off[1], o[2] - off[2]];
    heat += ((hot >= 0 ? 1 : 0) - heat) * 0.12; if (hot >= 0) lastHot = hot;
    f.map = { c: C, s: K, m: M, on, hot: [pts[lastHot][0], pts[lastHot][1], heat], keep: S.wide ? [place.x - place.r - 60, -999, 9999, 170] : [-999, place.y - place.h / 2 - 8, place.y + place.h / 2 + 12, 34] };
    const side = size * (S.wide ? 0.066 : 0.074);
    pts.forEach(([gx, gy], i) => {
      const a = ramp(q, 0.20 + i * 0.035, 0.34 + i * 0.035), b = fly(i), boss = i === 2, lift = i === lastHot ? heat : 0;
      const p0 = add(C, apply(M, [gx * K, gy * K, wr(side) * (0.42 + 0.35 * lift) + (1 - a) ** 2 * wr(h * 1.1)]));
      const pin = pins[i]; if (pin) { const t0 = px(add(C, apply(M, [gx * K, gy * K, wr(side) * (1.0 + 0.35 * lift)]))); pin.style.transform = `translate(${(max(halves[i], min(w - halves[i], t0[0])) - place.x + place.r).toFixed(1)}px, ${(t0[1] - side * 0.5 - place.y + place.h / 2).toFixed(1)}px)`; pin.style.opacity = (ramp(q, 0.33 + i * 0.03, 0.38 + i * 0.03) * (1 - ramp(q, 0.58, 0.62)) * (place.h > 170 ? 1 : 0)).toFixed(3); pin.style.visibility = place.h > 170 ? '' : 'hidden'; }
      if (a <= 0) return;
      const px1 = mix(side, end.s, b) * (boss ? 1 : 1 - ramp(q, 0.75 + i * 0.02, 0.79 + i * 0.02)); if (px1 < 0.5) return;
      const p1 = at(end.x, end.y), c = mix3(p0, p1, b); c[1] += sin(b * PI) * wr(h * 0.10);
      const turn = (1 - b) * ((1 - a) * 2.6 + (S.wide ? 0.06 : 0) + lift * 0.5), m = mul(mul(tilt, rot((1 - b) * (S.wide ? -0.16 : 0), mix(flat, 0, b))), turnZ(turn));
      f.items.push({ mesh: 'dot', c, s: wr(px1), m, lit: mix(1.45, 1, b) + 0.35 * lift });
    });
    if (up > 0) { // o letreiro se levanta, como na fachada
      const c = at(sign.x, sign.y), m = mul(tilt, rot(0, (1 - up) * -1.5)), off = at(sign.x, sign.y + (1 - up) * h * 0.16);
      f.items.push({ mesh: 'word', c: [c[0], off[1], (1 - up) * -0.6], s: wr(H), m, lit: 0.15 + 0.85 * ramp(up, 0.25, 1) });
    }
    return f;
  },
};

document.querySelectorAll<HTMLElement>('.units li, [data-pino]').forEach((e, i) => { for (const on of ['pointerenter', 'focusin']) e.addEventListener(on, () => { hot = i % 3; }); for (const off of ['pointerleave', 'focusout']) e.addEventListener(off, () => { hot = -1; }); });
export const startFilm = () => play(film);
