import * as THREE from 'three';
import { contact, paint, rand } from './materials.js';
import { merge, once } from './jeju.js';
import { dye, loft, person, piece } from './people.js';
export { person };

// 살아 있는 배경: 길을 비켜 주는 행인, 휠체어가 다가오면 날아오르는 갈매기, 유아차, 풍선.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** 유아차. 앞이 +z, 손잡이는 뒤. */
export function stroller(color = 0x3c5a86) {
  const c = new THREE.Color(color), rod = (a, b, r = 0.011) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return dye(g, 0x9aa2a4); }, parts = [];
  for (const s of [-1, 1]) { parts.push(rod([s * 0.22, 0.1, 0.36], [s * 0.22, 0.98, -0.42]), rod([s * 0.22, 0.1, -0.3], [s * 0.22, 0.62, 0.0])); for (const z of [0.36, -0.3]) parts.push(dye(new THREE.CylinderGeometry(0.095, 0.095, 0.035, 18).rotateZ(Math.PI / 2).translate(s * 0.24, 0.095, z), 0x1b1c1e)); }
  parts.push(rod([-0.22, 0.98, -0.42], [0.22, 0.98, -0.42], 0.016), dye(new THREE.SphereGeometry(0.24, 18, 12, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(0.9, 0.85, 1.35).translate(0, 0.62, 0.02), c), dye(new THREE.SphereGeometry(0.24, 18, 12, Math.PI, Math.PI, 0, Math.PI / 2).scale(0.92, 1.25, 1.1).translate(0, 0.62, -0.08), c.clone().multiplyScalar(0.8)), dye(new THREE.SphereGeometry(0.09, 14, 10).translate(0, 0.72, -0.06), 0xe6b694), dye(new THREE.SphereGeometry(0.2, 14, 10).scale(0.85, 0.45, 1.2).translate(0, 0.6, 0.1), 0xf4e6c8));
  const g = new THREE.Group(); g.add(piece(parts), contact(0.7, 1.05)); return g;
}

/** 오가는 행인. 휠체어가 가까워지면 몸을 틀어 옆으로 비켜 주고 눈을 마주친다. [x, z, 방향, 속도, 옵션] */
export function walkers(list, [lo, hi] = []) {
  const g = new THREE.Group(), ps = list.map(([x, z, dir = 1, speed = 0.85 + rand() * 0.45, look = {}]) => {
    const { baby, ...rest } = look, p = person({ hat: rand() < 0.2, ...rest }); p.position.set(x, 0, z); if (baby) { const s = stroller(baby); s.position.z = 0.78; p.add(s); }
    p.userData.w = { x, dir, speed: look.elder ? 0.55 : speed, phase: rand() * 6, baby, v: 1 }; p.rotation.y = dir > 0 ? 0 : Math.PI; g.add(p); return p;
  });
  g.userData.update = (dt, t, player, also) => ps.forEach((p) => {
    const w = p.userData.w, dz = p.position.z - player.z, dist = Math.hypot(dz, p.position.x - player.x), ahead = Math.abs(dz) < 6.5 && Math.sign(-dz) === w.dir, close = Math.abs(dz) < 6.5 && Math.abs(w.x - player.x) < 1.7;
    const by = also && Math.abs(p.position.z - also.z) < 3.4 && Math.abs(p.position.x - also.x) < 1.5; // 함께 가는 매니저도 비켜 간다
    // 주인공과 매니저가 나란히 있으면 두 사람 사이로 들어가지 않고 바깥쪽으로 돌아간다
    const near = [...(close || (by && Math.abs(dz) < 6.5) ? [[player.x, 1.75]] : []), ...(by ? [[also.x, 1.7]] : [])], ok = (x) => near.every(([c, r]) => Math.abs(x - c) > r - 0.05); let goal = w.x;
    if (near.length && !ok(goal)) { const from = p.position.x, cost = (x) => Math.abs(x - from) + (Math.abs(x) > 4.3 ? 4 : 0) + ((x - player.x) * (from - player.x) < 0 ? 3 : 0), c = near.flatMap(([m, r]) => [m - r, m + r]).filter(ok).sort((a, b) => cost(a) - cost(b)); goal = c[0] ?? goal; }
    const hurry = close && dist < 2.4 ? 1.9 : 1, vx = clamp((goal - p.position.x) * 1.8 * hurry, -hurry, hurry); w.v += ((close && dist < 2.6 ? 0.45 : 1) - w.v) * Math.min(1, dt * 3);
    p.position.x += vx * dt; p.position.z += w.dir * w.speed * w.v * dt; if (lo !== undefined) { if (p.position.z > hi) w.dir = -1; else if (p.position.z < lo) w.dir = 1; } else if (p.position.z > 8) p.position.z = -62; else if (p.position.z < -62) p.position.z = 8;
    p.rotation.y = turn(p.rotation.y, Math.atan2(vx * 0.8, w.dir * w.speed), Math.min(1, dt * 4)); const v = Math.hypot(vx, w.speed * w.v); w.phase += dt * v * 4.4 / p.userData.kit.root.scale.y;
    p.userData.walk(w.phase, 0.2 + 0.28 * Math.min(1, v)); if (w.baby) p.userData.pushing(); p.userData.look(ahead && dist < 6 ? player : null, dt);
  });
  return g;
}

