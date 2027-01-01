import * as THREE from 'three';

// 사람 사이를 지나기: 주인공의 휠체어가 사람을 통과하지 않는다.
// 서 있거나 걷는 사람은 한 걸음 옆으로 비켜 주고, 앉아 있는 사람은 주인공이 옆으로 돌아간다. 장면이 정해 준 길(건너기, 관광지, 달리기)에서도 같다.
// 장면 코드가 사람 자리를 매 순간 새로 정하므로, 비켜선 만큼은 step이 시작할 때 걷어 냈다가 끝날 때 다시 더한다.
const V = THREE.Vector3, at = new V(), inv = new THREE.Matrix3(), rot = new THREE.Matrix4(), mv = new V();
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const ramp = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

export function createCrowd({ S, C, me }) {
  const Q = C.crowd; let world = null, folk = [], n = 0;
  /** 사람 하나하나와, 함께 옮길 덩어리(유아차를 미는 사람이면 유아차까지) */
  function gather(w) {
    const old = new Map(folk.map((f) => [f.mesh, f])); world = w; folk = [];
    w.root.traverse((o) => { if (!o.isSkinnedMesh) return; let g = o; while (g && g !== w.root && !g.userData.walk) g = g.parent; if (g === w.root) g = null; folk.push(old.get(o) || { mesh: o, hips: o.skeleton.bones[0], g, x: 0, z: 0, ax: 0, az: 0, side: 0, phase: 0 }); });
  }
  /** 주인공이 보는 방향으로 잰 자리. moved면 지금 비켜선 만큼까지 더한다 */
  const local = (f, moved) => { f.hips.getWorldPosition(at); if (moved) { at.x += f.x; at.z += f.z; } const c = Math.cos(S.yaw), s = Math.sin(S.yaw), dx = at.x - S.x, dz = at.z - S.z; f.px = at.x; f.pz = at.z; f.dy = at.y - S.y; f.lx = dx * c - dz * s; f.lz = dx * s + dz * c; return f; };
  /** 비켜설 수 있는 사람인가: 서 있고, 함께 가기로 한 사람이 아니다 */
  const free = (f) => f.g && !f.g.userData.with && f.hips.position.y > 0.72;
  const shift = (f, k) => { if (!f.ax && !f.az) return; f.g.position.x += f.ax * k; f.g.position.z += f.az * k; };
  return {
    get folk() { return folk; },
    /** step 시작: 비켜선 만큼을 걷어 낸다 */
    lift() { if (S.world !== world) { folk = []; return; } for (const f of folk) if (f.g) { shift(f, -1); f.ax = f.az = 0; } },
    /** 직접 움직일 때: 앉아 있는 사람 앞에서는 옆으로 돌아가고, 미처 못 비킨 사람과는 어깨가 닿기 전에 밀려난다 */
    steer(dt, z0) {
      if (S.world !== world) return; const [lo, hi] = S.world.bounds || [-C.player.halfWidth, C.player.halfWidth];
      for (const f of folk) {
        if (f.g?.userData.with || !shown(f.mesh)) continue; const soft = free(f), half = soft ? Q.touch : Q.half; local(f, true); if (Math.abs(f.dy) > 1.6 || f.lz < -Q.front - (soft ? 0 : 0.5) || f.lz > Q.back || Math.abs(f.lx) >= half) continue;
        let side = f.lx > 0 ? -1 : 1; if (side < 0 && f.px - half < lo) side = 1; else if (side > 0 && f.px + half > hi) side = -1;
        const need = Math.max(0, side > 0 ? f.px + half - S.x : S.x - f.px + half), go = Math.min(need, dt * Q.slide * (soft ? 2.2 : 1)); S.x = THREE.MathUtils.clamp(S.x + side * go, lo, hi); if (!soft && need - go > 0.06 && f.lz > -Q.front && f.lz < 0) { S.z = Math.max(S.z, z0); S.speed *= 0.6; }
      }
    },
    /** step 끝: 가까워진 사람이 옆으로 비켜선다 */
    settle(dt) {
      const w = S.world; if (!w) return; if (w !== world || n++ % 50 === 0) gather(w); const on = Q.modes.includes(S.mode), fast = Math.max(0, Math.abs(S.speed) - 3) * 0.45; let helper = null;
      if (on) for (const f of folk) { if (!f.g || !shown(f.mesh)) { f.off = true; continue; } f.off = false; local(f); if (Math.abs(f.lx) < 0.32 && f.lz > Q.back && f.lz < 1.3 && Math.abs(f.dy) < 1.6) helper = f; }
      for (const f of folk) {
        if (!f.g) continue; let tx = 0, tz = 0;
        if (on && !f.off && f !== helper && free(f) && Math.abs(f.dy) < 1.6) {
          const back = helper ? Q.back + 0.95 : S.mode === 'race' ? Q.back + Q.pass : Q.back, near = f.lz < 0 ? 1 - ramp(Q.front, Q.front + Q.ahead + fast, -f.lz) : 1 - ramp(back, back + 0.12, f.lz), deep = Q.half - Math.abs(f.lx);
          if (near > 0 && deep > 0) { if (!f.side) { f.side = f.lx >= 0 ? 1 : -1; f.yaw = S.yaw; } else if (Math.cos(S.yaw - f.yaw) < 0) { f.side = -f.side; f.yaw = S.yaw; } /* 주인공이 뒤돌아서도 비켜선 쪽은 그대로 */ const d = near * (Q.half - f.side * f.lx); if (d > 0) { tx = f.side * d * Math.cos(S.yaw); tz = -f.side * d * Math.sin(S.yaw); } }
        }
        if (!tx && !tz && !f.x && !f.z) { f.side = 0; continue; }
        const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), out = Math.hypot(tx, tz) >= Math.hypot(f.x, f.z), tight = out && on && Math.abs(f.lx + f.x * Math.cos(S.yaw) - f.z * Math.sin(S.yaw)) < Q.touch ? Q.hurry : 1 /* 어깨가 닿을 만큼 가까우면 얼른 비킨다 */, go = Math.min(d, dt * (out ? Q.step * tight : Q.home)); if (d > 1e-5) { f.x += dx / d * go; f.z += dz / d * go; } if (!tx && !tz && Math.hypot(f.x, f.z) < 0.004) { f.x = f.z = 0; f.side = 0; }
        f.g.parent.updateWorldMatrix(true, false); inv.setFromMatrix4(rot.copy(f.g.parent.matrixWorld)).invert(); mv.set(f.x, 0, f.z).applyMatrix3(inv); f.ax = mv.x; f.az = mv.z; shift(f, 1); if (go / dt > 0.25 && f.g.userData.idle && !f.g.userData.w) { f.phase += go * 5.2; f.g.userData.walk(f.phase, 0.26); }
      }
    },
  };
}
