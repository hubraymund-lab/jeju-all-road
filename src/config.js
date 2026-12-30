// 게임 수치는 전부 여기에 모은다. 느낌을 바꾸고 싶으면 이 파일만 고친다.
export const CONFIG = {
  player: {
    speed: 3.6,          // 앞으로 가는 속도 (m/s)
    sideSpeed: 2.2,      // 좌우로 움직이는 속도
    backSpeed: 1.6,
    slowFactor: 0.55,    // '천천히' 모드 배율
    crossSpeed: 2.4,     // 장벽을 지날 때 자동으로 가는 속도
    wheelRadius: 0.3,
    halfWidth: 3.0,      // 길 중심에서 좌우로 갈 수 있는 거리
  },
  camera: {
    fov: 52, height: 2.35, back: 4.9, lookAhead: 4.5, lookHeight: 1.0,
    follow: 4.5,         // 클수록 카메라가 빨리 따라온다
    shake: 0.012,        // 바닥 진동 크기 (m)
    tilt: 0.32,          // 경사로에서 수평선이 기우는 정도
    sway: 0.006,         // 옆으로 움직일 때 기우는 정도 (라디안)
    bump: 0.03,          // 이음매나 턱을 넘을 때 덜컹이는 크기 (m)
    gap: 0.35, near: 1.7, // 벽 앞에서 띄우는 거리, 주인공에게 다가가는 한계 (m)
  },
  score: { connectMe: 60, connectNext: 40 }, // 나의 길 + 다음 사람의 길 = 장면당 100
  barrierZ: -30,         // 장벽 위치
  triggerDistance: 3.2,  // 장벽 앞 몇 m에서 선택지를 띄우나
  endZ: -60,             // 장면이 끝나는 위치
  // 오후 → 노을. 챕터가 바뀔 때마다, 그리고 한 챕터 안에서도 앞으로 갈수록 조금씩 저문다.
  // file 하늘 사진 / imgElev 사진 속 해 높이 / elev·azim 게임 속 해의 높이·방향(0=정면, +는 오른쪽)
  // 해는 여행 내내 왼쪽 뒤에서 옆을 지나 정면 바다로 내려간다. 그림자도 이 값 하나로 함께 움직인다. flip은 사진 좌우 뒤집기
  // tintTop·tintLow 하늘 위쪽·지평선에 곱하는 색 / sun·power 햇빛 색·세기 / env 그늘을 채우는 하늘빛 세기
  time: [
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 48, azim: -136, flip: true, exposure: 1.0, sat: 0.92, tintTop: [0.92, 1.0, 1.06], tintLow: [1.0, 1.0, 1.0], sun: 0xfff1dc, power: 3.3, env: 0.85, fogNear: 40, fogFar: 420, top: 0x3f86c6, low: 0xcfe4ee },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 43, azim: -128, exposure: 1.0, sat: 0.9, tintTop: [0.95, 1.0, 1.02], tintLow: [1.03, 1.0, 0.95], sun: 0xffedd0, power: 3.3, env: 0.85, fogNear: 38, fogFar: 400, top: 0x4287c2, low: 0xd6e4e8 },
    { file: 'assets/sky/sky-2.jpg', imgElev: 38, elev: 36, azim: -120, flip: true, exposure: 0.95, sat: 1.25, tintTop: [0.98, 0.99, 0.98], tintLow: [1.12, 1.0, 0.84], sun: 0xffe6bd, power: 3.2, env: 0.85, fogNear: 36, fogFar: 380, top: 0x4a88bb, low: 0xe0e3de },
    { file: 'assets/sky/sky-2.jpg', imgElev: 38, elev: 28, azim: -112, exposure: 0.92, sat: 1.25, tintTop: [1.08, 0.96, 0.84], tintLow: [1.3, 0.99, 0.68], sun: 0xffdca6, power: 3.1, env: 0.85, fogNear: 34, fogFar: 360, top: 0x5288b2, low: 0xe9dfcf },
    { file: 'assets/sky/sky-3.jpg', imgElev: 8, elev: 19, azim: -102, exposure: 0.92, sat: 1.15, tintTop: [1.06, 0.94, 0.9], tintLow: [1.28, 0.98, 0.68], sun: 0xffcf92, power: 3.0, env: 0.8, fogNear: 34, fogFar: 340, top: 0x5a84a8, low: 0xf0d9be },
    { file: 'assets/sky/sky-3.jpg', imgElev: 8, elev: 15, azim: -70, exposure: 0.9, sat: 1.15, tintTop: [1.06, 0.92, 0.88], tintLow: [1.3, 0.94, 0.64], sun: 0xffc884, power: 2.8, env: 0.42, fogNear: 60, fogFar: 340, top: 0x5f7fa0, low: 0xf2d0ad },
    { file: 'assets/sky/sky-3.jpg', imgElev: 8, elev: 10, azim: -34, flip: true, exposure: 0.82, sat: 1.25, tintTop: [1.04, 0.84, 0.92], tintLow: [1.42, 0.86, 0.52], sun: 0xffa95c, power: 2.9, env: 0.75, fogNear: 30, fogFar: 300, bloom: 0.8, top: 0x5b6f97, low: 0xf4b98a },
    { file: 'assets/sky/sky-4.jpg', imgElev: 2.1, elev: 5.5, azim: 12, exposure: 0.5, sat: 1.2, tintTop: [1.06, 0.86, 0.86], tintLow: [1.5, 0.9, 0.5], sun: 0xffa862, power: 3.4, env: 1.15, fogNear: 60, fogFar: 1100, band: 1.6, bloom: 0.4, top: 0x4c5d8c, low: 0xf79d62 },
  ],
  // 느린 기기에서 한 칸씩 가볍게 한다. slowMs보다 느린 화면이 frames장 이어지면 다음 단계로.
  // 해상도를 끝까지 낮춰도 느리면 빛 번짐을 끄고 그림자를 작게(liteShadow) 만든다.
  quality: { ratios: [2, 1.5, 1.2, 1], slowMs: 26, frames: 75, liteShadow: 1024 },
  light: {
    exposure: 0.95,      // 필름 톤의 전체 밝기
    skyFill: 0.25,       // 땅에서 되비치는 빛
    shadowSize: 2048,    // 그림자 그림의 크기 (가까운 곳과 먼 곳 두 장)
    shadowFar: 75,       // 그림자가 보이는 거리 (m)
    shadowNear: 24, shadowBySize: 5, // 작은 물건은 이 거리(m)+크기x5 안에서만 그림자를 만든다. 큰 나무와 건물은 멀리서도 만든다
    shadowSoft: 2.2,     // 그림자 가장자리의 부드러움
    shadowBias: -0.00012, shadowNormalBias: 0.025,
    contact: 0.5,        // 물건이 땅에 닿는 곳의 그늘 진하기
    // 실내에서는 해 대신 천장 조명이 그림자를 만든다
    indoor: { elev: 72, azim: -25, color: 0xffeed6, power: 2.1, soft: 4.5 },
  },
  // 빛 번짐: threshold보다 밝은 곳만, cap까지만 번진다. 시간대 표의 bloom을 곱해 노을에서는 더 옅게 한다
  // 비가 막 그친 땅: reflect 비치는 세기, dark 젖은 곳의 어두움, mirrorSize 비친 그림의 크기(긴 쪽 픽셀), every 몇 장마다 새로 비출지
  wet: { reflect: 0.95, dark: 0.6, mirrorSize: 1100, every: 2 },
  bloom: { strength: 0.22, spread: 0.75, levels: 5, threshold: 1.05, cap: 1.4, samples: 4 },
  // 표선 바다 물놀이. start 물가에서 묻는 자리, deep 떠서 머무는 자리, depth 가장 깊은 곳(m), draft 휠체어가 잠기는 깊이, bob 물결에 까딱이는 정도, push 매니저가 미는 속도
  sea: {
    start: -53.4, deep: -65, depth: 0.95, draft: 0.56, bob: 0.03, push: 1.7,
    snorkel: { speed: 1.5, fast: 2.6, look: 0.75, side: 1.5 },                                        // 헤엄 속도(m/s), 바다 친구 앞에서는 look으로 느려진다
    surf: { from: -80, to: -60, speed: 2.4, side: 2.4, height: 0.95, wait: 3.2, reach: 1.15 },        // 파도를 타는 구간, 속도, 파도 높이(m), 첫 파도까지 기다리는 시간(초)
    photo: { z: -53.2, yaw: 2.86, sec: 3.6 },                                                       // 노을 사진을 찍는 자리와 방향, 찍은 사진을 크게 보여 주는 시간(초)
    under: { fog: 0x1c8296, near: 3, far: 24, sun: 0xd8fff0, power: 2.4, env: 0.3, fill: 1.5 }, glow: 1.3, // 물속 빛, 노을 사진에서 얼굴을 밝혀 주는 빛
  },
  // 놀이 요소. reach 감귤을 줍는 거리(m), see 미션 표시가 보이는 거리(m)
  play: {
    reach: 1.15, see: 26, toastSec: 4, stampSec: 2.6,
    gauge: { period: 4.4, slow: 1.9, zone: 0.4, grow: 0.25 }, // 표시가 한 번 오가는 시간(초), 천천히 배율, 칸 너비, 놓칠 때 넓어지는 양
    breath: 2.8, // 들숨과 날숨 하나의 길이(초)
  },
  drift: 0.5,            // 한 챕터 안에서 다음 시간대 쪽으로 얼마나 저무나 (0~1)
  indoorEnv: 0.34,       // 실내에 들어갔을 때 남는 하늘빛
  indoorBounce: 0.7,     // 실내 벽과 바닥이 되비추는 빛
};
