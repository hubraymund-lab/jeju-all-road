import * as THREE from 'three';

// 하늘 사진 한 장에서 보이는 하늘, 안개 색, 물체를 감싸는 빛까지 모두 뽑아낸다.
// 그래서 하늘 색을 바꾸면 안개와 그늘의 색도 함께 바뀐다.
const BELOW = 6;            // 그림에 담긴 지평선 아래 각도
const files = new Map();
const rad = THREE.MathUtils.degToRad;

const vertexShader = 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const fragmentShader = `
uniform sampler2D map; uniform float ready, sunAz, sunElev, imgElev, exposure, sat, forEnv, band, flip;
uniform vec3 tintTop, tintLow, haze, plainTop, sunCol; varying vec3 v;
void main(){
  vec3 n = normalize(v); float elev = degrees(asin(clamp(n.y,-1.,1.)));
  float e = elev < sunElev ? elev * (elev > 0. ? imgElev / sunElev : 1.) : imgElev + (elev - sunElev) * (90. - imgElev) / (90. - sunElev);
  float az = (atan(n.x, -n.z) - sunAz) * flip;
  vec2 uv = vec2(fract(.5 + az / 6.2831853), 1. - (90. - max(e, -${BELOW}. + .3)) / ${90 + BELOW}.);
  vec3 s = pow(texture2D(map, uv).rgb, vec3(2.2)); s = s / (1. - min(s, .97));
  vec3 c = mix(mix(haze, plainTop, pow(clamp(n.y,0.,1.), .5)), s, ready);
  if (ready > .5) {
    c = mix(vec3(dot(c, vec3(.2126,.7152,.0722))), c, sat);
    c *= mix(tintLow, tintTop, smoothstep(-2., 38., elev)) * exposure;
  }
  vec3 dir = vec3(sin(sunAz)*cos(radians(sunElev)), sin(radians(sunElev)), -cos(sunAz)*cos(radians(sunElev)));
  float d = max(dot(n, dir), 0.); c += sunCol * (pow(d, 60.) * .16 + pow(d, 8.) * .06);
  // 땅과 하늘이 만나는 선이 안개 속에서 풀리도록 지평선을 안개 색으로 잇는다
  c = mix(c, haze, 1. - smoothstep(-.3, band, elev));
  if (forEnv > .5) c = elev < 0. ? haze * .42 : min(c, vec3(6.));
  gl_FragColor = vec4(c, 1.);
  if (forEnv < .5) {
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
}`;

function decode(img) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 96;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 360, 96);
  return g.getImageData(0, 0, 360, 96).data;
}
export function preloadSky(url) {
  if (!files.has(url)) files.set(url, new THREE.TextureLoader().loadAsync(url).then((t) => {
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping;
    return { t, px: decode(t.image) };
  }).catch(() => { files.delete(url); return null; })); // 그림을 못 받아도 색만으로 하늘을 그린다
  return files.get(url);
}

export function createSky(renderer, scene) {
  const uniforms = Object.fromEntries(Object.entries({ map: null, ready: 0, sunAz: 0, sunElev: 45, imgElev: 45, exposure: 1, sat: 1, forEnv: 0, band: 5.5, flip: 1, tintTop: new THREE.Color(), tintLow: new THREE.Color(), haze: new THREE.Color(), plainTop: new THREE.Color(), sunCol: new THREE.Color() }).map(([k, value]) => [k, { value }]));
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms, vertexShader, fragmentShader });
  const geo = new THREE.SphereGeometry(500, 64, 40), dome = new THREE.Mesh(geo, mat); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(geo, mat));
  const pmrem = new THREE.PMREMGenerator(renderer); let env = null, data = null, token = 0;

  // 카메라가 주로 보는 앞쪽(±40도) 지평선 바로 위의 평균 색 = 안개 색
  function horizon(T, out) {
    if (!data) return out.set(T.low);
    let r = 0, g = 0, b = 0, n = 0;
    for (let a = -40; a <= 40; a += 2) for (let e = 2; e <= 7; e++) {
      const x = ((180 + (a - T.azim) * (T.flip ? -1 : 1)) % 360 + 360) % 360, k = ((90 - e) * 360 + x) * 4, f = (v) => { const s = Math.min(0.97, (v / 255) ** 2.2); return Math.min(s / (1 - s), 1.6); };
      r += f(data.px[k]); g += f(data.px[k + 1]); b += f(data.px[k + 2]); n++;
    }
    r /= n; g /= n; b /= n; const y = 0.2126 * r + 0.7152 * g + 0.0722 * b, m = (v) => (y + (v - y) * T.sat) * T.exposure;
    return out.setRGB(m(r), m(g), m(b)).multiply(uniforms.tintLow.value);
  }
  const A = new THREE.Color();
  /** T: 장면의 시간대 값. rebuild가 참이면 물체를 감싸는 빛도 다시 만든다. */
  function apply(T, rebuild) {
    const u = uniforms; u.sunAz.value = rad(T.azim); u.sunElev.value = T.elev; u.imgElev.value = T.imgElev; u.exposure.value = T.exposure; u.sat.value = T.sat; u.band.value = T.band || 5.5; u.flip.value = T.flip ? -1 : 1;
    u.tintTop.value.setRGB(...T.tintTop); u.tintLow.value.setRGB(...T.tintLow); u.plainTop.value.set(T.top); u.sunCol.value.set(T.sun);
    horizon(T, u.haze.value); scene.fog.color.copy(u.haze.value); scene.fog.near = T.fogNear; scene.fog.far = T.fogFar;
    if (rebuild) { u.forEnv.value = 1; const next = pmrem.fromScene(envScene, 0, 1, 1000); u.forEnv.value = 0; env?.dispose(); env = next; scene.environment = env.texture; }
  }
  return {
    dome, uniforms, apply, haze: uniforms.haze.value,
    async use(T) { const my = ++token, d = await preloadSky(T.file); if (my !== token) return false; data = d; uniforms.map.value = d?.t || null; uniforms.ready.value = d ? 1 : 0; apply(T, true); return true; },
  };
}
