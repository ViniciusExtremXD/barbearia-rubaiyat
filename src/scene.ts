/* A cena, em WebGL2 puro: a foto no fundo (com o vapor e o corte da navalha) e
   as peças em metal na frente. Não sabe da história: film.ts move tudo. */
import { blade, dot, grade, handle, pins, star, word, type Geo } from './shapes';
import logo from './logo.json';
import mapa from './mapa.json';

export type V3 = [number, number, number];
/** 3×3, colunas = eixos da peça no mundo */
export type Mat = number[];
export type Piece = 'blade' | 'handle' | 'pins' | 'word' | 'dot' | 'grade' | 'star';
export interface Item { mesh: Piece; c: V3; s: number; m: Mat; /** 0 … 1: vira luz, para entrar no claro */ fill?: number; /** brilho da luz na peça */ lit?: number }
export interface Photo { tex: number; /** ponto da foto que fica no centro, 0–1 */ focus: [number, number]; zoom: number; on: number }
export interface Frame {
  w: number; h: number; t: number; focal: number; cx: number; cy: number; cz: number;
  day: number; env: [number, number]; steam: number; warm: number;
  a?: Photo; b?: Photo;
  /** retângulo da foto (px) e a largura do esfumado em cada lado: esq, cima, dir, baixo */
  box: [number, number, number, number]; fade: [number, number, number, number];
  /** linha do fio, em px: do lado positivo aparece a foto b */
  cut: [number, number, number];
  items: Item[];
  /** a foto que o aço reflete */
  mirror?: number;
  /** a placa com as ruas: centro, meia largura, pose, presença e a unidade apontada (x, y, força) */
  map?: { c: V3; s: number; m: Mat; on: number; hot: V3; /** some antes dos textos: esquerda, alto, baixo, suavidade (px) */ keep: [number, number, number, number] };
}