/** 그 자리에 서 있는 사람들: 숨 쉬고, 몸무게를 옮기고, 지나가는 주인공을 바라본다. */
export function standing(list, t, dt, player) { list.forEach((p) => { p.userData.idle(t); p.userData.look(p.position.distanceTo(player) < 9 ? player : null, dt); }); }

const gullParts = () => once('gull', () => {
  const white = new THREE.Color(0xf6f5f0), grey = new THREE.Color(0x9ca6ac), black = new THREE.Color(0x26292b), yellow = new THREE.Color(0xe9a72e);
  const body = loft([[-0.27, 0.006, 0.004, 0.012], [-0.2, 0.034, 0.01, 0.01], [-0.12, 0.046, 0.034, 0.004], [0, 0.062, 0.058], [0.09, 0.054, 0.056, 0.008], [0.15, 0.034, 0.036, 0.034], [0.185, 0.034, 0.034, 0.048], [0.215, 0.024, 0.024, 0.048], [0.228, 0.003, 0.003, 0.046]], (a, y) => (Math.cos(a) > 0.25 && y < 0.07 && y > -0.2 ? grey : white), 14).rotateX(Math.PI / 2).rotateZ(Math.PI); // 등이 위로
  const parts = [body, dye(new THREE.ConeGeometry(0.011, 0.055, 7).rotateX(Math.PI / 2).translate(0, 0.046, 0.25), yellow)]; for (const s of [-1, 1]) parts.push(dye(new THREE.SphereGeometry(0.006, 7, 5).translate(s * 0.026, 0.056, 0.2), black));
  const legs = [-1, 1].flatMap((s) => [dye(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 5).translate(s * 0.026, -0.1, -0.01), yellow), dye(new THREE.BoxGeometry(0.035, 0.005, 0.045).translate(s * 0.026, -0.158, 0.008), yellow)]);
  const wing = (s, inner) => { const n = 7, pos = [], c = [], L = inner ? 0.3 : 0.36; for (let i = 0; i <= n; i++) { const u = i / n, lead = inner ? 0.075 + u * 0.035 : 0.11 - u * u * 0.17, chord = inner ? 0.19 - u * 0.03 : 0.16 * (1 - u) ** 0.7 + 0.004; for (const e of [0, 0.5, 1]) { pos.push(s * u * L, Math.sin(e * Math.PI) * 0.014, lead - chord * e); const k = !inner && u > 0.6 ? black : e > 0.8 ? white : grey; c.push(k.r, k.g, k.b); } } const idx = []; for (let i = 0; i < n; i++) for (let e = 0; e < 2; e++) { const a = i * 3 + e; s > 0 ? idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3) : idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const folded = [-1, 1].map((s) => loft([[-0.33, 0.004, 0.004, 0.02], [-0.22, 0.012, 0.016, 0.018], [-0.05, 0.016, 0.034, 0.01], [0.08, 0.012, 0.028, 0.004], [0.1, 0.002, 0.004, 0]], (a, y) => (y < -0.17 ? black : grey), 10).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(s * 0.05, 0.012, 0));
  return { body: merge(parts), legs: merge(legs), folded: merge(folded), L1: wing(-1, true), L2: wing(-1, false), R1: wing(1, true), R2: wing(1, false) };
});
/** 모래밭에 앉아 쉬다가 휠체어가 다가오면 하나씩 날아오르는 갈매기 */
export function gulls(n, cx, cz, y = 0) {
  const q = gullParts(), m = once('gullMat', () => paint(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide })), put = (g, geo) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; }, g = new THREE.Group();
  const birds = Array.from({ length: n }, () => {
    const b = new THREE.Group(), tilt = new THREE.Group(); b.add(tilt); put(tilt, q.body); const legs = put(tilt, q.legs), fold = put(tilt, q.folded), wings = [-1, 1].map((s) => { const a = new THREE.Group(), e = new THREE.Group(); a.position.set(s * 0.045, 0.03, 0.02); put(a, s < 0 ? q.L1 : q.R1); e.position.x = s * 0.3; put(e, s < 0 ? q.L2 : q.R2); a.add(e); a.visible = false; tilt.add(a); return { s, a, e }; });
    const u = { tilt, legs, fold, wings, fly: 0, wait: rand() * 0.9, a: rand() * 6.28, p: rand() * 6, size: 1.05 + rand() * 0.25 }; b.userData = u; b.position.set(cx + (rand() - 0.5) * 7, y + 0.16 * u.size, cz + (rand() - 0.5) * 6); b.rotation.y = u.a; b.scale.setScalar(u.size); g.add(b); return b;
  });
  g.userData.update = (dt, t, player) => birds.forEach((b) => {
    const u = b.userData; if (!u.fly && b.position.distanceTo(player) < 6.5 + u.p * 0.35) { u.wait -= dt; if (u.wait <= 0) { u.fly = 0.001; u.head = Math.PI + (rand() - 0.5) * 2.2; } }
    if (!u.fly) { const w = Math.sin(t * 0.5 + u.p * 3); u.tilt.rotation.x = w > 0.72 ? 0.55 + Math.abs(Math.sin(t * 7 + u.p)) * 0.25 : -0.12; if (w < -0.55) { b.rotation.y += Math.sin(t * 0.7 + u.p) * dt * 0.8; b.position.x += Math.sin(b.rotation.y) * dt * 0.22; b.position.z += Math.cos(b.rotation.y) * dt * 0.22; } return; }
    u.fly += dt; u.legs.visible = u.fly < 0.5; u.fold.visible = false; const k = Math.min(1, u.fly / 1.6), glide = u.fly > 3.2 && Math.sin(u.fly * 0.8 + u.p) > 0;
    u.head += Math.sin(u.fly * 0.35 + u.p) * dt * 0.35; b.rotation.y = turn(b.rotation.y, u.head, Math.min(1, dt * 4)); const v = 5.2 * k; b.position.x += Math.sin(b.rotation.y) * v * dt; b.position.z += Math.cos(b.rotation.y) * v * dt; b.position.y += dt * (b.position.y < 9 ? 2.1 * (1.15 - k * 0.45) : 0.15); u.tilt.rotation.x = -0.45 * (1 - k * 0.75);
    const f = Math.sin(t * (13 - k * 4) + u.p), amp = glide ? 0.06 : 0.62; u.amp = (u.amp ?? amp) + (amp - (u.amp ?? amp)) * Math.min(1, dt * 3); u.wings.forEach(({ s, a, e }) => { a.visible = true; a.rotation.z = s * (0.12 + f * u.amp); e.rotation.z = s * (-0.1 + Math.sin(t * (13 - k * 4) + u.p - 0.9) * u.amp * 0.75); });
  });
  return g;
}
