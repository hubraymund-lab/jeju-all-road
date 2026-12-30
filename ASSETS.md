# 에셋 기록

게임에 넣은 외부 자료와 생성 이미지는 모두 여기에 적는다. 적지 않은 자료는 넣지 않는다.

## 외부 자료

| 파일 | 출처 | 라이선스 | 받은 날짜 |
|---|---|---|---|
| vendor/three/three.module.js, three.core.js (0.188.0) | https://www.npmjs.com/package/three | MIT (vendor/three/LICENSE) | 2026-12-30 |
| vendor/three/addons/lights/SunLight.js, SunLightShadow.js (0.188.0) | https://www.npmjs.com/package/three | MIT (vendor/three/LICENSE) | 2026-12-30 |
| assets/sky/sky-1.jpg | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 | 2026-12-30 |
| assets/sky/sky-2.jpg | https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky | CC0 | 2026-12-30 |
| assets/sky/sky-3.jpg | https://polyhaven.com/a/kloppenheim_06_puresky | CC0 | 2026-12-30 |
| assets/sky/sky-4.jpg | https://polyhaven.com/a/belfast_sunset_puresky | CC0 | 2026-12-30 |
| assets/ground/asphalt-color.webp, asphalt-bump.webp | https://ambientcg.com/view?id=Asphalt031 | CC0 | 2026-12-30 |
| assets/ground/paving-color.webp, paving-bump.webp | https://ambientcg.com/view?id=PavingStones128 | CC0 | 2026-12-30 |
| assets/ground/sand-color.webp, sand-bump.webp | https://ambientcg.com/view?id=Ground093C | CC0 | 2026-12-30 |
| assets/ground/deck-color.webp, deck-bump.webp | https://ambientcg.com/view?id=Planks033B | CC0 | 2026-12-30 |
| assets/ground/wood-color.webp, wood-bump.webp | https://ambientcg.com/view?id=WoodFloor040 | CC0 | 2026-12-30 |
| assets/ground/grass-color.webp, grass-bump.webp | https://ambientcg.com/view?id=Grass004 | CC0 | 2026-12-30 |
| assets/ground/gravel-color.webp, gravel-bump.webp | https://ambientcg.com/view?id=Gravel022 | CC0 | 2026-12-30 |
| assets/ground/basalt-color.webp, basalt-bump.webp | https://ambientcg.com/view?id=Rock050 | CC0 | 2026-12-30 |
| assets/photo/beach-chair.jpg | 제작자가 제공한 사진(구글 드라이브). 사람은 찍혀 있지 않다 | 제작자 제공, 이 게임에서만 사용 | 2026-12-30 |

하늘 네 장은 Poly Haven의 4K HDRI를 `tools/make-sky.py`로 줄인 것이다(합계 76MB → 0.8MB).
어느 도시의 하늘인지는 파일 이름과 관계없이 제주의 하늘처럼 색을 맞춰 썼다.

바닥 질감 여덟 가지는 ambientCG의 1K 묶음을 `tools/make-surface.py`로 줄인 것이다(합계 62MB → 1.6MB).
color는 색, bump는 요철 방향과 거칠기를 한 장에 담은 그림이다. 보도블록은 밝고 어두운 차이를 반으로 줄였다.
쓴 곳: asphalt(차도, 주차장), paving(보도블록), sand(해변 모래), deck(해변 데크), wood(전시실 마루, 나무 상자), grass(풀밭), gravel(축제장 자갈길), basalt(돌담, 돌하르방, 박물관 벽, 해녀탈의장).

assets/photo/beach-chair.jpg는 실제 해변용 휠체어 사진을 잘라 줄인 것이다. 쓴 곳: 표선 해변의 사진 안내판과 '해변용 휠체어 사진 보기' 창. 게임 속 해변용 휠체어 모델도 이 사진을 보고 코드로 만들었다.

assets/share.jpg는 게임 화면을 찍은 공유용 그림이다(2026-12-30).

바닷속 풍경, 물고기, 거북, 서핑보드, 구명조끼, 서비스센터 천막도 코드로 만들었다.
그 밖의 모델·점자블록·매트·물웅덩이 모양·물거품·그림·표지판, 축제 부스 물건, 감귤은 모두 코드로 그린 것이고, 효과음도 코드로 만든다(소리 파일 없음).

## 생성 이미지 (안티그라비티)

| 파일 | 도구 | 날짜 | 프롬프트 | 쓴 곳 |
|---|---|---|---|---|
| 아직 없음 | | | | |
