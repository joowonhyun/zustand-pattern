# Zustand Store Patterns

[Zustand v5 공식 문서](https://zustand.docs.pmnd.rs/)의 권장 방식을 따라, 실무 프로젝트에 그대로 가져다 쓸 수 있게 정리한 패턴 모음입니다.
README의 예제는 모두 `src/` 에 실제 코드로 들어 있고, 타입 체크와 테스트로 검증합니다.

```bash
npm install
npm run typecheck   # tsc --noEmit
npm test            # vitest (jsdom)
```

## 목차

1. [핵심 원칙](#핵심-원칙)
2. [폴더 구조](#폴더-구조)
3. [기본 패턴](#기본-패턴)
4. [슬라이스 + 미들웨어 패턴](#슬라이스--미들웨어-패턴)
5. [컴포넌트에서 사용하기](#컴포넌트에서-사용하기)
6. [subscribe 올바르게 쓰기](#subscribe-올바르게-쓰기)
7. [persist 실무 설정](#persist-실무-설정)
8. [컨텍스트(스코프) 스토어 — SSR / Next.js](#컨텍스트스코프-스토어--ssr--nextjs)
9. [React 밖에서 접근하기](#react-밖에서-접근하기)
10. [자동 셀렉터 (선택)](#자동-셀렉터-선택)
11. [테스트](#테스트)
12. [안티패턴 체크리스트](#안티패턴-체크리스트)

---

## 핵심 원칙

| 원칙 | 이유 |
|---|---|
| TypeScript에서는 `create<T>()(...)` 처럼 **커리 형태**로 쓴다 | 미들웨어 타입 추론이 올바르게 동작한다 |
| 상태를 바꾸는 로직(액션)은 **스토어 안에** 둔다 | 업데이트 로직이 한곳에 모이고 DevTools에 이름이 남는다 |
| 컴포넌트는 **필요한 값만 셀렉터로** 구독한다 | 스토어 전체를 구독하면 무관한 변경에도 리렌더된다 |
| 객체/배열을 반환하는 셀렉터는 **`useShallow`** 로 감싼다 | v5에서는 매번 새 객체를 반환하면 무한 루프(`Maximum update depth`)가 난다 |
| 스토어 훅 대신 **커스텀 훅만 export** 한다 | 잘못된 구독 방식이 퍼지는 것을 막고, 내부 구조를 바꾸기 쉽다 |
| 미들웨어는 **합쳐진 스토어에 한 번만** 적용한다 | 슬라이스마다 적용하면 예기치 않은 동작이 생긴다 (공식 Slices 가이드) |
| 초기 상태는 **상수로 분리**한다 | reset, 테스트, SSR 초기화가 쉬워진다 |

## 폴더 구조

```
src/
├─ stores/
│  ├─ counter/            # 기본 패턴
│  │  ├─ counter-store.ts #   스토어 (내부용)
│  │  └─ index.ts         #   공개 API: 커스텀 훅만 export
│  ├─ app/                # 슬라이스 + 미들웨어 패턴
│  │  ├─ types.ts         #   AppStore, 미들웨어 타입, 슬라이스 헬퍼 타입
│  │  ├─ user-slice.ts
│  │  ├─ setting-slice.ts
│  │  ├─ app-store.ts     #   미들웨어 조합 + 슬라이스 결합
│  │  └─ index.ts         #   공개 API
│  └─ scoped-counter/     # Context 기반 스토어 (SSR / 인스턴스별 상태)
├─ lib/create-selectors.ts
└─ components/App.tsx     # 사용 예시
__mocks__/zustand.ts      # 테스트마다 스토어 자동 초기화
```

---

## 기본 패턴

[`src/stores/counter/counter-store.ts`](src/stores/counter/counter-store.ts)

```ts
import { create } from "zustand";

export interface CounterState {
  count: number;
}

export interface CounterActions {
  increase: (by?: number) => void;
  decrease: (by?: number) => void;
  reset: () => void;
}

export type CounterStore = CounterState & { actions: CounterActions };

export const initialCounterState: CounterState = { count: 0 };

export const useCounterStore = create<CounterStore>()((set) => ({
  ...initialCounterState,
  actions: {
    increase: (by = 1) => set((state) => ({ count: state.count + by })),
    decrease: (by = 1) =>
      set((state) => ({ count: Math.max(0, state.count - by) })),
    reset: () => set(initialCounterState),
  },
}));
```

[`src/stores/counter/index.ts`](src/stores/counter/index.ts) — 공개 API

```ts
export const useCount = () => useCounterStore((state) => state.count);
export const useCounterActions = () => useCounterStore((state) => state.actions);
```

- `set` 은 얕은 병합(shallow merge)을 하므로 바뀌는 필드만 반환하면 됩니다.
- 이전 상태에 의존하는 업데이트는 `set((state) => ...)` 형태로 씁니다.
- `actions` 객체는 생성 후 바뀌지 않습니다. 그래서 `useCounterActions()` 는 리렌더를 일으키지 않고, 구조 분해해서 써도 안전합니다.

---

## 슬라이스 + 미들웨어 패턴

스토어가 커지면 도메인별로 슬라이스를 나누고, 하나의 스토어로 합칩니다. ([공식: Slices pattern](https://zustand.docs.pmnd.rs/guides/slices-pattern))

### 1) 미들웨어 타입을 한곳에 정의

[`src/stores/app/types.ts`](src/stores/app/types.ts)

```ts
import type { StateCreator } from "zustand";

export type AppStore = UserSlice & SettingSlice;

// app-store.ts 의 미들웨어 순서(바깥 → 안쪽)와 정확히 같아야 한다.
export type AppMiddlewares = [
  ["zustand/devtools", never],
  ["zustand/persist", unknown],
  ["zustand/subscribeWithSelector", never],
  ["zustand/immer", never],
];

export type AppSliceCreator<Slice> = StateCreator<AppStore, AppMiddlewares, [], Slice>;
```

> `StateCreator<전체 스토어 타입, 바깥에서 적용된 미들웨어, 이 creator가 적용하는 미들웨어, 이 슬라이스 타입>`
> 두 번째 인자를 `[]` 로 두면 `set` 에 immer draft나 DevTools 액션 이름을 쓸 때 타입 에러가 납니다.

### 2) 슬라이스 작성

[`src/stores/app/user-slice.ts`](src/stores/app/user-slice.ts)

```ts
export interface UserState {
  name: string;
  age: number;
}

export interface UserActions {
  setName: (name: string) => void;
  increaseAge: (by?: number) => void;
  resetUser: () => void;
}

export type UserSlice = UserState & UserActions;

export const initialUserState: UserState = { name: "홍길동", age: 20 };

export const createUserSlice: AppSliceCreator<UserSlice> = (set) => ({
  ...initialUserState,
  setName: (name) =>
    set((state) => { state.name = name; }, undefined, "user/setName"),
  increaseAge: (by = 1) =>
    set((state) => { state.age += by; }, undefined, "user/increaseAge"),
  resetUser: () => set(initialUserState, undefined, "user/reset"),
});
```

- immer 덕분에 draft를 직접 수정합니다. 중첩 객체를 다룰 때 특히 편합니다.
- 세 번째 인자 `"user/setName"` 은 Redux DevTools에 표시되는 액션 이름입니다.

### 3) 미들웨어 조합 + 슬라이스 결합

[`src/stores/app/app-store.ts`](src/stores/app/app-store.ts)

```ts
export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      subscribeWithSelector(
        immer((...a) => ({
          ...createUserSlice(...a),
          ...createSettingSlice(...a),
        })),
      ),
      {
        name: "app-store",
        version: 1,
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({ theme: state.theme }),
        migrate: (persisted, version) => { /* 아래 persist 절 참고 */ },
      },
    ),
    { name: "app-store", enabled: process.env.NODE_ENV === "development" },
  ),
);

/** 모든 슬라이스를 초기 상태로 (로그아웃 등) */
export const resetAppStore = () =>
  useAppStore.setState(
    { ...initialUserState, ...initialSettingState },
    undefined,
    "app/resetAll",
  );
```

#### 미들웨어 순서

| 위치 | 미들웨어 | 이유 |
|---|---|---|
| 가장 바깥 | `devtools` | 다른 미들웨어가 호출한 `setState` 까지 모두 기록하도록 (공식 권장: 마지막에 감싸기) |
| | `persist` | 저장/복원 |
| | `subscribeWithSelector` | `subscribe(selector, listener)` 지원 |
| 가장 안쪽 | `immer` | 슬라이스의 `set` 에서 draft를 쓰도록 |

순서를 바꾸면 `types.ts` 의 `AppMiddlewares` 도 같은 순서로 바꿔야 합니다.

> **`combine` 미들웨어는 왜 안 쓰나요?** `combine` 은 타입을 추론해 주는 편의 기능이라 작은 스토어에는 좋습니다. 하지만 인터페이스를 명시하는 슬라이스 패턴과는 함께 쓸 이유가 없어서 뺐습니다.

---

## 컴포넌트에서 사용하기

[`src/stores/app/index.ts`](src/stores/app/index.ts)

```ts
// 상태: 원자적(atomic) 셀렉터 — 원시값 하나씩
export const useUserName = () => useAppStore((state) => state.name);
export const useUserAge = () => useAppStore((state) => state.age);
export const useTheme = () => useAppStore((state) => state.theme);

// 액션: 객체로 묶을 때는 useShallow 필수
export const useUserActions = () =>
  useAppStore(
    useShallow((state) => ({
      setName: state.setName,
      increaseAge: state.increaseAge,
      resetUser: state.resetUser,
    })),
  );
```

[`src/components/App.tsx`](src/components/App.tsx)

```tsx
function UserInfo() {
  const name = useUserName();
  const age = useUserAge();
  const { increaseAge } = useUserActions();
  return (
    <section>
      <p>{name} ({age})</p>
      <button onClick={() => increaseAge(20)}>나이 +20</button>
    </section>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const { toggleTheme } = useSettingActions();
  return <button onClick={toggleTheme}>테마: {theme}</button>;
}
```

- 컴포넌트를 잘게 나누면 `theme` 이 바뀔 때 `UserInfo` 는 리렌더되지 않습니다.
- 여러 상태를 한 번에 꺼내야 하면 `useShallow((s) => ({ a: s.a, b: s.b }))` 를 씁니다.
- 셀렉터 없이 `useAppStore()` 를 호출하면 **스토어 전체를 구독**하므로 피합니다.
- 파생 값은 저장하지 말고 셀렉터에서 계산합니다. 예: `useAppStore((s) => s.age >= 20)`

---

## subscribe 올바르게 쓰기

`subscribe` 는 **스토어 → 외부 세계**로 가는 부수효과(DOM 동기화, 로깅, 분석, 외부 라이브러리 연동)에 씁니다.

```ts
// src/stores/app/index.ts
export const subscribeTheme = (listener: (theme: Theme, prev: Theme) => void) =>
  useAppStore.subscribe((state) => state.theme, listener, {
    fireImmediately: true,
  });

// src/components/App.tsx — useEffect cleanup 으로 반드시 해제
useEffect(
  () =>
    subscribeTheme((theme) => {
      document.documentElement.dataset.theme = theme;
    }),
  [],
);
```

**하지 말 것**

```ts
// ❌ 모듈 최상위 구독: 해제되지 않고, import 하는 순간 실행되며, SSR 요청끼리 공유됨
// ❌ 리스너 안에서 setState: 업데이트가 연쇄되고, 조건이 어긋나면 무한 루프
useCountStore.subscribe(
  (s) => s.count,
  () => {
    useCountStore.setState(() => ({}));
  },
);
```

어떤 상태가 바뀔 때 다른 상태도 바뀌어야 한다면, **그 액션 안에서 함께 `set`** 하거나 셀렉터로 계산하세요.

---

## persist 실무 설정

```ts
persist(creator, {
  name: "app-store",                                  // storage key (앱 전체에서 고유하게)
  version: 1,                                         // 저장 스키마 버전
  storage: createJSONStorage(() => localStorage),
  partialize: (state) => ({ theme: state.theme }),    // 저장할 필드만 (액션·민감정보 제외)
  migrate: (persisted, version) => {
    if (version < 1) {
      const old = persisted as { isDark?: boolean };
      return { theme: old.isDark ? "dark" : "light" };
    }
    return persisted as PersistedAppState;
  },
});
```

- **partialize**: 함수(액션)는 JSON으로 저장되지 않습니다. 토큰 같은 민감 정보와 휘발성 UI 상태도 빼세요.
- **version / migrate**: 저장 구조를 바꿀 때 `version` 을 올리지 않으면, 사용자 브라우저에 남은 옛 데이터가 새 코드와 충돌합니다.
- **Date, Map, Set**: JSON으로 직렬화되지 않습니다. 문자열/배열로 저장하거나 `createJSONStorage(() => storage, { reviver, replacer })` 를 쓰세요.
- **SSR hydration mismatch (Next.js 등)**: 서버에는 localStorage가 없어서 첫 렌더 결과가 서버와 다를 수 있습니다.

  ```ts
  persist(creator, { name: "app-store", skipHydration: true });

  // 클라이언트에서만 실행
  useEffect(() => {
    useAppStore.persist.rehydrate();
  }, []);
  ```

  복원 완료 여부는 `useAppStore.persist.hasHydrated()` 와 `onFinishHydration(cb)` 로 확인할 수 있습니다.

---

## 컨텍스트(스코프) 스토어 — SSR / Next.js

`create` 로 만든 스토어는 **모듈 전역 싱글턴**입니다. 다음과 같은 경우에는 Provider 마다 스토어 인스턴스를 만드세요. ([공식: Next.js](https://zustand.docs.pmnd.rs/guides/nextjs), [Initialize state with props](https://zustand.docs.pmnd.rs/guides/initialize-state-with-props))

- SSR에서 **요청 간에 상태가 섞이면 안 될 때** (사용자 A의 데이터가 B에게 노출되는 사고)
- **props / 서버 데이터로 초기값**을 주입해야 할 때
- 같은 컴포넌트를 **여러 개 독립적으로** 띄울 때 (모달, 위젯, 에디터 인스턴스)

[`src/stores/scoped-counter/`](src/stores/scoped-counter)

```ts
// scoped-counter-store.ts — 팩토리 함수 (vanilla createStore)
export const createScopedCounterStore = (init: Partial<ScopedCounterState> = {}) => {
  const initialState = { count: 0, ...init };
  return createStore<ScopedCounterStore>()((set) => ({
    ...initialState,
    actions: {
      increase: (by = 1) => set((s) => ({ count: s.count + by })),
      reset: () => set(initialState),
    },
  }));
};
```

```tsx
// ScopedCounterProvider.tsx
const ScopedCounterContext = createContext<ScopedCounterStoreApi | null>(null);

export function ScopedCounterProvider({ children, ...initialState }: Props) {
  const [store] = useState(() => createScopedCounterStore(initialState)); // 마운트 시 1번만 생성
  return (
    <ScopedCounterContext.Provider value={store}>{children}</ScopedCounterContext.Provider>
  );
}

function useScopedCounterStore<T>(selector: (state: ScopedCounterStore) => T) {
  const store = useContext(ScopedCounterContext);
  if (!store) throw new Error("<ScopedCounterProvider> 안에서만 사용할 수 있습니다.");
  return useStore(store, selector);
}

export const useScopedCount = () => useScopedCounterStore((s) => s.count);
export const useScopedCounterActions = () => useScopedCounterStore((s) => s.actions);
```

Next.js App Router에서는 Provider 파일에 `"use client"` 를 붙이고, 서버 컴포넌트가 가져온 데이터를 props로 넘기면 됩니다.
Context는 스토어 **인스턴스만** 전달하고 구독은 zustand가 처리하기 때문에, Context 값이 바뀌어 리렌더되는 일은 없습니다.

---

## React 밖에서 접근하기

```ts
// 이벤트 핸들러, API 인터셉터, 유틸 함수 등
const { theme } = useAppStore.getState();
useAppStore.getState().setName("김철수");

// 로그아웃 시 전체 초기화
resetAppStore();
```

렌더 중에 `getState()` 로 값을 읽으면 변경을 구독하지 못하므로, 컴포넌트 안에서는 셀렉터 훅을 쓰세요.

---

## 자동 셀렉터 (선택)

셀렉터 훅을 일일이 작성하기 번거롭다면 [공식 유틸](https://zustand.docs.pmnd.rs/guides/auto-generating-selectors)을 쓸 수 있습니다 — [`src/lib/create-selectors.ts`](src/lib/create-selectors.ts)

```ts
const useCounterBase = create<{ count: number }>()(() => ({ count: 0 }));
const useCounter = createSelectors(useCounterBase);

const count = useCounter.use.count(); // = useCounterBase((s) => s.count)
```

---

## 테스트

공식 [Testing 가이드](https://zustand.docs.pmnd.rs/guides/testing)의 mock을 사용합니다. [`__mocks__/zustand.ts`](__mocks__/zustand.ts) 가 `create` / `createStore` 를 감싸서, **테스트마다 모든 스토어를 초기 상태로 자동 복원**합니다.

```ts
// vitest.setup.ts
vi.mock("zustand");
```

```ts
// 액션은 React 없이 getState() 로 바로 테스트
it("increaseAge 는 by 만큼 더한다", () => {
  useAppStore.getState().increaseAge(20);
  expect(useAppStore.getState().age).toBe(40);
});
```

포함된 테스트: 액션 동작, 테스트 간 초기화, `partialize` 저장 범위, `migrate`, `subscribe` 해제, 전체 reset, 컨텍스트 스토어의 인스턴스 독립성과 Provider 누락 에러.

---

## 안티패턴 체크리스트

이전 버전의 예제에 있던 문제와 수정 내용입니다.

| ❌ 이전 | ✅ 수정 |
|---|---|
| `age: string` 에 `state.age + by` → `"20" + 1 = "201"` | `age: number` |
| `increaseAge(by)` 시그니처인데 구현은 항상 `+1` | `by` 를 반영 (`by = 1` 기본값) |
| `StateCreator` 를 import하지 않음, `creatUserSlice` 오타 | 수정 |
| 슬라이스 미들웨어 타입이 `[]` (주석에는 devtools 표기) | `AppMiddlewares` 로 실제 미들웨어 순서와 일치시킴 |
| `subscribe` 리스너 안에서 `setState` | 리스너는 부수효과 전용, 상태 변경은 액션에서 |
| 모듈 최상위 `subscribe`, 해제 없음 | `useEffect` 안에서 구독하고 cleanup에서 해제 |
| 스토어 훅을 그대로 export (`useCountStore`) | 커스텀 훅만 공개 API로 export |
| 예제마다 액션 배치 방식이 다름 | 단일 스토어: `actions` 객체 / 슬라이스: 평면 액션 + `useShallow` 훅 |
| devtools가 운영 환경에서도 켜짐 | `enabled: process.env.NODE_ENV === "development"` |
| persist에 `version` / `migrate` 없음 | 스키마 버전 관리 |
| `useUserStore` 에 설정(theme)까지 섞인 이름 | `useAppStore` + 도메인별 슬라이스 |
| reset 방법 없음 | 초기 상태 상수 + `reset*` 액션 / `resetAppStore` |

### 그 밖에 자주 하는 실수

- `const { a, b } = useStore()` — 셀렉터 없이 구조 분해하면 전체를 구독합니다.
- `useStore((s) => ({ a: s.a }))` — v5에서 `useShallow` 없이 새 객체를 반환하면 무한 루프가 납니다.
- `useStore((s) => s.items.filter(...))` — 매번 새 배열이 생깁니다. `useShallow` 로 감싸거나 `useMemo` 로 계산하세요.
- 서버 상태(API 응답 캐시)를 zustand에 넣기 — 서버 상태는 TanStack Query 같은 도구가 맡고, zustand는 **클라이언트 상태**만 담당하게 하는 것이 일반적입니다.
- 폼 입력처럼 한 컴포넌트 안에서만 쓰는 상태를 전역 스토어에 넣기 — 이런 상태는 `useState` 로 충분합니다.

## 참고

- [Zustand 공식 문서](https://zustand.docs.pmnd.rs/)
- [TypeScript Guide](https://zustand.docs.pmnd.rs/guides/typescript) · [Slices Pattern](https://zustand.docs.pmnd.rs/guides/slices-pattern) · [Prevent rerenders with useShallow](https://zustand.docs.pmnd.rs/guides/prevent-rerenders-with-use-shallow)
- [persist](https://zustand.docs.pmnd.rs/integrations/persisting-store-data) · [Next.js](https://zustand.docs.pmnd.rs/guides/nextjs) · [Testing](https://zustand.docs.pmnd.rs/guides/testing)
