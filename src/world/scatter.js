import * as THREE from 'three';
import { paint, rand } from './materials.js';
import { merge } from './jeju.js';
import { hideInMirror } from './ground.js';

// 땅을 채우는 작은 것들(프로시저럴 인스턴싱): 풀 포기, 토끼풀 꽃, 자갈, 조개껍데기를 수천 개씩 한 번에 그린다.
// 바닥판(slab)이 어디에 무엇으로 깔렸는지 보고 풀밭에는 풀을, 길 가장자리에는 자갈을, 모래에는 조개를 흩는다.
export const WIND = { value: 0 };
const C = (c) => new THREE.Color(c), O = new THREE.Object3D(), tone = new THREE.Color();
/** 풀 한 포기: 끝으로 갈수록 가늘고 휜 잎 여섯 장. 뿌리는 어둡고 끝은 밝다 */
function tuft(blades = 6, tall = 0.2) {
  const pos = [], col = [], nor = [], lo = C(0x4d6330), hi = C(0xb7c472);
  for (let b = 0; b < blades; b++) {
    const a = b / blades * 6.283 + rand(), lean = 0.35 + rand() * 0.75, h = tall * (0.6 + rand() * 0.55), w = 0.0075 + rand() * 0.004, ox = Math.cos(a) * 0.03, oz = Math.sin(a) * 0.03, px = -Math.sin(a), pz = Math.cos(a);
    const at = (u, s) => { const k = u * u * lean * h; return [ox + Math.cos(a) * k + px * s * w * (1 - u * 0.85), h * u * (1 - u * lean * 0.22), oz + Math.sin(a) * k + pz * s * w * (1 - u * 0.85)]; };
    for (const [u, v] of [[0, 0.5], [0.5, 1]]) { const A = at(u, -1), B = at(u, 1), D = at(v, -1), E = at(v, 1); for (const [p, q] of v === 1 ? [[A, u], [B, u], [at(1, 0), 1]] : [[A, u], [B, u], [D, v], [D, v], [B, u], [E, v]]) { pos.push(...p); nor.push(Math.cos(a) * 0.25, 0.95, Math.sin(a) * 0.25); tone.copy(lo).lerp(hi, q); col.push(tone.r, tone.g, tone.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function swaying() {
  const m = paint(0xffffff, 0.85, { vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.wind = WIND; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 r = instanceMatrix[3].xyz; float k = position.y * position.y * 9.; transformed.x += (sin(wind * 1.7 + r.x * .35 + r.z * .22) + .4 * sin(wind * 4.1 + r.z * 1.3)) * .055 * k; transformed.z += cos(wind * 1.3 + r.x * .5) * .03 * k; }').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); ').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(objectNormal, 0.)).xyz);'); s.fragmentShader = s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  m.customProgramCacheKey = () => 'sway'; return m;
}
const flower = () => { const parts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; parts.push([Math.cos(a) * 0.014, 0.1 + (i % 2) * 0.004, Math.sin(a) * 0.014]); } const g = merge(parts.map(([x, y, z]) => { const s = new THREE.IcosahedronGeometry(0.012, 0).translate(x, y, z), n = s.attributes.position.count; s.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return s; })); return g; };
/** 조개껍데기: 부챗살 골이 있는 반쪽 */
function shell() { const g = new THREE.SphereGeometry(1, 10, 3, 0, 6.283, 0, 1.45), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z + 0.8), k = 1 + 0.05 * Math.sin(a * 16); p.setXYZ(i, x * k, y * 0.34 * k, z * 0.86 * (z < 0 ? 0.8 : 1)); } g.computeVertexNormals(); return g; }
function stone() { const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 4 + y * 3) * Math.cos(z * 3.4); p.setXYZ(i, x * k, y * k * 0.55, z * k * 0.8); } g.computeVertexNormals(); return g; }

