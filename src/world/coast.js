import * as THREE from 'three';
import { contact, paint, rand, surface } from './materials.js';
import { merge, once } from './jeju.js';
import { at, box, cyl, group, mesh } from './props.js';
import { dye, piece } from './people.js';

// 표선 바닷가의 먼 풍경과 바위. 사진에서 본 것: 양옆에서 만을 감싸는 낮은 곶과 해송 숲, 검은 현무암 너럭, 방파제 끝의 하얀 등대, 노란 부표 줄.
const C = (c) => new THREE.Color(c), O = new THREE.Object3D(), V = THREE.Vector3;
/** 파도에 깎인 현무암. 위는 거칠고 물 닿는 아래는 넓다 */
const cragGeo = (k) => once('crag' + k, () => {
  const g = new THREE.IcosahedronGeometry(1, 6), p = g.attributes.position, s = k * 2.7 + 1;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.2 * Math.sin(x * 3.1 + s) * Math.sin(z * 2.9 + s * 2) + 0.12 * Math.sin(y * 6.3 + x * 4.2 + s) + 0.07 * Math.sin(z * 11 + y * 9 + s) * Math.sin(x * 12 + s) + 0.035 * Math.sin(x * 25 + z * 21 + y * 17), r = 1 + n - 0.1 * Math.max(0, Math.sin(x * 7 + s) * Math.sin(z * 6 + s)); p.setXYZ(i, x * r * 1.25, Math.max(-0.35, y * r * (0.62 + 0.12 * k)), z * r); }
  g.computeVertexNormals(); return g;
});
/** 바위 무리. list = [x, z, 크기, 높이배율, y] */
export function crags(list, wet = 0.8) {
  const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const L = list.filter((_, i) => i % 3 === k); if (!L.length) continue; const m = surface('basalt', 2.2, 1.5); m.color.multiplyScalar(wet); m.roughness = 0.86; const q = new THREE.InstancedMesh(cragGeo(k), m, L.length); L.forEach(([x, z, r, h = 1, y = 0], i) => { O.position.set(x, y, z); O.rotation.set(0, x * 3 + z, 0); O.scale.set(r, r * h, r * (0.8 + (i % 3) * 0.15)); O.updateMatrix(); q.setMatrixAt(i, O.matrix); }); q.castShadow = q.receiveShadow = true; g.add(q); }
  return g;
}
/** 바람에 한쪽으로 누운 해송. 층층이 납작한 솔잎 뭉치 */
const pineGeo = (k) => once('pine' + k, () => {
  const parts = [], bark = C(0x4d3a2c), d1 = C(0x22381f), d2 = C(0x4a6636), bend = 0.5 + k * 0.25, top = new V(bend * 1.6, 6.2, 0), curve = new THREE.CatmullRomCurve3([new V(0, 0, 0), new V(0.15, 1.8, 0.1), new V(bend * 0.7, 4, -0.1), top]); parts.push(dye(new THREE.TubeGeometry(curve, 10, 0.13, 6), bark));
  for (let i = 0; i < 11; i++) { const u = 0.5 + i / 11 * 0.5, c = curve.getPoint(u), a = i * 2.4 + k, l = (1.05 - u) * 3 + 0.4, x = c.x + Math.cos(a) * l + 0.35, z = c.z + Math.sin(a) * l, y = c.y + 0.25 + rand() * 0.2, r = 0.95 + rand() * 0.5, g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, col = new Float32Array(p.count * 3), t = new THREE.Color(); parts.push(dye(new THREE.CylinderGeometry(0.03, 0.05, 1, 4).translate(0, 0.5, 0).applyMatrix4(new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), new V(x - c.x, y - c.y, z - c.z).normalize()), new V(1, Math.max(0.1, Math.hypot(x - c.x, y - c.y, z - c.z)), 1))), bark));
    for (let j = 0; j < p.count; j++) { const px = p.getX(j), py = p.getY(j), pz = p.getZ(j), n = 1 + 0.24 * Math.sin(px * 9 + i) * Math.sin(pz * 8 + i * 2) + 0.14 * Math.sin(py * 13 + px * 11); t.copy(d1).lerp(d2, Math.min(1, Math.max(0, py * 0.55 + 0.45 + n * 0.1 - 0.1))); col.set([t.r, t.g, t.b], j * 3); p.setXYZ(j, x + px * r * n * 1.2, y + py * r * 0.42 * n, z + pz * r * n); } g.computeVertexNormals(); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); }
  return merge(parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
});
export function pines(list, shadow = false) { const g = new THREE.Group(); for (let k = 0; k < 2; k++) { const L = list.filter((_, i) => i % 2 === k); if (!L.length) continue; const m = new THREE.InstancedMesh(pineGeo(k), paint(0xffffff, 0.95, { vertexColors: true }), L.length); L.forEach(([x, z, s = 1, y = 0], i) => { O.position.set(x, y, z); O.rotation.set(0, (i % 5) * 0.35 - 0.6, 0); O.scale.set(s, s * (0.9 + (i % 4) * 0.08), s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); } return g; }
/** 낮은 곶. pts = 물가 선의 [x, z], 안쪽으로 완만히 오르고 물가에는 현무암이 둘린다 */
function headland(pts, { high = 4, deep = 46, trees = 60 } = {}) {
  const g = new THREE.Group(), line = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V(x, 0, z))), n = 90, m = 10, pos = [], col = [], idx = [], t = new THREE.Color(), rock = C(0x34322f), sand = C(0xb9a888), grass = C(0x6b7a41), scrub = C(0x46572f);
  for (let i = 0; i <= n; i++) { const p = line.getPoint(i / n), q = line.getTangent(i / n), end = Math.min(1, Math.sin(i / n * Math.PI) * 2.4 + 0.02); for (let j = 0; j <= m; j++) { const u = j / m, w = Math.sin(i * 0.9 + j) * 0.35 + Math.sin(i * 0.31) * 0.5, d = u * deep; pos.push(p.x - q.z * -d + w, (u < 0.06 ? -0.6 + u * 14 : 0.25 + high * (1 - (1 - u) ** 2.2) * (1 + 0.16 * Math.sin(i * 0.4 + u * 3))) * end - 0.2, p.z + q.x * -d); t.copy(u < 0.12 ? rock : u < 0.2 && Math.sin(i * 0.7) > 0.4 ? sand : Math.sin(i * 1.7 + j * 2.1) > 0 ? grass : scrub).multiplyScalar(0.85 + rand() * 0.3); col.push(t.r, t.g, t.b); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const land = new THREE.Mesh(geo, paint(0xffffff, 1, { vertexColors: true, side: THREE.DoubleSide })); land.receiveShadow = false; g.add(land);
  const T = [], R = []; for (let i = 0; i < trees; i++) { const u = 0.06 + rand() * 0.86, p = line.getPoint(u), q = line.getTangent(u), d = 9 + rand() * (deep - 14); T.push([p.x + q.z * d, p.z - q.x * d, 0.85 + rand() * 0.6, high * 0.62]); } for (let i = 0; i < 70; i++) { const u = rand(), p = line.getPoint(u); R.push([p.x + (rand() - 0.5) * 5, p.z + (rand() - 0.5) * 5, 0.7 + rand() ** 2 * 2.2, 0.7, -0.25]); }
  g.add(pines(T), crags(R, 0.62)); return g;
}
/** 방파제와 하얀 등대 */
function breakwater() {
  const g = new THREE.Group(), stone = surface('gravel', 20, 1.4, { color: 0xb9b2a6 }); g.add(mesh(new THREE.BoxGeometry(74, 2.2, 5), stone, 0, 0.6, 0, false)); const R = []; for (let i = 0; i < 70; i++) R.push([-37 + i * 1.07, 3 + rand() * 1.4, 0.8 + rand() * 0.8, 0.9, -0.2]); g.add(crags(R, 0.8));
  const w = paint(0xf6f3ea, 0.6), T = group(mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.7, 24), w, 0, 0.35, 0), mesh(new THREE.CylinderGeometry(0.72, 1.1, 6.4, 24), w, 0, 3.8, 0), mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.3, 24), w, 0, 7.1, 0), mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 16), paint(0x8fb7c2, 0.1, { metalness: 0.3, emissive: 0xffd9a0, emissiveIntensity: 1.6 }), 0, 7.8, 0), mesh(new THREE.SphereGeometry(0.72, 16, 8, 0, 7, 0, 1.6), w, 0, 8.3, 0), mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), w, 0, 9.3, 0)); T.position.set(-34, 1.7, 0); g.add(T); return g;
}
/** 만을 감싸는 풍경 한 벌 */
export function bay() {
  const g = new THREE.Group(); g.add(headland([[-34, -66], [-46, -84], [-52, -108], [-60, -134], [-78, -152], [-104, -158]], { high: 3.6, deep: 60, trees: 90 }), headland([[118, -188], [96, -170], [84, -146], [70, -118], [52, -92], [36, -68]], { high: 3.2, deep: 60, trees: 80 })); g.add(at(breakwater(), 64, -0.2, -196, 0.12));
  const boxes = []; for (const [x, z, w, h, r] of [[-86, -126, 10, 3.4, 0.4], [-100, -138, 7, 4.6, 0.2], [98, -128, 12, 3.6, -0.5]]) boxes.push(dye(new THREE.BoxGeometry(w, h, 6).rotateY(r).translate(x, 3 + h / 2, z), 0xf1ede2), dye(new THREE.BoxGeometry(w + 0.6, 0.4, 6.6).rotateY(r).translate(x, 3.2 + h, z), 0x9d6a4e)); g.add(piece(boxes));
  // 수영 구역을 알리는 노란 부표 줄
  const buoys = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 8), paint(0xf2b632, 0.45), 46); g.add(buoys); const put = (t) => { for (let i = 0; i < 46; i++) { const x = -34 + i * 1.5; O.position.set(x, 0.05 + Math.sin(t * 1.2 + i * 0.6) * 0.06, -112 - Math.sin(i / 45 * Math.PI) * 9); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); buoys.setMatrixAt(i, O.matrix); } buoys.instanceMatrix.needsUpdate = true; }; put(0); g.userData.update = put; return g;
}
/** 물놀이 튜브 */
export function float(color = 0xffc22e) { return piece([dye(new THREE.TorusGeometry(0.42, 0.15, 14, 34).rotateX(Math.PI / 2), color), ...[0, 1, 2, 3].map((i) => dye(new THREE.TorusGeometry(0.42, 0.153, 14, 5, 0.32).rotateX(Math.PI / 2).rotateY(i * Math.PI / 2), 0xfdf7ea))], paint(0xffffff, 0.3, { vertexColors: true })); }
