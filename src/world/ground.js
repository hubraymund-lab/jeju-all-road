import * as THREE from 'three';
import { CONFIG as C } from '../config.js';
import { AIR } from './air.js';

// 비가 막 그친 땅. 바닥 재질에 물웅덩이, 젖은 자국, 큰 얼룩을 더하고
// 물 위에는 거꾸로 본 장면(하늘·건물·나무·주인공)을 비춘다.
const MAX = 12, GROUND_LAYER = 1;

// 이음매 없이 반복되는 얼룩 무늬 (빨강 = 큰 얼룩, 초록 = 작은 얼룩)
function noiseMap(n = 256) {
  let s = 91; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const layer = (cells) => { const g = Float32Array.from({ length: cells * cells }, rnd), at = (x, y) => g[(y % cells) * cells + (x % cells)], f = (t) => t * t * (3 - 2 * t); return (u, v) => { const x = u * cells, y = v * cells, i = x | 0, j = y | 0, a = f(x - i), b = f(y - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const big = [layer(5), layer(11), layer(23)], small = [layer(13), layer(29), layer(61)], d = new Uint8Array(n * n * 4), mix = (l, u, v) => l[0](u, v) * 0.55 + l[1](u, v) * 0.3 + l[2](u, v) * 0.15;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = 255 * mix(big, x / n, y / n); d[k + 1] = 255 * mix(small, x / n, y / n); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const U = {
  gNoise: { value: noiseMap() }, gPuddles: { value: Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, 0, 0)) }, gShore: { value: new THREE.Vector2(-1e5, -1e5 - 1) },
  gMirror: { value: null }, gMatrix: { value: new THREE.Matrix4() }, gOn: { value: 0 }, gTime: { value: 0 }, gStrength: { value: C.wet.reflect }, gDark: { value: C.wet.dark }, gSun: { value: AIR.sun }, gGlow: { value: AIR.glow }, gJade: { value: new THREE.Color(0x4fa798) }, gDeep: { value: new THREE.Color(0x0f4a5c) },
};
function patch(shader) {
  Object.assign(shader.uniforms, U);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gPos; varying float gTop;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n gPos = (modelMatrix * vec4(transformed, 1.)).xyz; gTop = (modelMatrix * vec4(objectNormal, 0.)).y;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D gNoise, gMirror; uniform vec4 gPuddles[${MAX}]; uniform vec2 gShore; uniform mat4 gMatrix; uniform float gOn, gTime, gStrength, gDark; uniform vec3 gSun, gGlow, gJade, gDeep; varying vec3 gPos; varying float gTop; float gWater = 0., gDamp = 0., gSea = 0.; vec3 gBody = vec3(0.);
#ifndef GROUND_DRY
#define GROUND_DRY 0.
#endif
#ifndef GROUND_SEA
#define GROUND_SEA 0.
#endif`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = gPos.xz; float big = texture2D(gNoise, q * .021).r, small = texture2D(gNoise, q * .11).g; diffuseColor.rgb *= mix(.74, 1.2, big) * mix(.94, 1.06, small);
  float d = -9.; for (int i = 0; i < ${MAX}; i++) { vec4 p = gPuddles[i]; if (p.z > 0.) d = max(d, 1. - length((q - p.xy) / p.zw)); }
  d += (small - .5) * 1.1 + (texture2D(gNoise, q * .43).g - .5) * .22; gWater = smoothstep(.2, .25, d); gDamp = smoothstep(-.3, .2, d);
  float s = (gShore.x - q.y + (big - .5) * 7.) / (gShore.x - gShore.y); gDamp = max(gDamp, smoothstep(0., .45, s)); gWater = max(gWater, smoothstep(.4, 1., s) * .92);
  float top = step(.5, gTop); gWater *= top; gDamp *= top; gSea = max(smoothstep(1., 2.8, s), GROUND_SEA) * top; gWater = max(gWater, step(.01, GROUND_SEA) * top * .92); diffuseColor.rgb *= mix(1., gDark, gDamp) * mix(1., .3, gWater); 
  // 얕은 곳은 모래가 비치는 옥빛, 멀어질수록 짙은 쪽빛
  float deep = clamp((gShore.y - q.y) / 46. + (big - .5) * .35, 0., 1.); vec3 sea = mix(gJade * mix(.8, 1.15, small), gDeep, smoothstep(.12, .9, deep)); gBody = sea * gSea * mix(1., .55, deep); diffuseColor.rgb = mix(diffuseColor.rgb, sea * .7, gSea * mix(.72, 1., smoothstep(0., .25, deep))); }`)
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = mix(roughnessFactor * mix(1., .62, gDamp), .07, gWater);')
    .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
#ifdef GROUND_RIPPLE
 { vec2 q = gPos.xz; float n = texture2D(gNoise, q * .09).r * 9. + texture2D(gNoise, q * .31).g * 3.4, ph = q.y * 46. + q.x * 6. + n * 3.2, fade = GROUND_RIPPLE * gTop * smoothstep(.2, .5, texture2D(gNoise, q * .017 + .3).r) * smoothstep(24., 5., length(vViewPosition)); normal = normalize(normal + (viewMatrix * vec4(.12 * cos(ph), 0., cos(ph), 0.)).xyz * .15 * fade); }
#endif
 vec3 gUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(mix(normal, gUp, gWater * mix(.97, .6, gSea)));`)
    .replace('#include <opaque_fragment>', `{ outgoingLight += gBody * .3; outgoingLight -= (reflectedLight.directSpecular + reflectedLight.indirectSpecular) * GROUND_DRY * (1. - gWater); float wet = max(gWater, gDamp * .3); if (wet * gOn > .01) {
  float c = saturate(dot(gUp, normalize(vViewPosition))), F = mix(.34, .1, gSea) + mix(.66, .62, gSea) * pow(1. - c, mix(2.2, 3.2, gSea));
  vec4 r = gMatrix * vec4(gPos, 1.); vec2 w = vec2(texture2D(gNoise, gPos.xz * .5 + gTime * vec2(.011, .017)).g, texture2D(gNoise, gPos.xz * .5 - gTime * vec2(.015, .009)).g) - .5;
  vec3 m = texture2D(gMirror, r.xy / r.w + w * mix(vec2(.004, .011), vec2(.075, .11), gSea), (1. - gWater) * 5. + gSea * 1.6).rgb; m = mix(m, min(m, vec3(1.15, 1.02, .86)), gSea);
  outgoingLight = mix(outgoingLight, m * .96 + reflectedLight.directSpecular, wet * F * gStrength * gOn); }
  // 물비늘: 잔물결 하나하나가 해를 되비춰 반짝인다
  if (gSea > .3) { vec2 q = gPos.xz; float t = gTime; vec2 e = vec2(texture2D(gNoise, q * .23 + t * vec2(.021, .013)).g + texture2D(gNoise, q * .61 - t * vec2(.017, .029)).g, texture2D(gNoise, q * .27 - t * vec2(.012, .024) + .37).g + texture2D(gNoise, q * .57 + t * vec2(.026, .011) + .61).g) - 1.; float dist = length(vViewPosition);
    vec3 eyeW = normalize(cameraPosition - gPos), n = normalize(vec3(e.x * .75, 1., e.y * .75)), h = normalize(eyeW + gSun); float sp = pow(max(dot(n, h), 0.), mix(420., 160., smoothstep(8., 90., dist))); outgoingLight += gGlow * sp * 9. * smoothstep(.3, .9, gSea); } }
#include <opaque_fragment>`);
}
/** 바닥판(또는 바다)에 젖은 땅 효과를 입힌다. dry는 마른 곳에서 햇빛 번쩍임을 덜어 내는 정도(0~1), sea는 바닷물처럼 일렁이는 정도(0~1), ripple은 바람과 물결이 모래에 남긴 줄무늬(0~1). */
export function wetGround(mesh, dry = 0, sea = 0, ripple = 0) {
  const m = mesh.material; m.defines.GROUND_DRY = dry.toFixed(2); m.defines.GROUND_SEA = sea.toFixed(2); if (ripple) m.defines.GROUND_RIPPLE = ripple.toFixed(2);
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); patch(s); }; m.customProgramCacheKey = () => key + ':ground'; return mesh;
}
/** 물에 비친 장면에서 빼는 것(바닥판 자신) */
export const hideInMirror = (o) => { o.layers.set(GROUND_LAYER); return o; };

