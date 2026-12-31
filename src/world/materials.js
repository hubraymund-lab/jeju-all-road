import * as THREE from 'three';
import { CONFIG } from '../config.js';

// 캔버스로 그리는 무늬. 점자블록과 매트는 이것을 쓰고, 나머지는 재질 사진을 못 받았을 때만 쓴다.
const cache = new Map();
let seed = 7;
export const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const reseed = (n) => { seed = n; };

function canvas(size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  return c;
}
function speckle(g, s, n, colors, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rand() * colors.length) | 0];
    g.globalAlpha = 0.15 + rand() * 0.4;
    const r = rMin + rand() * (rMax - rMin);
    g.beginPath(); g.arc(rand() * s, rand() * s, r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
const painters = {
  asphalt(g, s) { g.fillStyle = '#54585b'; g.fillRect(0, 0, s, s); speckle(g, s, 5200, ['#3b3f42', '#74797c', '#8b8f90', '#2f3335'], 0.5, 2); },
  paving(g, s) {
    g.fillStyle = '#8d8a84'; g.fillRect(0, 0, s, s);
    const n = 8, w = s / n;
    for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) {
      const v = 158 + rand() * 30; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
      g.fillRect(x * w + (y % 2 ? w / 2 : 0) + 2, y * w + 2, w - 4, w - 4);
    }
    speckle(g, s, 1800, ['#77736c', '#c9c5bb'], 0.5, 1.6);
  },
  sand(g, s) { g.fillStyle = '#dcc7a0'; g.fillRect(0, 0, s, s); speckle(g, s, 6500, ['#c4aa7e', '#efdfbf', '#b3976b', '#fff3d8'], 0.5, 1.8); },
  grass(g, s) { g.fillStyle = '#6f8448'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, ['#566b35', '#8aa05a', '#a3ad68', '#495c2e'], 0.8, 3); },
  gravel(g, s) { g.fillStyle = '#857b6c'; g.fillRect(0, 0, s, s); speckle(g, s, 1500, ['#6a6156', '#a89d8a', '#c2b7a2', '#544d45'], 2, 6); },
  wood(g, s) {
    for (let i = 0; i < 8; i++) {
      const v = rand() * 22; g.fillStyle = `rgb(${156 + v},${112 + v},${70 + v})`; g.fillRect(0, i * s / 8, s, s / 8 - 2);
      g.strokeStyle = 'rgba(80,50,25,.25)';
      for (let k = 0; k < 6; k++) { const y = i * s / 8 + rand() * s / 8; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
    }
  },
  basalt(g, s) { g.fillStyle = '#4a4a49'; g.fillRect(0, 0, s, s); speckle(g, s, 1700, ['#2b2b2b', '#6a6966', '#1d1d1d', '#7a7770'], 1, 4.5); },
  tactile(g, s) {
    g.fillStyle = '#d9a520'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#f2c84a'; g.fillRect(s * (0.1 + i * 0.22), s * 0.06, s * 0.13, s * 0.88); }
    g.strokeStyle = '#9a7410'; g.lineWidth = 5; g.strokeRect(0, 0, s, s);
  },
  // 접근 매트: 굵은 실을 엮은 결, 두 줄 이음매, 결 사이에 낀 모래
  mat(g, s) {
    const n = 64, w = s / n; g.fillStyle = '#1c5f6b'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const up = (x + y) % 2, v = rand() * 0.16 + (up ? 0.98 : 0.8), q = g.createLinearGradient(x * w, y * w, up ? x * w : (x + 1) * w, up ? (y + 1) * w : y * w); q.addColorStop(0, `rgb(${22 * v},${84 * v},${95 * v})`); q.addColorStop(0.5, `rgb(${66 * v},${152 * v},${163 * v})`); q.addColorStop(1, `rgb(${22 * v},${84 * v},${95 * v})`); g.fillStyle = q; g.fillRect(x * w + (up ? 1 : 0), y * w + (up ? 0 : 1), w - (up ? 2 : 0), w - (up ? 0 : 2)); }
    speckle(g, s, 1500, ['#d9c6a0', '#c4ae86', '#efe0c0'], 0.4, 1.5); g.fillStyle = 'rgba(12,48,56,.8)'; for (const y of [0, 14]) g.fillRect(0, y, s, 4); g.fillStyle = 'rgba(220,235,230,.55)'; for (let x = 0; x < s; x += 14) g.fillRect(x, 8, 8, 2);
  },
  /** 매트의 높낮이: 위로 올라온 실이 밝다 */
  matBump(g, s) { const n = 64, w = s / n; g.fillStyle = '#222'; g.fillRect(0, 0, s, s); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const up = (x + y) % 2, q = g.createLinearGradient(x * w, y * w, up ? x * w : (x + 1) * w, up ? (y + 1) * w : y * w); q.addColorStop(0, '#333'); q.addColorStop(0.5, up ? '#fff' : '#bbb'); q.addColorStop(1, '#333'); g.fillStyle = q; g.fillRect(x * w + 1, y * w + 1, w - 2, w - 2); } },
};
export function texture(name, rx = 1, ry = 1) {
  const key = `${name}:${rx}:${ry}`;
  if (cache.has(key)) return cache.get(key);
  const t = new THREE.CanvasTexture(canvas(512, painters[name]));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.shared = true; cache.set(key, t);
  return t;
}
// 실제 재질 사진(ambientCG, CC0). 받지 못하면 위의 그린 무늬로 대신한다.
// tint 색 보정, bump 요철 세기, tile 원래 무늬 간격에 곱하는 값
const REAL = {
  asphalt: { tint: [0.58, 0.58, 0.59], bump: 1.0, tile: 0.55 }, paving: { tint: [1.0, 0.98, 0.95], bump: 1.1, tile: 1.1 }, sand: { tint: [1.12, 1.06, 0.95], bump: 0.7, tile: 0.7 },
  grass: { tint: [0.95, 0.86, 0.68], bump: 0.8, tile: 0.5 }, gravel: { tint: [0.95, 0.9, 0.82], bump: 1.3, tile: 0.9 }, wood: { tint: [0.95, 0.92, 0.9], bump: 0.8, tile: 1 }, deck: { tint: [0.9, 0.82, 0.76], bump: 1.0, tile: 1 }, basalt: { tint: [0.85, 0.84, 0.84], bump: 1.2, tile: 1 },
};
const photos = {};
export async function loadSurfaces() {
  const L = new THREE.TextureLoader(), get = (n, k) => L.loadAsync(`assets/ground/${n}-${k}.webp`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; return t; });
  await Promise.all(Object.keys(REAL).map(async (n) => { try { const [color, bump] = await Promise.all([get(n, 'color'), get(n, 'bump')]); photos[n] = { color, bump }; } catch { /* 그린 무늬로 대신한다 */ } }));
}
// bump 그림 한 장에 요철 방향(빨강·초록)과 거칠기(파랑)가 함께 들어 있다
function unpack(s) {
  s.fragmentShader = s.fragmentShader
    .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN = vec3(mapN.xy, sqrt(saturate(1. - dot(mapN.xy, mapN.xy)))); mapN.xy *= normalScale;'))
    .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g', 'texelRoughness.b'));
}
function photo(name, kind, rx, ry) {
  const key = `${name}:${kind}:${rx}:${ry}`; if (cache.has(key)) return cache.get(key);
  const t = photos[name][kind].clone(); t.repeat.set(rx, ry); t.userData = { shared: true }; cache.set(key, t); return t;
}
export function surface(name, rx = 1, ry = 1, extra = {}) {
  const real = REAL[name]; if (name === 'mat') return new THREE.MeshStandardMaterial({ map: texture('mat', rx, ry), bumpMap: texture('matBump', rx, ry), bumpScale: 1.6, roughness: 0.86, ...extra }); if (!photos[name]) return new THREE.MeshStandardMaterial({ map: texture(name === 'deck' ? 'wood' : name, rx, ry), roughness: 0.92, ...extra });
  const x = rx / real.tile, y = ry / real.tile, bump = photo(name, 'bump', x, y), m = new THREE.MeshStandardMaterial({ map: photo(name, 'color', x, y), normalMap: bump, roughnessMap: bump, roughness: 1, normalScale: new THREE.Vector2(real.bump, real.bump), ...extra });
  m.color.r *= real.tint[0]; m.color.g *= real.tint[1]; m.color.b *= real.tint[2]; m.onBeforeCompile = unpack; m.customProgramCacheKey = () => 'bump'; return m;
}
export const paint = (color, roughness = 0.7, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

// 물건이 땅에 닿는 곳에 까는 부드러운 그늘. 해가 구름에 가리거나 실내여도 떠 보이지 않게 한다.
let contactMat;
function contactMaterial() {
  if (contactMat) return contactMat;
  const t = new THREE.CanvasTexture(canvas(64, (g, s) => {
    const d = g.createImageData(s, s), f = (v) => { const e = Math.min(1, (1 - Math.abs(v)) / 0.62); return e * e * (3 - 2 * e); };
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) d.data[(y * s + x) * 4 + 3] = 255 * f(((x + 0.5) / s) * 2 - 1) * f(((y + 0.5) / s) * 2 - 1);
    g.putImageData(d, 0, 0);
  }));
  t.userData.shared = true;
  contactMat = new THREE.MeshBasicMaterial({ color: 0x05070a, map: t, transparent: true, opacity: CONFIG.light.contact, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return contactMat;
}
export function contact(w, d, x = 0, z = 0, y = 0.014) {
  // 가장자리만 풀리고 가운데는 고르게: 3x3칸으로 나눠 안쪽 네 점을 그림 한가운데에 맞춘다
  const geo = new THREE.PlaneGeometry(w, d, 3, 3), p = geo.attributes.position, uv = geo.attributes.uv, e = Math.min(w, d) * 0.5;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const i = r * 4 + c, px = [-w / 2, -w / 2 + e, w / 2 - e, w / 2][c], py = [d / 2, d / 2 - e, -d / 2 + e, -d / 2][r]; p.setXY(i, px, py); uv.setXY(i, [0, 0.5, 0.5, 1][c], [1, 0.5, 0.5, 0][r]); }
  const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), contactMaterial());
  m.position.set(x, y, z); m.renderOrder = 1; return m;
}

export function textPanel(lines, { w = 2, h = 1, bg = '#1f5f69', fg = '#fff', size = 92, align = 'center' } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round(1024 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.textAlign = align; g.textBaseline = 'middle';
  const list = [].concat(lines); size = Math.min(size, c.height * 0.94 / (1.1 + (list.length - 1) * 1.32)); const step = size * 1.32; // 판보다 크면 줄인다
  list.forEach((t, i) => {
    g.font = `${i ? 500 : 700} ${i ? size * 0.68 : size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
    g.fillText(t, align === 'center' ? c.width / 2 : 60, c.height / 2 + (i - (list.length - 1) / 2) * step, c.width - 80);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
}