const VS_FULL = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 1.0, 1.0); }`;

const FS_BACK = `#version 300 es
precision highp float;
uniform vec2 uView; uniform float uDpr, uT, uDay, uSteam;
uniform sampler2D uA, uB, uNoise;
uniform vec4 uBox, uFade, uPa, uPb; // foco xy, zoom, presença
uniform vec2 uSa, uSb; // tamanho das fotos
uniform vec3 uCut;
out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 pic(sampler2D s, vec2 size, vec4 k, vec2 p){
  vec2 b = uBox.zw - uBox.xy;
  float z = max(b.x / size.x, b.y / size.y) * k.z;
  vec2 vis = b / (size * z), f = clamp(k.xy, vis * 0.5, 1.0 - vis * 0.5);
  vec2 uv = f + (p - (uBox.xy + uBox.zw) * 0.5) / (size * z);
  return texture(s, uv).rgb;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y) / uDpr;
  vec3 c = vec3(0.036, 0.034, 0.032);
  vec2 g = (p - uView * vec2(0.72, 0.42)) / uView.y;
  c += vec3(0.030, 0.026, 0.022) * exp(-dot(g, g) * 2.2);
  vec4 d = vec4(p.x - uBox.x, p.y - uBox.y, uBox.z - p.x, uBox.w - p.y) / max(uFade, vec4(0.001));
  vec4 e = smoothstep(0.0, 1.0, d);
  float m = e.x * e.y * e.z * e.w;
  float side = dot(p, uCut.xy) + uCut.z, k = smoothstep(-0.7, 0.7, side);
  float on = mix(uPa.w, uPb.w, k) * m;
  if (on > 0.003) {
    vec3 f = k < 0.5 ? pic(uA, uSa, uPa, p) : pic(uB, uSb, uPb, p);
    f *= 1.0 - 0.45 * exp(-abs(side) / 46.0) * step(0.0, side); // a sombra que a lâmina deixa
    c = mix(c, f, on);
  }
  if (uSteam > 0.003) {
    vec2 q = p / uView.y;
    float n1 = texture(uNoise, q * vec2(0.46, 0.34) + vec2(uT * 0.006, uT * 0.030)).r;
    float n2 = texture(uNoise, q * vec2(0.95, 0.70) + vec2(-uT * 0.010, uT * 0.052) + n1 * 0.22).r;
    float n3 = texture(uNoise, q * vec2(2.1, 1.5) + vec2(uT * 0.016, uT * 0.085) + n2 * 0.16).r;
    float s = smoothstep(0.42, 0.98, n1 * 0.50 + n2 * 0.36 + n3 * 0.24);
    s *= smoothstep(-0.10, 0.55, (p.x - uBox.x) / (uView.x * 0.4) + 0.25) * (0.35 + 0.65 * smoothstep(0.0, 0.9, 1.15 - p.y / uView.y + 0.3));
    s *= mix(0.22, 1.0, smoothstep(uBox.y - uFade.y * 0.2, uBox.y + uFade.y, p.y + 1.0)); // não cobre o texto, no celular
    c += (vec3(0.86, 0.83, 0.79) - c) * s * uSteam * 0.82;
  }
  c *= mix(0.24, 1.0, smoothstep(10.0, 150.0, p.y)); // o menu se lê sobre qualquer foto
  c = mix(c, vec3(0.953, 0.925, 0.882), uDay);
  o = vec4(c + (h(gl_FragCoord.xy) - 0.5) * 0.012, 1.0);
}`;

const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a; layout(location = 1) in vec3 b;
uniform vec2 uView, uCenter; uniform float uFocal, uCz, uS; uniform vec3 uC; uniform mat3 uM;
out vec3 vL, vN, vW;
void main(){
  vL = a; vN = uM * b; vW = uC + uM * (a * uS);
  float w = uCz - vW.z;
  gl_Position = vec4((uFocal * vW.x + (uCenter.x - uView.x * 0.5) * w) / (uView.x * 0.5), (uFocal * vW.y + (uView.y * 0.5 - uCenter.y) * w) / (uView.y * 0.5), w * 1.0004 - 0.02, w);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vL, vN, vW;
uniform sampler2D uLogo, uPic; uniform mat3 uM; uniform vec2 uEnv;
uniform float uCz, uDay, uFill, uLit, uWarm; uniform int uMat;
out vec4 o;
float h1(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float vn(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float box(vec3 d, vec3 t, vec2 s, float soft){
  float f = dot(d, t); if (f <= 0.0) return 0.0;
  vec3 u = normalize(cross(vec3(0.0, 1.0, 0.01), t)), v = cross(t, u);
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / f) - s;
  return (1.0 - smoothstep(-soft, soft, q.x)) * (1.0 - smoothstep(-soft, soft, q.y));
}
/* o estúdio: três caixas de luz e uma sala preta. r = quanto o metal espalha */
vec3 studio(vec3 d, float r){
  float cy = cos(uEnv.x), sy = sin(uEnv.x), cx = cos(uEnv.y), sx = sin(uEnv.y);
  d.xz = mat2(cy, -sy, sy, cy) * d.xz; d.yz = mat2(cx, -sx, sx, cx) * d.yz;
  float s = mix(0.05, 0.62, r), k = mix(1.0, 0.74, r);
  vec3 c = vec3(0.012, 0.011, 0.010) + vec3(0.085, 0.080, 0.074) * pow(smoothstep(-0.7, 1.0, d.y), 2.0);
  c += box(d, normalize(vec3(-0.16, 0.86, 0.46)), vec2(1.25, 0.34), s) * vec3(1.55, 1.50, 1.42) * k;
  c += box(d, normalize(vec3(-0.94, 0.10, 0.34)), vec2(0.20, 1.30), s) * vec3(1.15, 1.13, 1.12) * k;
  c += box(d, normalize(vec3(0.86, -0.06, 0.50)), vec2(0.11, 1.10), s * 0.8) * vec3(0.92, 0.84, 0.74) * k;
  c += box(d, normalize(vec3(0.10, -0.30, 0.95)), vec2(0.55, 0.10), s) * vec3(0.20, 0.17, 0.14);
  // o aço devolve a foto, borrada
  if (uWarm > 0.0) { vec3 p = textureLod(uPic, vec2(0.5 + d.x * 0.62, 0.5 - d.y * 0.46), mix(3.2, 6.0, r)).rgb; c += p * p * uWarm * 1.15 * smoothstep(-0.5, 0.3, d.z); }
  return c;
}
vec3 film(vec3 c){ c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
void main(){
  vec3 rd = normalize(vW - vec3(0.0, 0.0, uCz)), V = -rd, n = normalize(vN), c;
  if (dot(n, V) < 0.0) n = reflect(n, V) ; 
  vec3 X = normalize(uM * vec3(1.0, 0.0, 0.0)), Y = normalize(uM * vec3(0.0, 1.0, 0.0));
  float nv = max(dot(n, V), 0.0);
  if (uMat == 0) { // aço polido, com o risco fino do afiador e a marca gravada
    float lane = smoothstep(0.40, 0.48, vL.x), g = (vn(vL.x * 620.0) + vn(vL.x * 1500.0 + 9.0) - 1.0) * 0.020 * lane + (vn(vL.y * 900.0) - 0.5) * 0.030 * (1.0 - lane);
    n = normalize(n + X * g);
    vec2 uv = vec2((vL.x - 0.60) / 0.42, (-0.040 - vL.y) / 0.12); if (vL.z < 0.0) uv.x = 1.0 - uv.x;
    float mark = uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 ? texture(uLogo, uv).r : 0.0;
    float bevel = smoothstep(-0.2035, -0.2065, vL.y) * lane; // a faixa do fio
    float r = mix(mix(0.10, 0.30, bevel), 0.62, mark);
    vec3 F = vec3(0.66, 0.665, 0.67) + 0.3 * pow(1.0 - nv, 5.0);
    c = studio(reflect(rd, n), r) * F * mix(1.0, 0.20, mark) + vec3(0.016) * mark;
    c += vec3(0.9, 0.88, 0.84) * bevel * 0.10;
  } else if (uMat == 1) { // cabo preto, envernizado
    float grain = vn(vL.x * 14.0 + vn(vL.y * 60.0) * 3.0) * 0.5 + vn(vL.y * 240.0 + vL.x * 18.0) * 0.5;
    vec3 base = mix(vec3(0.016, 0.012, 0.010), vec3(0.066, 0.040, 0.026), grain);
    float F = 0.055 + 0.80 * pow(1.0 - nv, 4.0);
    c = base * (0.5 + 2.0 * studio(n, 1.0)) + studio(reflect(rd, n), 0.06) * F;
  } else if (uMat == 2) { // pinos, aço acetinado
    c = studio(reflect(rd, n), 0.34) * vec3(0.66, 0.65, 0.63);
  } else { // letreiro e ponto: aço escovado, como o da fachada
    float side = 1.0 - smoothstep(0.5, 0.9, abs(dot(normalize(vN), normalize(uM * vec3(0.0, 0.0, 1.0)))));
    float g = (vn(vL.y * 700.0) + vn(vL.y * 1700.0 + 4.0) * 0.8 - 0.9) * 0.062 * (1.0 - side);
    n = normalize(n + Y * g);
    float wear = vn(vL.x * 5.0 + vn(vL.y * 4.0) * 2.0);
    c = studio(reflect(rd, n), mix(0.46 + 0.10 * wear, 0.60, side)) * vec3(0.74, 0.725, 0.69) * mix(1.06, 0.55, side) + vec3(0.020, 0.019, 0.017);
  }
  c = film(c * uLit);
  o = vec4(mix(c, vec3(0.953, 0.925, 0.882), uFill), 1.0);
}`;

