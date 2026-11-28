# 함께 만드는 방법

처음 기여하는 분도 10분이면 메뉴 하나를 추가할 수 있도록 구성했습니다.

## 1. 준비

```bash
git clone https://github.com/bin7335/first-time-boss.git
cd first-time-boss
npm install
npm run dev
```

## 2. 가장 쉬운 기여: 데이터 파일 1개 추가

`src/data/` 아래는 **1파일 = 1항목**입니다. 폴더에 파일을 추가하면 자동으로 게임에 들어가고, 다른 파일은 고칠 필요가 없어요(그래서 서로 충돌이 나지 않습니다).

| 폴더 | 내용 | 타입 (`src/engine/types.ts`) |
|---|---|---|
| `menus/` | 메뉴 | `MenuDef` |
| `ingredients/` | 재료 | `IngredientDef` |
| `employees/` | 동물 직원 | `EmployeeDef` |
| `furniture/` | 가구 | `FurnitureDef` |
| `events/` | 분기 사건 | `EventDef` |
| `badges/` | 뱃지 | `BadgeDef` |
| `aiTools/` | AI 도구 | `AiToolDef` |

예: 새 메뉴 `src/data/menus/yuja-tea.ts`

```ts
import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'yuja-tea', // 파일 이름과 같게, 영어 소문자와 하이픈만
  name: '유자차',
  emoji: '🍋',
  kind: 'drink',
  price: 0.5, // 만원 단위
  recipe: { fruit: 1 }, // 재료 id: 필요한 양
  appeal: 8,
  seasonAppeal: { winter: 1.4 },
  unlockOrder: 3, // 0 = 처음부터, 1 이상 = 신메뉴 개발 순서
}

export default item
```

- `id`가 겹치면 실행할 때 바로 오류로 알려 줍니다.
- 데이터를 추가하면 장사 결과가 달라져 `npm test`의 결과 고정 테스트가 실패할 수 있어요. 정상이에요. `npm run golden`으로 기록을 새로 만들어 함께 올려 주세요(3번 참고).
- 3D 모양이 필요한 가구는 `src/engine/scene/FurnitureMesh.tsx`에 모양도 함께 추가해야 합니다.

## 3. 규칙을 바꿀 때

- 게임 규칙은 `src/engine/sim/`에만 있습니다(화면 코드와 분리된 순수 함수).
- 숫자를 바꿨다면 `npm run sim`으로 난이도별 생존율을 확인해 주세요.
  현재 기준: 초급 약 100% · 중급 약 70% · 고급 약 40% · 헬 약 10%.
- 저장 데이터 모양(`GameState`)을 바꾸면 예전 저장이 깨질 수 있습니다. PR에 꼭 적어 주세요.

### 결과 고정 테스트 (`golden`)

같은 시드로 자동 플레이한 60개월의 흐름을 `src/engine/sim/golden/*.txt`에 적어 두고, `npm test` 때마다 지금 결과와 비교합니다. 규칙이나 데이터(메뉴·가구·사건 등)를 고쳐서 장사 결과가 한 줄이라도 달라지면 테스트가 실패해요.

- **뜻하지 않게 실패했다면**: 화면만 고쳤는데 실패하면 규칙을 건드린 것이니, 고친 곳을 다시 살펴봐 주세요.
- **일부러 바꾼 것이라면**(메뉴 추가, 숫자 조정 등): 아래 명령으로 기록을 새로 만들고, 바뀐 기록 파일을 함께 커밋해 주세요.

```bash
npm run golden
git diff src/engine/sim/golden   # 어느 달부터 얼마나 달라졌는지 볼 수 있어요
```

기록은 사람이 읽을 수 있는 글(한 달 = 한 줄)이라서, 리뷰하는 사람도 PR에서 "이 변경으로 장사가 어떻게 달라지는지"를 바로 볼 수 있습니다.

## 4. 보내기 전 확인

```bash
npm test
npm run build
npm run lint
```

화면이 바뀌는 변경은 직접 한 달 이상 플레이해 보고, 스크린샷을 PR에 붙여 주세요.

## 5. PR 규칙

- `main`에 직접 올리지 않고, 브랜치(`feat/유자차-메뉴` 등)에서 PR을 엽니다.
- PR 하나에는 한 가지 주제만 담습니다.
- 말투는 게임과 같은 **친절한 해요체**, 어려운 용어에는 쉬운 풀이를 붙입니다.
- 실제 사람·학교·학생 정보, API 키 같은 비밀값은 절대 넣지 않습니다.

## 6. 그림·분위기 원칙

- 캐릭터와 가구는 **3D 로우폴리**(둥글고 단순한 덩어리)로 만듭니다. 2D 그림은 쓰지 않아요.
- 색은 `src/engine/art/palette.ts`의 팔레트에서 고릅니다.
- 교육용 게임입니다. 폭력적이거나 사행성 있는 표현은 넣지 않습니다.

## 관리자 설정 메모 (선택)

- **자동 배포**: `main`에 합쳐지면 GitHub Actions가 테스트·빌드 후 GitHub Pages에 올립니다(`.github/workflows/deploy.yml`).
- **브랜치 보호**: Settings → Branches에서 `main`에 "Require a pull request before merging"과 `build` 체크 통과를 켜 두면 안전합니다.
- **AI 코드 리뷰**: CodeRabbit 같은 리뷰 앱을 저장소에 설치하면 PR마다 자동 리뷰가 달립니다.
