import { create } from "zustand";

/**
 * 기본 패턴
 * - 상태와 액션 타입을 분리한다.
 * - 액션은 `actions` 객체 하나로 묶는다. 이 객체는 생성 후 바뀌지 않으므로
 *   `useCounterActions()` 는 리렌더를 일으키지 않는다.
 * - 초기 상태를 상수로 빼 두면 reset 과 테스트가 쉬워진다.
 * - 이 파일의 `useCounterStore` 는 내부용이다. 컴포넌트는 `./index.ts` 의 커스텀 훅만 쓴다.
 */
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