function field(geo, mat, list, make, shadow) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; list.forEach((q, i) => { make(q); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, tone); }); m.receiveShadow = true; m.castShadow = !!shadow; m.userData.scatter = true; m.userData.full = list.length; return m;
}
/** 장면의 바닥판을 읽어 작은 것들을 흩는다. k는 개수 배율(느린 기기 0.4) */
export function dress(w, k = 1) {
  const slabs = [], blocks = [], b = new THREE.Box3(); w.root.updateMatrixWorld(true);
  w.root.traverse((o) => { const g = o.userData.ground; if (g) { const p = o.position; slabs.push({ ...g, x0: p.x - g.w / 2, x1: p.x + g.w / 2, z0: p.z - g.d / 2, z1: p.z + g.d / 2, y: p.y + 0.15 }); } else if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) { b.setFromObject(o); if (b.min.y < 0.25 && b.max.x - b.min.x < 50 && b.max.z - b.min.z < 50 && b.max.y > 0.25) blocks.push(b.clone()); } });
  const hard = slabs.filter((s) => s.name !== 'grass' && s.name !== 'sand'), inside = (s, x, z, e = 0) => x > s.x0 - e && x < s.x1 + e && z > s.z0 - e && z < s.z1 + e, free = (x, z, e) => !hard.some((s) => inside(s, x, z, e)) && !blocks.some((q) => x > q.min.x && x < q.max.x && z > q.min.z && z < q.max.z), root = new THREE.Group(); root.name = 'scatter'; const [zA, zB] = w.scatter || [6, -78];
  const spread = (s, n, wide, e) => { const out = []; for (let i = 0; i < n * 3 && out.length < n; i++) { const z = zA + rand() * (zB - zA), x = (rand() < 0.5 ? -1 : 1) * rand() ** 1.5 * wide; if (inside(s, x, z) && free(x, z, e)) out.push([x, z, s.y]); } return out; };
  for (const s of slabs.filter((q) => q.name === 'grass')) {
    const half = Math.abs(s.x0 + s.x1) > 60 ? 0.55 : 1, L = spread(s, 11000 * k * half, 24, 0.03), cut = [[], [], [], []]; for (const q of L) cut[Math.min(3, Math.floor((zA - q[1]) / (zA - zB) * 4))].push(q); const geo = tuft(), mat = swaying(); // 길이로 넷으로 나눠 보이는 곳만 그린다
    for (const c of cut) if (c.length) root.add(hideInMirror(field(geo, mat, c, ([x, z, y]) => { const clump = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.7), h = 0.55 + clump * 0.75 + rand() * 0.35; O.position.set(x, y, z); O.rotation.set(0, rand() * 6.3, 0); O.scale.set(1.3, h, 1.3); const v = 0.62 + rand() * 0.4; tone.setRGB(v * (1 + clump * 0.12), v, v * 0.82); })));
    root.add(field(flower(), paint(0xffffff, 0.8, { vertexColors: true }), spread(s, 500 * k * half, 14, 0.2), ([x, z, y]) => { O.position.set(x, y, z); O.rotation.set(0, rand() * 6, 0); O.scale.setScalar(0.9 + rand() * 0.9); tone.set([0xffffff, 0xffe27a, 0xf3c7dc][(rand() * 3) | 0]); }));
  }
  // 포장길 가장자리에 굴러 나온 현무암 부스러기
  const edge = []; if (!w.clean) for (const s of hard) if (s.name !== 'wood' && s.name !== 'mat' && s.name !== 'deck' && s.d > 12) for (const side of [s.x0, s.x1]) if (Math.abs(side) < 22) for (let i = 0; i < 260 * k; i++) { const z = Math.max(zB, s.z0) + rand() * (Math.min(zA, s.z1) - Math.max(zB, s.z0)), x = side + (rand() + rand() - 1) * 0.35, on = hard.filter((q) => inside(q, x, z)); if (blocks.some((q) => x > q.min.x - 0.05 && x < q.max.x + 0.05 && z > q.min.z && z < q.max.z)) continue; edge.push([x, z, on.length ? Math.max(...on.map((q) => q.y)) : 0]); }
  if (edge.length) root.add(field(stone(), paint(0xffffff, 0.95), edge, ([x, z, y]) => { const r = 0.012 + rand() ** 3 * 0.05; O.position.set(x, y + r * 0.2, z); O.rotation.set(rand(), rand() * 6, rand()); O.scale.setScalar(r); tone.setHSL(0.09, 0.05, 0.16 + rand() * 0.22); }));
  for (const s of slabs.filter((q) => q.name === 'sand')) {
    const [a, c] = w.shells || [-20, -57], at = (n, wide, near) => { const out = []; for (let i = 0; i < n; i++) { const z = near ? c + 6 * (rand() + rand() - 1) : a + rand() * (c - a), x = (rand() + rand() - 1) * wide; if (free(x, z, 0.08)) out.push([x, z, s.y]); } return out; };
    root.add(field(shell(), paint(0xffffff, 0.42, { side: THREE.DoubleSide }), [...at(1300 * k, 24), ...at(1100 * k, 20, true)], ([x, z, y]) => { const r = 0.008 + rand() ** 2 * 0.026; O.position.set(x, y + 0.001, z); O.rotation.set((rand() - 0.5) * 0.7 + (rand() < 0.3 ? Math.PI : 0), rand() * 6, (rand() - 0.5) * 0.7); O.scale.setScalar(r); tone.set([0xfff4e4, 0xf1d3bd, 0xe9b9a4, 0xd9c7b2, 0xffffff, 0x9a8575][(rand() * 6) | 0]); }));
    root.add(field(stone(), paint(0xffffff, 0.8), [...at(500 * k, 26), ...at(700 * k, 22, true)], ([x, z, y]) => { const r = 0.006 + rand() ** 3 * 0.04; O.position.set(x, y + r * 0.15, z); O.rotation.set(rand(), rand() * 6, 0); O.scale.setScalar(r); tone.setHSL(0.09, 0.12, 0.13 + rand() * 0.4); }));
  }
  w.root.add(root); return root;
}
/** 느린 기기에서는 개수를 줄인다 */
export const thinOut = (root, k) => root.traverse((o) => { if (o.userData.scatter) o.count = Math.round(o.userData.full * k); });