const VS_MAP = `#version 300 es
precision highp float;
uniform vec2 uView, uCenter; uniform float uFocal, uCz, uS, uRatio; uniform vec3 uC; uniform mat3 uM;
out vec2 vQ; out vec3 vW;
void main(){
  vec2 q = vec2(gl_VertexID % 2 == 0 ? -1.0 : 1.0, gl_VertexID < 2 ? -1.0 : 1.0); vQ = q;
  vW = uC + uM * (vec3(q.x, q.y * uRatio, 0.0) * uS);
  float w = uCz - vW.z;
  gl_Position = vec4((uFocal * vW.x + (uCenter.x - uView.x * 0.5) * w) / (uView.x * 0.5), (uFocal * vW.y + (uView.y * 0.5 - uCenter.y) * w) / (uView.y * 0.5), w * 1.0004 - 0.02, w);
}`;
/* as ruas gravadas numa placa escura; a borda some no fundo */
const FS_MAP = `#version 300 es
precision highp float;
in vec2 vQ; in vec3 vW;
uniform sampler2D uTex; uniform float uOn, uRatio, uT; uniform vec3 uHot; uniform vec2 uPts[3]; uniform vec4 uKeep; uniform vec2 uPx;
out vec4 o;
void main(){
  float road = texture(uTex, vec2(vQ.x * 0.5 + 0.5, 0.5 - vQ.y * 0.5)).r;
  vec2 e = abs(vQ); float edge = (1.0 - smoothstep(0.62, 1.0, e.x)) * (1.0 - smoothstep(0.58, 1.0, e.y));
  vec2 p = vec2(vQ.x, vQ.y * uRatio); float glow = 0.0, foot = 0.0;
  for (int i = 0; i < 3; i++) { float d = distance(p, uPts[i]); glow += exp(-d * d * 42.0); foot += exp(-d * d * 900.0); }
  float near = exp(-dot(p - uHot.xy, p - uHot.xy) * 26.0) * uHot.z;
  vec3 c = vec3(1.0, 0.955, 0.895) * pow(road, 1.35) * (0.30 + 0.42 * glow + 0.60 * near) + vec3(0.050, 0.047, 0.043) * (0.5 + 1.3 * near);
  c *= 1.0 - 0.8 * min(1.0, foot);
  vec2 s = vec2(gl_FragCoord.x * uPx.x, uPx.y - gl_FragCoord.y * uPx.x);
  edge *= smoothstep(uKeep.x, uKeep.x + uKeep.w, s.x) * smoothstep(uKeep.y, uKeep.y + uKeep.w, s.y) * (1.0 - smoothstep(uKeep.z - uKeep.w, uKeep.z, s.y));
  float a = edge * uOn; o = vec4(pow(c, vec3(0.86)) * a, a);
}`;

