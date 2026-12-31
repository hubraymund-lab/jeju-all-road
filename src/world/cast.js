import * as THREE from 'three';
import { once } from './jeju.js';

// 빚어 둔 사람 자료(assets/people)를 불러와, 관절 열한 개에 맞춰 부드럽게 굽는 한 덩어리로 만든다.
// 자료는 tools/make-people.py가 만든다. 색은 비율로만 들어 있어 살갗·머리·옷 색을 사람마다 따로 입힌다.
let META = null, BIN = null; const cache = new Map(), V = THREE.Vector3;
const SKIN = 0, TOP = 1, BOTTOM = 2, SHOE = 3, SOLE = 4, ABS = 5, HAIR = 6;
export async function loadPeople() {
  const url = (f) => new URL(`../../assets/people/${f}`, import.meta.url), ok = (r) => { if (!r.ok) throw new Error('사람 자료를 열지 못했습니다: ' + r.url); return r; };
  [META, BIN] = await Promise.all([fetch(url('people.json')).then((r) => ok(r).json()), fetch(url('people.bin')).then((r) => ok(r).arrayBuffer())]);
}
function part(name) {
  const p = META.parts[name], n = p.v; let o = p.at; const take = (T, k) => { const a = new T(BIN, o, k); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  return { n, t: p.t, pos: take(Int16Array, n * 3), idx: take(Uint16Array, p.t * 3), nor: take(Int8Array, n * 3), col: take(Uint8Array, n * 3), reg: take(Uint8Array, n), gls: take(Uint8Array, n), bi: take(Uint8Array, n * 4), bw: take(Uint8Array, n * 4) };
}
const BIND = (body) => META.binds.stand[body] || META.binds.sit[body];
/** 얼굴 + 머리카락 + 몸을 하나로 잇는다. 자리·방향·무게는 같은 차림끼리 나눠 쓴다 */
function shape(face, hair, body, hat) {
  const key = [face, hair, body, hat].join('|'); if (cache.has(key)) return cache.get(key);
  const list = [part(face), part(hair), part(body)], n = list.reduce((s, p) => s + p.n, 0), t = list.reduce((s, p) => s + p.t, 0), J = BIND(body).joints[2];
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), idx = new Uint16Array(t * 3), bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4), col = new Uint8Array(n * 3), reg = new Uint8Array(n), gls = new Uint8Array(n); let a = 0, f = 0;
  list.forEach((p, q) => {
    for (let i = 0; i < p.n; i++) {
      let x = p.pos[i * 3] / 16384, y = p.pos[i * 3 + 1] / 16384, z = p.pos[i * 3 + 2] / 16384;
      if (q === 1 && hat && y > 0.09) { const k = Math.min(1, (y - 0.09) / 0.03), r = Math.hypot(x / 0.0745, (y - 0.094) / 0.086, (z + 0.012) / 0.094), m = r > 1 ? 1 + (1 / r - 1) * k : 1; x *= m; y = 0.094 + (y - 0.094) * m; z = -0.012 + (z + 0.012) * m; } // 모자 속의 머리카락은 눌린다
      if (q < 2) { x += J[0]; y += J[1]; z += J[2]; } pos.set([x, y, z], (a + i) * 3); nor.set([p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2], 0], (a + i) * 4);
    }
    for (let i = 0; i < p.t * 3; i++) idx[f + i] = p.idx[i] + a; bi.set(p.bi, a * 4); bw.set(p.bw, a * 4); col.set(p.col, a * 3); reg.set(p.reg, a); gls.set(p.gls, a); a += p.n; f += p.t * 3;
  });
  const A = (arr, k, norm) => new THREE.BufferAttribute(arr, k, norm), out = { n, position: A(pos, 3), normal: A(nor, 4, true), skinIndex: A(bi, 4), skinWeight: A(bw, 4, true), index: A(idx, 1), col, reg, gls }; cache.set(key, out); return out;
}
/** 살갗은 매끈하게, 천은 보송하게. 옷 무늬(앞이 열린 겉옷, 줄무늬, 어깨색)는 쉬는 자세의 자리로 그린다 */
const castMat = () => once('castMat', () => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wear; attribute vec4 inner; varying vec4 vWear; varying vec3 vInner, vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = wear; vInner = inner.rgb * inner.rgb; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vWear; varying vec3 vInner, vRest;').replace('#include <color_fragment>', `#include <color_fragment>
      { float kind = floor(vWear.y * 255.0 + 0.5), y = vRest.y, w, dx = clamp(fwidth(vRest.x), 1e-5, 0.012), dy = clamp(fwidth(vRest.y), 1e-6, 0.012);
        if (kind > 0.5 && kind < 1.5 && vRest.z > 0.0) { w = 0.026 + 0.055 * smoothstep(1.12, 1.44, y) + 0.018 * smoothstep(0.98, 0.84, y); float e = abs(vRest.x) - w, aa = dx; diffuseColor.rgb = mix(vInner, diffuseColor.rgb, smoothstep(-aa, aa, e)); diffuseColor.rgb *= 1.0 - 0.45 * exp(-pow(e / 0.0045, 2.0)); diffuseColor.rgb *= 1.0 - 0.18 * exp(-pow((e - 0.017) / 0.0016, 2.0)); }
        else if (kind > 1.5 && kind < 2.5) { float q = fract(y * 17.0), aa = dy * 17.0; diffuseColor.rgb = mix(diffuseColor.rgb, vInner * 0.95, smoothstep(0.0, aa, q) * (1.0 - smoothstep(0.42, 0.42 + aa, q))); }
        else if (kind > 2.5 && kind < 3.5) { float aa = dy; diffuseColor.rgb = mix(diffuseColor.rgb, vInner * 0.95, smoothstep(1.275 - aa, 1.275 + aa, y)); }
      }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = 1.0 - vWear.x * 0.98;');
  };
  m.customProgramCacheKey = () => 'cast'; return m;
});
const c3 = (c) => (c?.isColor ? c : new THREE.Color(c));
/** 뼈대(k)에 살과 옷을 입힌다. look: 색과 차림 */
export function flesh(k, look, { face, hair, body, hat }) {
  const S = shape(face, hair, body, !!hat), n = S.n, col = new Uint16Array(n * 4), wear = new Uint8Array(n * 4), inner = new Uint8Array(n * 4), shoe = c3(look.shoe), C = [c3(look.skin), c3(look.top), c3(look.bottom), shoe, shoe.clone().multiplyScalar(0.5), null, c3(look.hair)];
  const kind = { jacket: 1 }[look.wear] ?? { stripe: 2, yoke: 3 }[look.pattern] ?? 0, I = kind === 1 ? c3(look.inner ?? 0xf3efe6) : c3(look.top).clone().lerp(new THREE.Color(0xffffff), 0.75), q = [I.r, I.g, I.b].map((v) => Math.round(Math.sqrt(v) * 255));
  for (let i = 0; i < n; i++) {
    const r = S.reg[i], c = C[r]; for (let j = 0; j < 3; j++) { const v = S.col[i * 3 + j]; col[i * 4 + j] = Math.min(1, r === ABS ? (v / 255) ** 2 : (c.r !== undefined ? (j === 0 ? c.r : j === 1 ? c.g : c.b) : 1) * v / 128) * 65535; } col[i * 4 + 3] = 65535;
    wear[i * 4] = S.gls[i]; wear[i * 4 + 1] = r === TOP ? kind : 0; const f = Math.min(255, S.col[i * 3] * 0.5 + 128) / 255; for (let j = 0; j < 3; j++) inner[i * 4 + j] = q[j] * f;
  }
  const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, S[a]); g.setIndex(S.index); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('wear', new THREE.BufferAttribute(wear, 4, true)); g.setAttribute('inner', new THREE.BufferAttribute(inner, 4, true));
  const B = BIND(body), [L, R] = [k.arms[1], k.arms[0]], [l, r] = [k.legs[1], k.legs[0]], bones = [k.hips, k.upper, k.head, L.sh, L.el, R.sh, R.el, l.hip, l.knee, r.hip, r.knee], down = new V(0, -1, 0);
  const inv = bones.map((b, i) => { const p = new V(...B.joints[i]); if (i === 2) p.add(EYES); return new THREE.Matrix4().compose(p, B.dirs[i] ? new THREE.Quaternion().setFromUnitVectors(down, new V(...B.dirs[i]).normalize()) : new THREE.Quaternion(), new V(1, 1, 1)).invert(); });
  const m = new THREE.SkinnedMesh(g, castMat()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new V(0, 0.9, 0), 1.5); m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); return m;
}
/** 안경·모자·머릿수건이 옛 머리 좌표(눈 높이 0.105)를 그대로 쓰도록 머리 뼈의 자리를 옮긴다 */
export const EYES = new V(0, -0.035, -0.006);
/** 관절 자리: 어깨·머리·엉덩이 */
export const joints = (body) => { const j = BIND(body).joints, h = j[0]; return { sh: [j[3][0], j[3][1] - h[1], j[3][2]], head: [0, j[2][1] - h[1] + EYES.y, j[2][2] + EYES.z], hip: [j[7][0], j[7][1] - h[1], j[7][2]] }; };

/** 몸통에 입히는 단단한 옷(구명조끼). 몸통(upper) 좌표의 그물 하나로 돌려준다 */
export function garment(name, color) {
  const p = part(name), c = c3(color), h = BIND(name).joints[0], pos = new Float32Array(p.n * 3), nor = new Float32Array(p.n * 3), col = new Float32Array(p.n * 3), rgb = [c.r, c.g, c.b];
  for (let i = 0; i < p.n * 3; i++) { pos[i] = p.pos[i] / 16384 - h[i % 3]; nor[i] = p.nor[i] / 127; col[i] = p.reg[(i / 3) | 0] === ABS ? (p.col[i] / 255) ** 2 : rgb[i % 3] * p.col[i] / 128; }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(p.idx), 1));
  const m = new THREE.Mesh(g, once('garment', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide }))); m.castShadow = m.receiveShadow = true; return m;
}
