import * as THREE from 'three';

// 밝은 빛(해, 줄등, 물비늘)만 옅게 번지게 한 뒤 필름 톤으로 마무리한다.
// 큰 그림은 한 장만 쓰고, 번짐은 절반 크기부터 네 번 줄였다가 다시 키우며 만든다.
const vertexShader = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), ...extra });

export function createPost(renderer, scene, camera, cfg) {
  renderer.info.autoReset = false;
  const direct = { on: true, size() {}, set() {}, lite() {}, draw() { renderer.render(scene, camera); } };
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
  const last = pass('uniform sampler2D map, glow; uniform float strength; varying vec2 v; void main(){ vec3 c = min(texture2D(map, v).rgb, vec3(60.)); if (strength > 0.) c += texture2D(glow, v).rgb * strength; gl_FragColor = vec4(c, 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }', { map: main.texture, glow: mips[0].texture, strength: 0 }, { toneMapped: true });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), last), flat = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  const run = (mat, from, to) => { quad.material = mat; if (from) { mat.uniforms.map.value = from.texture; mat.uniforms.px.value.set(1 / from.width, 1 / from.height); } renderer.setRenderTarget(to); renderer.render(flat, cam); };
  let strength = cfg.strength;
  return {
    on: true,
    size(w, h) { const r = renderer.getPixelRatio(); let x = Math.round(w * r), y = Math.round(h * r); main.setSize(x, y); for (const m of mips) { x = Math.max(1, x >> 1); y = Math.max(1, y >> 1); m.setSize(x, y); } },
    set(s) { strength = s; },
    lite() { this.on = false; main.samples = 2; main.dispose(); },
    draw(allow) {
      const glow = this.on && allow, auto = renderer.autoClear;
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      if (glow) {
        run(bright, main, mips[0]); for (let i = 1; i < mips.length; i++) run(down, mips[i - 1], mips[i]);
        renderer.autoClear = false; for (let i = mips.length - 1; i > 0; i--) run(up, mips[i], mips[i - 1]); renderer.autoClear = auto;
      }
      last.uniforms.strength.value = glow ? strength : 0; run(last, null, null);
    },
  };
}