export interface Scene { canvas: HTMLCanvasElement; ready: boolean; resize(w: number, h: number, dpr: number): void; setPhoto(i: number, src: ImageBitmap): void; setMap(src: ImageBitmap): void; draw(f: Frame): void; onLost(cb: () => void): void }

export function createScene(canvas: HTMLCanvasElement, low: boolean, force: boolean): Scene | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
  if (!gl) return null;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  if (!force && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); const loc: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
  };
  type Prog = ReturnType<typeof program>;
  type Mesh = { vao: WebGLVertexArrayObject; n: number };
  const mesh = (g: Geo): Mesh => {
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    for (const [i, d] of [g.v, g.n].entries()) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n: g.idx.length };
  };
  const tex = (unit: number, repeat: boolean) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };

  let back: Prog, metal: Prog, plate: Prog, streets: WebGLTexture | undefined, dpr = 1, dead = false;
  const M = {} as Record<Piece, Mesh>, none = gl.createVertexArray(), photos: { t: WebGLTexture; w: number; h: number }[] = [], lost: (() => void)[] = [];
  const fail = () => { if (!dead) { dead = true; lost.forEach((f) => f()); } };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); });
  const blank = tex(0, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 11, 10, 255]));

  const self: Scene = {
    canvas, ready: false,
    resize(w, h, s) { dpr = s; canvas.width = Math.max(1, Math.round(w * s)); canvas.height = Math.max(1, Math.round(h * s)); },
    setPhoto(i, src) { if (dead) return; const t = tex(0, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); photos[i] = { t, w: src.width, h: src.height }; },
    setMap(src) { if (dead) return; streets = tex(0, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); },
    draw, onLost(cb) { lost.push(cb); },
  };

  /* uma tarefa por quadro, para a página nunca travar enquanto a cena é feita */
  let noise: WebGLTexture, mark: WebGLTexture;
  const jobs: (() => boolean | void)[] = [
    () => { back = program(VS_FULL, FS_BACK); metal = program(VS, FS); plate = program(VS_MAP, FS_MAP); },
    () => { M.blade = mesh(blade(low ? 150 : 280, low ? 20 : 34)); },
    () => { M.handle = mesh(handle(low ? 70 : 120, low ? 22 : 34)); M.pins = mesh(pins()); },
    () => { M.word = mesh(word()); M.dot = mesh(dot()); },
    () => { M.grade = mesh(grade()); M.star = mesh(star()); },
    () => { // ruído macio e sem emenda, para o vapor
      const N = 256, a = new Float32Array(N * N), d = new Uint8Array(N * N * 4); let amp = 0.5;
      for (let c = 4; c <= 64; c *= 2, amp *= 0.55) { const g = Array.from({ length: c * c }, () => Math.random()); const s = (x: number) => x * x * (3 - 2 * x); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * c, v = (y / N) * c, i = Math.floor(u), j = Math.floor(v), fu = s(u - i), fv = s(v - j), i1 = (i + 1) % c, j1 = (j + 1) % c; a[y * N + x] += amp * ((g[j * c + i] * (1 - fu) + g[j * c + i1] * fu) * (1 - fv) + (g[j1 * c + i] * (1 - fu) + g[j1 * c + i1] * fu) * fv); } }
      let lo = 9, hi = -9; a.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); a.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = ((v - lo) / (hi - lo)) * 255; d[i * 4 + 3] = 255; });
      noise = tex(0, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    },
    () => { // a marca gravada na lâmina
      const W = 1024, H = 293, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; const k = (W - 20) / logo.w;
      const ring = (r: number[][]) => r.forEach(([x, y], i) => (i ? g.lineTo(10 + x * k, H - 4 - y * k) : g.moveTo(10 + x * k, H - 4 - y * k)));
      g.beginPath(); (logo.word as number[][][][]).forEach((p) => p.forEach((r) => { ring(r); g.closePath(); })); const [a, b, e, f] = logo.dot; ring([[a, b], [e, b], [e, f], [a, f]]); g.fill('evenodd');
      mark = tex(0, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    },
    () => {
      const all = [back, metal, plate]; if (par && !all.every((x) => gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR))) return true;
      const bad = all.find((x) => !gl.getProgramParameter(x.p, gl.LINK_STATUS)); if (!bad) return;
      for (const s of gl.getAttachedShaders(bad.p) || []) { const log = gl.getShaderInfoLog(s); if (log) console.warn('cena:', log); } fail();
    },
  ];
  let job = 0;
  const work = () => { if (dead || gl.isContextLost()) return; if (!jobs[job]()) job++; if (job < jobs.length) requestAnimationFrame(work); else self.ready = !dead; };
  requestAnimationFrame(work);

  function draw(f: Frame) {
    if (!self.ready || dead) return;
    const g = gl!; g.viewport(0, 0, canvas.width, canvas.height); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.clear(g.DEPTH_BUFFER_BIT);
    g.useProgram(back.p); g.bindVertexArray(none);
    g.uniform2f(back.u('uView'), f.w, f.h); g.uniform1f(back.u('uDpr'), dpr); g.uniform1f(back.u('uT'), f.t % 2000); g.uniform1f(back.u('uDay'), f.day); g.uniform1f(back.u('uSteam'), f.steam);
    g.uniform4fv(back.u('uBox'), f.box); g.uniform4fv(back.u('uFade'), f.fade); g.uniform3fv(back.u('uCut'), f.cut);
    for (const [unit, p, k] of [[0, f.a, 'a'], [1, f.b, 'b']] as const) {
      const t = p ? photos[p.tex] : undefined; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t ? t.t : blank); g.uniform1i(back.u(k === 'a' ? 'uA' : 'uB'), unit);
      g.uniform2f(back.u(k === 'a' ? 'uSa' : 'uSb'), t ? t.w : 1, t ? t.h : 1); g.uniform4f(back.u(k === 'a' ? 'uPa' : 'uPb'), p ? p.focus[0] : 0.5, p ? p.focus[1] : 0.5, p ? p.zoom : 1, p && t ? p.on : 0);
    }
    g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, noise); g.uniform1i(back.u('uNoise'), 2);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (f.map && streets && f.map.on > 0.003) {
      const q = f.map; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(plate.p);
      g.uniform2f(plate.u('uView'), f.w, f.h); g.uniform2f(plate.u('uCenter'), f.cx, f.cy); g.uniform1f(plate.u('uFocal'), f.focal); g.uniform1f(plate.u('uCz'), f.cz);
      g.uniform3fv(plate.u('uC'), q.c); g.uniform1f(plate.u('uS'), q.s); g.uniformMatrix3fv(plate.u('uM'), false, q.m); g.uniform1f(plate.u('uRatio'), mapa.h / mapa.w); g.uniform1f(plate.u('uOn'), q.on); g.uniform3fv(plate.u('uHot'), q.hot); g.uniform4fv(plate.u('uKeep'), q.keep); g.uniform2f(plate.u('uPx'), 1 / dpr, f.h);
      g.uniform2fv(plate.u('uPts'), mapa.unidades.flatMap(([x, y]) => [x / (mapa.w / 2), y / (mapa.w / 2)]));
      g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, streets); g.uniform1i(plate.u('uTex'), 5); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.disable(g.BLEND);
    }
    if (!f.items.length) return;
    g.enable(g.DEPTH_TEST); g.useProgram(metal.p);
    g.uniform2f(metal.u('uView'), f.w, f.h); g.uniform2f(metal.u('uCenter'), f.cx, f.cy); g.uniform1f(metal.u('uFocal'), f.focal); g.uniform1f(metal.u('uCz'), f.cz); g.uniform2f(metal.u('uEnv'), f.env[0], f.env[1]); g.uniform1f(metal.u('uWarm'), f.warm);
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, mark); g.uniform1i(metal.u('uLogo'), 3);
    const mir = f.mirror === undefined ? undefined : photos[f.mirror]; g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, mir ? mir.t : blank); g.uniform1i(metal.u('uPic'), 4);
    for (const q of f.items) {
      const m = M[q.mesh]; g.bindVertexArray(m.vao);
      g.uniform3fv(metal.u('uC'), q.c); g.uniform1f(metal.u('uS'), q.s); g.uniformMatrix3fv(metal.u('uM'), false, q.m);
      g.uniform1i(metal.u('uMat'), q.mesh === 'blade' ? 0 : q.mesh === 'handle' ? 1 : q.mesh === 'pins' ? 2 : 3); g.uniform1f(metal.u('uFill'), q.fill || 0); g.uniform1f(metal.u('uLit'), q.lit ?? 1);
      g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_INT, 0);
    }
  }
  return self;
}
