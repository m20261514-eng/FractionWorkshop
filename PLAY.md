# 수상한 분수 공방

[게임 열기](https://m20261514-eng.github.io/FractionWorkshop/)

미니게임에서 분수 문제를 풀면 재료를 하나씩 얻습니다. 의뢰에서 손님을 고르고 단서 세 가지를 읽은 뒤 솥에 서로 다른 재료를 넣어 보세요. 의뢰와 일치하면 재료 3개를 받습니다. 별도의 시간 제한은 없습니다.

- 터치나 마우스로 조작합니다. 키보드는 Tab과 Enter로 선택합니다. 리본은 화살표로도 자를 위치를 바꿉니다.
- 진행 기록은 현재 브라우저에 저장됩니다. 기기를 옮기기 전에 설정에서 파일을 내보내세요. 파일을 불러오면 현재 기록이 교체됩니다.
- 처음 접속할 때 온라인 상태로 모든 자료가 캐시에 저장되면 오프라인에서도 다시 열 수 있습니다. 사이트 데이터 삭제 시 캐시와 기록이 함께 지워질 수 있습니다.

## 개발 및 배포

Node.js 24와 npm으로 프로젝트 루트에서 실행합니다.

```sh
npm ci
npm run dev
npm test
npm run build
npm run e2e
npm run preview
```

브라우저 테스트에는 설치된 Chrome이 필요합니다. GitHub Pages의 배포 소스는 GitHub Actions로 설정합니다. main에 푸시하거나 Actions에서 Fraction Workshop Pages를 실행하면 테스트와 빌드 후 dist가 배포됩니다. 파일을 직접 더블클릭하지 말고 HTTP 서버로 실행하세요.

게임은 Vite, TypeScript, Phaser 3와 DOM을 사용합니다. 규칙 데이터는 data의 JSON에서 읽습니다. 동봉한 Galmuri11 Bold와 Pretendard Variable의 라이선스는 각 폰트 폴더에 있습니다. BGM은 제공된 bgm-main.m4a와 bgm-game.m4a를 사용합니다.
