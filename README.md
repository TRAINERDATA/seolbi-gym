# 설비보전기사 필기 GYM

설비보전기사 필기 학습 웹앱입니다. 문제은행 600문항(4과목 × 150, 개념·계산·도면), 이론 노트, 간격 반복 복습, 실전 모의고사, 기록 백업을 한 파일(`index.html`)에 담았습니다.

- 배포: GitHub Pages (main 브랜치 루트의 `index.html`)
- 기록 저장: 브라우저 localStorage 키 `seolbi-gym-v1` (데이터 버전 2, 옛 버전 1 기록은 열 때 자동 변환)

## 고치는 방법

`index.html`은 `src/` 조각을 합쳐 만든 결과물입니다. 직접 고치지 말고 `src/`를 고친 뒤 다시 만드세요.

```
node tools/gencalc.mjs   # src/calc.mjs(계산식) → src/qcalc.js
node tools/build.mjs     # src/* → index.html
node tools/validate.mjs  # 문제은행 검산 (문항 수, 중복, 계산 정답, 정답 위치, 보기 길이)
```

| 파일 | 내용 |
|---|---|
| `src/q0~q3.js`, `src/why01.js`, `src/why23.js` | 처음 200문항과 오답 보기별 이유 |
| `src/qn0~qn3.js` | 추가 개념 문항 |
| `src/calc.mjs` | 계산 문항 원본. 정답과 오답을 식으로 적음 |
| `src/qfig.js` | 인라인 SVG 도면 문항 |
| `src/theory.js`, `terms.js`, `figs.js`, `photos.js` | 이론 노트, 용어, 그림, 사진 |
| `src/app.js`, `src/head.html` | 앱 로직과 화면 스타일 |

문제는 공개된 출제기준과 자주 나오는 기출 유형을 바탕으로 새로 쓴 것이며, 기출 원문을 옮기지 않았습니다.
