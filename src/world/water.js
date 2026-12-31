import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { wetGround, hideInMirror } from './ground.js';

// 물놀이하는 얕은 바다. 바다 밑은 모래밭이 천천히 깊어지고, 물낯은 잔물결과 밀려오는 파도 한 줄로 움직인다.
// height()가 물 높이의 단 하나뿐인 기준이라 휠체어, 보드, 물거품이 같은 물 위에 뜬다.
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const Z0 = -57, Z1 = -104, WIDE = 84;
/** 발밑 모래의 높이: 물가에서 0, 안쪽은 어른 허리 깊이 */
export const bed = (z) => -CONFIG.sea.depth * smooth(-55, -66, z);

function ringMap() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { const a = Math.random() * 6.3, r = 74 + (Math.random() - 0.5) * (Math.random() * 60 + 8); g.strokeStyle = '#fff'; g.globalAlpha = 0.5 * (1 - Math.abs(r - 74) / 40); g.lineWidth = 1.4; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + Math.random() * 7, 0, 7); if (i % 3) { g.fillStyle = '#fff'; g.globalAlpha *= 0.42; g.fill(); } else { g.lineWidth = 0.8; g.stroke(); } } return new THREE.CanvasTexture(c); }

/** 부서지는 파도 머리의 거품: 앞은 두껍고 뒤로 갈수록 성기다 */
function froth() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff';
  for (let i = 0; i < 5200; i++) { const u = Math.random() ** 1.7, x = Math.random() * 1024, k = 0.5 + 0.5 * Math.sin(x * 0.037) * Math.sin(x * 0.0123 + 2); if (u > 0.25 + k * 0.7) continue; const y = 226 - u * 210, r = 1.5 + (1 - u) * 7 * Math.random() + Math.random() * 2; g.globalAlpha = (1 - u) ** 1.2 * 0.5; for (const o of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + o, y, r * 1.3, r, 0, 0, 7); u > 0.35 && i % 2 ? (g.lineWidth = 1.4, g.strokeStyle = '#fff', g.stroke()) : g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(5, 1); t.anisotropy = 8; return t;
}
export function shallows() {
  const g = new THREE.Group(), nx = 84, nz = 94, geo = new THREE.PlaneGeometry(WIDE, Z0 - Z1, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, (Z0 + Z1) / 2), P = geo.attributes.position, wave = { z: -90, a: 0 };
  const col = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); col.set([1, 1, 1, smooth(0, -5, z - Z0) * smooth(Z1, Z1 + 10, z) * smooth(WIDE / 2, WIDE / 2 - 12, Math.abs(x))], i * 4); } geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2f6d7c, roughness: 0.16, metalness: 0.2, transparent: true, vertexColors: true, depthWrite: false })); sea.renderOrder = 1; hideInMirror(sea); wetGround(sea, 0, 0.8); g.add(sea);
  /** 물낯 높이. 파도는 바닷가 쪽(+z)이 가파르다 */
  const height = (x, z, t) => {
    const e = smooth(0, -5, z - Z0), c = Math.sin(x * 0.55 + t * 1.1) * 0.028 + Math.sin(z * 1.05 - t * 1.6 + x * 0.25) * 0.036 + Math.sin(z * 0.4 + x * 0.36 + t * 0.9) * 0.036 + Math.sin(x * 1.7 - z * 1.3 + t * 2.1) * 0.012;
    const d = z - wave.z - Math.sin(x * 0.18) * 0.7, w = wave.a * Math.exp(-((d / (d > 0 ? 1.7 : 3.4)) ** 2)) * smooth(26, 12, Math.abs(x)); return 0.03 + (c + 0.075 + w) * e;
  };
  // 파도 꼭대기의 흰 물거품
  const crest = new THREE.PlaneGeometry(46, 2.6, 92, 5).rotateX(-Math.PI / 2), base = crest.attributes.position.array.slice(), foam = new THREE.Mesh(crest, new THREE.MeshStandardMaterial({ color: 0xfff6ea, alphaMap: froth(), transparent: true, depthWrite: false, roughness: 0.9 })); foam.renderOrder = 2; foam.frustumCulled = false; g.add(foam);
  const map = ringMap(), rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1e0, alphaMap: map, transparent: true, depthWrite: false })); m.renderOrder = 2; m.visible = false; g.add(m); return m; });
  // 물보라
  const N = 90, pos = new Float32Array(N * 3).fill(-50), vel = Array.from({ length: N }, () => [0, 0, 0, 0]), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const q = dot.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); }
  const spray = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4e6, size: 0.11, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false })); spray.frustumCulled = false; spray.renderOrder = 3; g.add(spray); let next = 0;
  return {
    root: g, wave, height, bed,
    /** 물에 잠긴 것 둘레의 고리. i 0 = 휠체어나 보드, 1 = 매니저 */
    ring(i, on, x = 0, z = 0, w = 1.6, d = 2, t = 0) { const m = rings[i]; m.visible = on; if (!on) return; const k = 1 + Math.sin(t * 1.7 + i) * 0.05; m.position.set(x, height(x, z, t) + 0.02, z); m.scale.set(w * 1.7 * k, 1, d * 1.7 * k); m.material.opacity = 0.5; },
    splash(x, y, z, n = 3, up = 1.4, spread = 1.2) { for (let i = 0; i < n; i++) { const k = next++ % N; pos.set([x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4], k * 3); vel[k] = [(Math.random() - 0.5) * spread, up * (0.5 + Math.random()), (Math.random() - 0.5) * spread, 1]; } },
    update(dt, t) {
      for (let i = 0; i < P.count; i++) P.array[i * 3 + 1] = height(P.array[i * 3], P.array[i * 3 + 2], t); P.needsUpdate = true; geo.computeVertexNormals();
      foam.visible = wave.a > 0.05; if (foam.visible) { const a = crest.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = wave.z + 0.15 + base[i * 3 + 2] + Math.sin(x * 0.18) * 0.7 + Math.sin(x * 1.3) * 0.12; a.setXYZ(i, x, height(x, z, t) + 0.025, z); } a.needsUpdate = true; crest.computeVertexNormals(); foam.material.opacity = Math.min(0.95, wave.a * 2.2); }
      for (let i = 0; i < N; i++) { const v = vel[i]; if (!v[3]) continue; v[1] -= 4.6 * dt; for (let q = 0; q < 3; q++) pos[i * 3 + q] += v[q] * dt; if (pos[i * 3 + 1] < 0) { v[3] = 0; pos[i * 3 + 1] = -50; } } sg.attributes.position.needsUpdate = true;
    },
  };
}
/** 물 위에 뜬 윤슬 방울 */
export function glint() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 60); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(255,236,170,.95)'); r.addColorStop(0.4, 'rgba(255,190,80,.35)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (const a of [0, 1]) { g.beginPath(); g.ellipse(64, 64, a ? 3 : 60, a ? 60 : 3, 0, 0, 7); g.fill(); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(0.62); s.renderOrder = 3; return s;
}
