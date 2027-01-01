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
    { file: 'assets/sky/sky-3.jpg', imgElev: 8, elev: 13, azim: -52, exposure: 0.95, sat: 1.15, tintTop: [0.98, 0.96, 0.94], tintLow: [1.26, 0.98, 0.72], sun: 0xffd49a, power: 3.1, env: 0.8, fogNear: 60, fogFar: 520, bloom: 0.8, top: 0x5a86a8, low: 0xf0d6b6 },
    { file: 'assets/sky/sky-3.jpg', imgElev: 8, elev: 10, azim: -34, flip: true, exposure: 0.82, sat: 1.25, tintTop: [1.04, 0.84, 0.92], tintLow: [1.42, 0.86, 0.52], sun: 0xffa95c, power: 2.9, env: 0.75, fogNear: 30, fogFar: 300, bloom: 0.8, top: 0x5b6f97, low: 0xf4b98a },
    { hold: true, file: 'assets/sky/sky-4.jpg', imgElev: 2.1, elev: 8, azim: 16, exposure: 0.42, sat: 1.05, tintTop: [0.96, 0.95, 1.02], tintLow: [1.3, 0.94, 0.66], sun: 0xffb876, power: 3.5, env: 1.35, fogNear: 60, fogFar: 1100, band: 1.6, bloom: 0.5, top: 0x4c5d8c, low: 0xf79d62 },
    // 삼달다방: 별이 뜬 밤. 달빛은 옅고 푸르게, 나머지는 전구와 모닥불이 맡는다
    { hold: true, file: 'assets/sky/sky-2.jpg', imgElev: 38, elev: 40, azim: -28, exposure: 0.5, sat: 0.7, tintTop: [0.035, 0.06, 0.15], tintLow: [0.1, 0.13, 0.27], sun: 0x9db6ff, power: 0.75, env: 0.4, fogNear: 30, fogFar: 420, bloom: 0.95, top: 0x0b1430, low: 0x222c4c },
    // 모두의 비행기: 맑은 아침. 구름 위까지 보이게 안개를 멀리 둔다
    { hold: true, file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 27, azim: -96, exposure: 0.98, sat: 1.0, tintTop: [0.9, 1.0, 1.08], tintLow: [1.08, 1.0, 0.92], sun: 0xffeccc, power: 3.2, env: 0.85, fogNear: 110, fogFar: 1500, top: 0x3c84c6, low: 0xd6e6ee },
    // 관광지: 성산일출봉, 정방폭포, 만장굴, 별과 하늘 박물관, 놀이동산, 워터파크. 렌트카로 도는 한낮
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 40, azim: -118, flip: true, exposure: 1.0, sat: 0.95, tintTop: [0.92, 1.0, 1.06], tintLow: [1.0, 1.0, 1.0], sun: 0xfff0d6, power: 3.3, env: 0.85, fogNear: 90, fogFar: 1500, top: 0x3f86c6, low: 0xcfe4ee },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 46, azim: 128, exposure: 1.0, sat: 0.92, tintTop: [0.94, 1.0, 1.04], tintLow: [1.02, 1.0, 0.97], sun: 0xfff0d8, power: 3.3, env: 0.85, fogNear: 50, fogFar: 600, top: 0x4287c2, low: 0xd6e4e8 },
    { file: 'assets/sky/sky-2.jpg', imgElev: 38, elev: 40, azim: -122, exposure: 0.95, sat: 1.15, tintTop: [0.98, 0.99, 0.98], tintLow: [1.1, 1.0, 0.86], sun: 0xffeac6, power: 3.2, env: 0.85, fogNear: 40, fogFar: 400, top: 0x4a88bb, low: 0xe0e3de },
    { file: 'assets/sky/sky-2.jpg', imgElev: 38, elev: 36, azim: -120, flip: true, exposure: 0.95, sat: 1.2, tintTop: [1.0, 0.98, 0.94], tintLow: [1.16, 1.0, 0.8], sun: 0xffe6bd, power: 3.2, env: 0.85, fogNear: 38, fogFar: 380, top: 0x4a88bb, low: 0xe0e3de },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 38, azim: -128, exposure: 1.0, sat: 1.0, tintTop: [0.95, 1.0, 1.04], tintLow: [1.04, 1.0, 0.94], sun: 0xffedcc, power: 3.3, env: 0.85, fogNear: 60, fogFar: 700, top: 0x4287c2, low: 0xd6e4e8 },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 48, azim: -132, flip: true, exposure: 1.02, sat: 1.0, tintTop: [0.92, 1.0, 1.06], tintLow: [1.0, 1.0, 1.0], sun: 0xfff1dc, power: 3.35, env: 0.88, fogNear: 60, fogFar: 700, top: 0x3f86c6, low: 0xcfe4ee },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 36, azim: -62, exposure: 1.0, sat: 1.0, tintTop: [0.92, 1.0, 1.06], tintLow: [1.02, 1.0, 0.97], sun: 0xfff0d6, power: 3.3, env: 0.9, fogNear: 120, fogFar: 1700, top: 0x3f86c6, low: 0xcfe4ee },
    { file: 'assets/sky/sky-1.jpg', imgElev: 48, elev: 30, azim: -48, exposure: 1.0, sat: 1.0, tintTop: [0.92, 1.0, 1.06], tintLow: [1.06, 1.0, 0.92], sun: 0xfff0d6, power: 3.3, env: 0.9, fogNear: 120, fogFar: 1700, top: 0x3f86c6, low: 0xcfe4ee },
  ],
  // 공기와 색. mist 땅에 깔리는 안개의 짙기, high 안개 높이(m), glow 해 쪽 안개가 물드는 정도, shafts 빛줄기, shade·light 그늘과 밝은 곳의 색, contrast·sat 대비와 채도, vig 가장자리 어두움. 시간대 표와 순서가 같다
  look: [
    { mist: 0.0012, high: 5, glow: 0.35, shafts: 0, shade: [0.95, 0.99, 1.06], light: [1.02, 1.0, 0.98], contrast: 0.16, sat: 1.06, vig: 0.14 },
    { mist: 0.0014, high: 5, glow: 0.35, shafts: 0, shade: [0.95, 0.99, 1.06], light: [1.02, 1.0, 0.98], contrast: 0.16, sat: 1.06, vig: 0.14 },
    { mist: 0.0022, high: 4, glow: 0.4, shafts: 0, shade: [0.94, 0.99, 1.05], light: [1.04, 1.0, 0.95], contrast: 0.17, sat: 1.08, vig: 0.15 },
    { mist: 0.0022, high: 4, glow: 0.4, shafts: 0, shade: [0.94, 0.98, 1.06], light: [1.04, 1.0, 0.94], contrast: 0.17, sat: 1.06, vig: 0.15 },
    { mist: 0.002, high: 4, glow: 0.4, shafts: 0, shade: [0.95, 0.98, 1.05], light: [1.04, 1.0, 0.94], contrast: 0.15, sat: 1.05, vig: 0.17 },
    { mist: 0.002, high: 4, glow: 0.4, shafts: 0.2, shade: [0.95, 0.98, 1.05], light: [1.04, 1.0, 0.94], contrast: 0.14, sat: 1.05, vig: 0.18 },
    { mist: 0.003, high: 5, glow: 0.55, shafts: 0.35, shade: [0.92, 0.98, 1.08], light: [1.05, 1.0, 0.93], contrast: 0.17, sat: 1.06, vig: 0.15 },
    { mist: 0.0042, high: 4, glow: 0.6, shafts: 0.45, shade: [0.92, 0.95, 1.12], light: [1.06, 1.0, 0.92], contrast: 0.17, sat: 1.06, vig: 0.2 },
    { mist: 0.0012, high: 6, glow: 0.3, shafts: 0.32, shade: [0.9, 0.97, 1.1], light: [1.04, 1.0, 0.95], contrast: 0.18, sat: 1.1, vig: 0.16 },
    { mist: 0.0016, high: 4, glow: 0.2, shafts: 0, shade: [0.86, 0.95, 1.18], light: [1.05, 1.0, 0.92], contrast: 0.16, sat: 1.08, vig: 0.24 },
    { mist: 0.0006, high: 9, glow: 0.35, shafts: 0, shade: [0.94, 0.99, 1.07], light: [1.04, 1.0, 0.95], contrast: 0.16, sat: 1.1, vig: 0.15 },
    { mist: 0.0007, high: 14, glow: 0.35, shafts: 0, shade: [0.94, 0.99, 1.07], light: [1.03, 1.0, 0.96], contrast: 0.17, sat: 1.1, vig: 0.14 },
    { mist: 0.0022, high: 9, glow: 0.45, shafts: 0.2, shade: [0.92, 0.99, 1.06], light: [1.03, 1.0, 0.96], contrast: 0.17, sat: 1.1, vig: 0.16 },
    { mist: 0.0016, high: 5, glow: 0.35, shafts: 0, shade: [0.95, 0.98, 1.05], light: [1.04, 1.0, 0.95], contrast: 0.15, sat: 1.05, vig: 0.24 },
    { mist: 0.0014, high: 5, glow: 0.35, shafts: 0, shade: [0.94, 0.98, 1.08], light: [1.03, 1.0, 0.96], contrast: 0.15, sat: 1.08, vig: 0.2 },
    { mist: 0.0012, high: 6, glow: 0.35, shafts: 0, shade: [0.95, 0.99, 1.06], light: [1.03, 1.0, 0.96], contrast: 0.17, sat: 1.12, vig: 0.14 },
    { mist: 0.0012, high: 6, glow: 0.35, shafts: 0, shade: [0.94, 1.0, 1.06], light: [1.03, 1.0, 0.97], contrast: 0.17, sat: 1.12, vig: 0.14 },
    { mist: 0.0006, high: 8, glow: 0.35, shafts: 0, shade: [0.94, 0.99, 1.07], light: [1.03, 1.0, 0.96], contrast: 0.17, sat: 1.12, vig: 0.14 },
    { mist: 0.0006, high: 8, glow: 0.35, shafts: 0, shade: [0.94, 0.99, 1.07], light: [1.03, 1.0, 0.96], contrast: 0.17, sat: 1.12, vig: 0.14 },
  ],
  scatter: { full: 1, small: 0.45, lite: 0.35 }, // 풀·자갈·조개 개수 배율: 보통, 작은 화면, 느린 기기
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
  // 놀이. cost 참가 감귤, again 다시 이겼을 때 받는 감귤, parts 부품 한 개가 바꾸는 정도(바퀴 빠르기, 덜컹임, 옆 움직임, 감귤 줍는 거리 m), max 한 자리에 달 수 있는 개수
  games: { cost: 2, again: 3, max: 3, parts: { wheel: 0.06, seat: 0.22, grip: 0.12, magnet: 0.45 } },
  // 축제 공연. seat 앞자리(z), talk 진행자 한마디(초), cut 카메라를 바꾸는 간격(초), cams [시작 자리, 끝 자리, 시작 시선, 끝 시선]
  show: { seat: -62.6, talk: 4.6, volume: 0.9, cams: [
    [[1.5, 2.15, -61.2], [0.9, 1.7, -62.0], [0.5, 1.75, -70], [0.3, 1.6, -70]], [[-0.9, 1.75, -60.4], [0.9, 1.7, -60.4], [0, 1.95, -70], [0, 1.95, -70]],
    [[-2.6, 1.15, -65.4], [0.6, 1.1, -65.2], [-1.4, 0.95, -69], [0.9, 0.95, -69]], [[-6.2, 1.5, -65.6], [-5.4, 1.35, -66.4], [-3.2, 0.95, -69.6], [-2.6, 0.95, -69.6]],
    [[0, 3.4, -58.4], [0, 2.7, -60.6], [0, 2, -70], [0, 2.1, -70]], [[3.4, 1.2, -65.6], [2.4, 1.15, -65.9], [1.5, 1, -69.4], [0.8, 1, -69.4]],
    [[0.75, 1.42, -65.7], [-0.35, 1.36, -65.9], [0.05, 1.12, -68.1], [-0.05, 1.12, -68.1]] ] },
  sea: {
    start: -53.4, deep: -65, depth: 0.95, draft: 0.56, bob: 0.03, push: 1.7,
    // 스노클링. swim 헤엄 속도(m/s), drift 가만히 있을 때 물살, turn 도는 속도, dive 내려가는 속도, rise 저절로 떠오르는 속도, breath 물속에 머무는 시간(초), pick 쓰레기를 줍는 거리, prize 쓰레기를 다 주웠을 때 받는 감귤
    snorkel: { swim: 2.3, drift: 0.35, turn: 1.25, dive: 1.25, rise: 0.42, breath: 22, pick: 1.35, prize: 4 },
    // 서핑. from~to 파도를 타는 구간, side 옆으로 미끄러지는 속도, lane 옆으로 갈 수 있는 폭, slide 앞뒤로 움직이는 폭(m), reach 윤슬을 줍는 거리, spin 한 바퀴 도는 시간(초)
    surf: { from: -100, to: -61.4, side: 4.6, lane: 8, slide: 1.5, wait: 3, reach: 1.2, spin: 0.95, waves: { calm: { speed: 2.3, height: 0.62 }, big: { speed: 3.3, height: 1.15 } } },
    photo: { z: -53.2, yaw: 2.86, sec: 3.6 },                                                       // 노을 사진을 찍는 자리와 방향, 찍은 사진을 크게 보여 주는 시간(초)
    under: { fog: 0x1c8296, near: 2, far: 30, sun: 0xe6fff2, power: 2.7, env: 0.34, fill: 1.35, look: { shafts: 0, shade: [0.92, 1.0, 1.06], light: [1.0, 1.02, 1.0], contrast: 0.2, sat: 1.12, vig: 0.26 } }, glow: 1.3, // 물속 빛, 노을 사진에서 얼굴을 밝혀 주는 빛
  },
  // 배리어프리 마라톤. start 출발을 묻는 자리(z), len 코스 길이(m, 5km를 줄인 길), speed 기본 속도, side 옆으로 움직이는 속도, lane 길 가운데에서 갈 수 있는 폭
  // hold 앞으로를 누르고 있을 때 더 붙는 속도, rise·fall 다 붙고 다 빠지는 데 걸리는 시간(초), push 한 번 밀 때 붙는 속도, pad 순풍 발판, wind 신바람(속도와 이어지는 시간), head 맞바람 구간에서 느려지는 비율, gain 신바람이 차는 양(1이면 가득)
  race: { mates: { speed: [10.3, 7.4, 8.8, 9.6, 8.1, 6.9], hill: 0.8, ahead: 13, behind: 13 }, start: -41.5, line: -46, len: 430, speed: 6.4, side: 3.6, lane: 3, hold: 4, rise: 1.6, fall: 1.1, push: 1.6, pad: [3.6, 1.8], wind: [5, 4.5], head: 0.62, gain: { fruit: 0.09, five: 0.16, push: 0.02, hold: 0.05, together: 0.1 }, need: { fruit: 12, five: 5, together: 4, draft: 3, sprint: 8 }, fruitEach: 1, starBonus: 1 },
  // 제주시내 달리기. len 코스 길이(m), speed 기본 속도(m/s), pull 당기고 있을 때, push 밀었을 때, turbo [더 붙는 속도, 초], pad 순풍 발판, side 옆으로 움직이는 속도, lane 갈 수 있는 폭, curve 굽은 길에서 밀리는 정도
  // jump 뛰어오르는 힘, fall 떨어지는 빠르기, gain 터보가 차는 양(1이면 가득), need 별을 받는 횟수
  ride: { len: 1400, speed: 19, pull: 26, push: 10, turbo: [12, 2.6], pad: [8, 1.5], side: 7.5, lane: 5, curve: 0.2, jump: 6.4, fall: 11, gain: { fruit: 0.1, draft: 0.22, pass: 0.2, hold: 0.012 }, need: { fruit: 20, turbo: 3, jump: 2, pass: 3, draft: 3 }, fruitEach: 1, starBonus: 1 },
  // 관광지. gift 즐기고 나서 받는 감귤 / push 오르막에서 한 번 밀 때 가는 거리(m), roll 되밀리는 빠르기(m/s) / stuck 바퀴를 빼는 데 좌우로 흔드는 횟수 / wait 기다리는 동안 1초에 흐르는 시간(분)
  tour: { gift: 3, climb: { push: 0.34, roll: 0.42 }, stuck: 5, wait: 3.4, turn: 1.1 },
  // 마라톤 시상. fruit 등수마다 받는 감귤(1등부터), rest 그 뒤 등수가 받는 감귤
  prize: { fruit: [10, 8, 6], rest: 5, names: ['금메달', '은메달', '동메달', '바닷바람상', '발맞춤상', '꾸준함상', '끝까지상'], cheer: '응원상', call: 2.1, roll: 2.2, hang: 2.6 },
  // 놀이 요소. reach 감귤을 줍는 거리(m), see 미션 표시가 보이는 거리(m)
  // 폰 전용 화면: 짧은 쪽이 이 폭(px)보다 작고 손가락으로 쓰면 켠다. 자막은 read + 글자 수 × readChar초 뒤에 걷히고, 미션은 mission초 동안 펼친다('천천히'는 1.7배)
  phone: { under: 600, read: 2.6, readChar: 0.1, mission: 6 },
  // 사람 사이를 지나기 (m, m/s). half: 휠체어 반폭에 사람 몸을 더한 너비, front·back: 앞뒤로 비워 두는 길이, ahead: 그보다 이만큼 앞에서부터 비켜서기 시작, pass: 달리기에서 뒤따라 앞지르는 선수가 미리 비켜서는 길이
  crowd: { half: 0.62, touch: 0.48, front: 0.9, back: 0.62, pass: 1.1, ahead: 1.5, step: 3.4, hurry: 3.2, home: 0.8, slide: 2.4, modes: ['drive', 'dialog', 'cross', 'arrive', 'tour', 'race', 'finale'] },
  play: {
    soon: 8, passed: 2.5, notedSec: 6, // 미션 설명을 펼치는 거리, 지나쳤다고 보는 거리(m), 제안 카드를 보여 주는 시간(초)
    reach: 1.15, see: 26, toastSec: 4, stampSec: 2.6,
    gauge: { period: 4.4, slow: 1.9, zone: 0.4, grow: 0.25 }, // 표시가 한 번 오가는 시간(초), 천천히 배율, 칸 너비, 놓칠 때 넓어지는 양
    breath: 2.8, // 들숨과 날숨 하나의 길이(초)
  },
  drift: 0.5,            // 한 챕터 안에서 다음 시간대 쪽으로 얼마나 저무나 (0~1)
  indoorEnv: 0.34,       // 실내에 들어갔을 때 남는 하늘빛
  indoorBounce: 0.7,     // 실내 벽과 바닥이 되비추는 빛
};
