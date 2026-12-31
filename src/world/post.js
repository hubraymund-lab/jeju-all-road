import * as THREE from 'three';

// 밝은 빛(해, 줄등, 물비늘)만 옅게 번지게 하고, 해가 화면 가까이 있으면 나무와 지붕 사이로 빛줄기를 뽑는다.
// 마지막에 필름 톤과 색 보정(그늘은 차갑게, 빛은 따뜻하게)으로 마무리한다.
// 큰 그림은 한 장만 쓰고, 번짐은 절반 크기부터 네 번 줄였다가 다시 키우며 만든다.
const vertexShader = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), ...extra });

export function createPost(renderer, scene, camera, cfg) {
  renderer.info.autoReset = false;
  const direct = { on: true, grade() {}, size() {}, set() {}, lite() {}, draw() { renderer.render(scene, camera); } };
  if (!renderer.extensions.has('EXT_color_buffer_float')) return direct;
  const target = (samples, depthBuffer) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples, depthBuffer, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const main = target(cfg.samples, true), mips = Array.from({ length: cfg.levels }, () => target(0, false));
  // 해처럼 아주 밝은 곳이 화면을 덮지 않게, 번질 빛의 양에 상한(cap)을 둔다
  const box = 'vec3 s = texture2D(map, v + px * vec2(-1., -1.)).rgb + texture2D(map, v + px * vec2(1., -1.)).rgb + texture2D(map, v + px * vec2(-1., 1.)).rgb + texture2D(map, v + px).rgb; s *= .25;';
  const head = 'uniform sampler2D map; uniform vec2 px; varying vec2 v; ';
  // 잘못 계산된 점 하나가 번짐을 타고 검은 네모로 퍼지지 않게, 읽을 때마다 상한을 둔다
  const safe = box.replace(/texture2D\(([^;]*?)\)\.rgb/g, 'min(texture2D($1).rgb, vec3(60.))');
  const bright = pass(`${head} uniform float threshold, cap; void main(){ ${safe} float l = max(max(s.r, s.g), max(s.b, 1e-4)); gl_FragColor = vec4(s / l * clamp(l - threshold, 0., cap), 1.); }`, { map: null, px: new THREE.Vector2(), threshold: cfg.threshold, cap: cfg.cap });
  const down = pass(`${head} void main(){ ${box} gl_FragColor = vec4(s, 1.); }`, { map: null, px: new THREE.Vector2() });
  const up = pass(`${head} uniform float gain; void main(){ vec3 s = texture2D(map, v).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 d = i < 2 ? vec2(i == 0 ? -1. : 1., 0.) : vec2(0., i == 2 ? -1. : 1.); s += texture2D(map, v + px * d).rgb * 2.; } s += texture2D(map, v + px).rgb + texture2D(map, v - px).rgb + texture2D(map, v + px * vec2(1., -1.)).rgb + texture2D(map, v + px * vec2(-1., 1.)).rgb; gl_FragColor = vec4(s / 16. * gain, 1.); }`, { map: null, px: new THREE.Vector2(), gain: cfg.spread }, { blending: THREE.AdditiveBlending, transparent: true });
  // 해가 있는 쪽으로 걸어가며 밝은 하늘만 모은다. 가리는 것이 있으면 그만큼 그늘진 줄이 생긴다
  const shaft = target(0, false), rays = pass(`${head} uniform vec2 sun; void main(){ vec2 d = (sun - v) / 28., p = v + d * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); vec3 s = vec3(0.); float w = 1.; for (int i = 0; i < 28; i++) { vec3 c = min(texture2D(map, p).rgb, vec3(4.)); vec2 o = (sun - p) * vec2(px.y / px.x, 1.); s += c * smoothstep(.75, 1.6, max(c.r, c.g)) * exp(-dot(o, o) * 34.) * w * step(0., p.x) * step(p.x, 1.) * step(p.y, 1.); w *= .955; p += d; } float r = length((sun - v) * vec2(px.y / px.x, 1.)); gl_FragColor = vec4(s / 28. * smoothstep(1.25, .1, r), 1.); }`, { map: null, px: new THREE.Vector2(), sun: new THREE.Vector2() });
  const last = pass(`uniform sampler2D map, glow, rays; uniform float strength, shafts, contrast, sat, vig; uniform vec3 shade, light; varying vec2 v; void main(){ vec3 c = min(texture2D(map, v).rgb, vec3(60.)); if (strength > 0.) c += texture2D(glow, v).rgb * strength; if (shafts > 0.) c += texture2D(rays, v).rgb * shafts; gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(.2126, .7152, .0722)); g = mix(vec3(l), g, sat); g *= mix(shade, light, smoothstep(.05, .85, l)); g = mix(g, g * g * (3. - 2. * g), contrast); vec2 q = (v - .5) * 1.25; g *= 1. - vig * dot(q, q);
 g += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; gl_FragColor.rgb = g; }`, { map: main.texture, glow: mips[0].texture, rays: shaft.texture, strength: 0, shafts: 0, contrast: 0, sat: 1, vig: 0, shade: new THREE.Vector3(1, 1, 1), light: new THREE.Vector3(1, 1, 1) }, { toneMapped: true });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), last), flat = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  const run = (mat, from, to) => { quad.material = mat; if (from) { mat.uniforms.map.value = from.texture; mat.uniforms.px.value.set(1 / from.width, 1 / from.height); } renderer.setRenderTarget(to); renderer.render(flat, cam); };
  let strength = cfg.strength, look = { contrast: 0, sat: 1, vig: 0, shade: [1, 1, 1], light: [1, 1, 1], shafts: 0 }; const at = new THREE.Vector3(), ahead = new THREE.Vector3();
  return {
    on: true,
    size(w, h) { const r = renderer.getPixelRatio(); let x = Math.round(w * r), y = Math.round(h * r); main.setSize(x, y); for (const m of mips) { x = Math.max(1, x >> 1); y = Math.max(1, y >> 1); m.setSize(x, y); } shaft.setSize(mips[1].width, mips[1].height); },
    /** 색 보정과 빛줄기. shade·light 그늘과 밝은 곳에 곱하는 색, vig 가장자리 어두움 */
    grade(g) { look = { ...look, ...g }; },
    set(s) { strength = s; },
    lite() { this.on = false; main.samples = 2; main.dispose(); },
    draw(allow, sun, shine = 1) {
      const glow = this.on && allow, auto = renderer.autoClear, u = last.uniforms;
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      if (glow) {
        run(bright, main, mips[0]); for (let i = 1; i < mips.length; i++) run(down, mips[i - 1], mips[i]);
        renderer.autoClear = false; for (let i = mips.length - 1; i > 0; i--) run(up, mips[i], mips[i - 1]); renderer.autoClear = auto;
      }
      let ray = 0; if (glow && sun && look.shafts && shine) { camera.getWorldDirection(ahead); const f = ahead.dot(sun); if (f > 0.25) { at.copy(camera.position).addScaledVector(sun, 100).project(camera); const off = Math.max(Math.abs(at.x), Math.abs(at.y)); ray = look.shafts * shine * Math.min(1, Math.max(0, (1.7 - off) / 0.7)); if (ray > 0.01) { rays.uniforms.sun.value.set(at.x / 2 + 0.5, at.y / 2 + 0.5); run(rays, main, shaft); } else ray = 0; } }
      u.strength.value = glow ? strength : 0; u.shafts.value = ray; u.contrast.value = allow ? look.contrast : 0.12; u.sat.value = allow ? look.sat : 1; u.vig.value = allow ? look.vig : 0; u.shade.value.set(...(allow ? look.shade : [1, 1, 1])); u.light.value.set(...(allow ? look.light : [1, 1, 1])); run(last, null, null);
    },
  };
}
