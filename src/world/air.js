import * as THREE from 'three';

// 공기. 땅 가까이 깔리는 옅은 안개와, 해 쪽을 볼 때 안개가 햇빛에 물드는 모습(볼류메트릭 라이트)을 모든 재질의 안개에 더한다.
// 값은 한곳에 두고 모든 재질이 함께 본다. 복사되지 않게 three의 색·벡터가 아닌 보통 객체로 둔다.
export const AIR = { sun: { x: 0, y: 1, z: 0 }, glow: { x: 0, y: 0, z: 0 }, mist: { x: 0, y: 3, z: 12 } }; // mist: 짙기, 높이(m), 안개가 시작되는 거리(m)
const uniforms = { airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airMist: { value: AIR.mist } };
for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms.fogColor) Object.assign(THREE.ShaderLib[k].uniforms, uniforms);
const S = THREE.ShaderChunk;
S.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vAir;\n#endif';
S.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vAir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
S.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor, airSun, airGlow, airMist; uniform float fogNear, fogFar; varying float vFogDepth; varying vec3 vAir;\n#endif';
S.fog_fragment = `#ifdef USE_FOG
{ float fogFactor = smoothstep(fogNear, fogFar, vFogDepth), far = max(length(vAir) - airMist.z, 0.), k = vAir.y / airMist.y, low = exp(-max(cameraPosition.y, 0.) / airMist.y);
  float air = abs(k) > .001 ? (1. - exp(-k)) / k : 1.; fogFactor = 1. - (1. - fogFactor) * exp(-airMist.x * low * min(air, 6.) * far);
  float toSun = max(dot(normalize(vAir), airSun), 0.); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + airGlow * (pow(toSun, 6.) * .5 + pow(toSun, 40.)), fogFactor); }
#endif`;
const set = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; };
export function setAir({ dir, color, glow = 0, mist = 0, high = 3, from = 12 }) { if (dir) set(AIR.sun, dir.x, dir.y, dir.z); if (color) set(AIR.glow, color.r * glow, color.g * glow, color.b * glow); set(AIR.mist, mist, high, from); }