export function createMirror(renderer, scene, camera) {
  camera.layers.enable(GROUND_LAYER);
  const can = renderer.extensions.has('EXT_color_buffer_float');
  const rt = new THREE.WebGLRenderTarget(1, 1, { ...(can ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : {}), generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), dir = new THREE.Vector3(), up = new THREE.Vector3();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let turn = 0;
  const api = {
    on: true,
    size(w, h) { const k = Math.min(1, C.wet.mirrorSize / Math.max(w, h)); rt.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); },
    /** 장면이 바뀔 때: puddles = [[x, z, 가로반지름, 세로반지름], ...], shore = [젖기 시작하는 z, 다 젖은 z] */
    set({ puddles = [], shore } = {}) { U.gPuddles.value.forEach((v, i) => v.set(...(puddles[i] || [0, 0, 0, 0]))); U.gShore.value.set(...(shore || [-1e5, -1e5 - 1])); api.any = puddles.length > 0 || !!shore; turn = 0; },
    draw(y, time, still) {
      U.gTime.value = still ? 0 : time; if (!api.on || !api.any) { U.gOn.value = 0; return; }
      if (turn++ % C.wet.every) return; // 비친 그림은 몇 장에 한 번만 새로 그린다. 위치는 바닥에 고정되어 어긋나지 않는다
      U.gOn.value = 0;
      camera.updateMatrixWorld(); camera.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      cam.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z); cam.up.set(up.x, -up.y, up.z); cam.lookAt(cam.position.x + dir.x, cam.position.y - dir.y, cam.position.z + dir.z);
      cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      U.gMatrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // 물 표면 아래는 잘라 낸다
      plane.set(up.set(0, 1, 0), -(y + 0.012)).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; U.gMirror.value = null; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto;
      U.gMirror.value = rt.texture; U.gOn.value = 1;
    },
  };
  return api;
}
