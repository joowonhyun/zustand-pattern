import { createStore } from "zustand/vanilla";

/**
 * 컨텍스트(스코프) 스토어 패턴
 * - 모듈 전역 스토어 대신 Provider 마다 새 스토어 인스턴스를 만든다.
 * - props 로 초기값을 주입할 수 있고, SSR(Next.js 등)에서 요청 간 상태가 섞이지 않는다.
 * - 같은 컴포넌트 트리를 여러 개 띄울 때(모달, 위젯, 리스트 아이템 등) 서로 독립적이다.
 */
export interface ScopedCounterState {
  count: number;
}

export interface ScopedCounterActions {
  increase: (by?: number) => void;
  reset: () => void;
}

export type ScopedCounterStore = ScopedCounterState & {
  actions: ScopedCounterActions;
};

export const createScopedCounterStore = (
  init: Partial<ScopedCounterState> = {},
) => {
  const initialState: ScopedCounterState = { count: 0, ...init };
  return createStore<ScopedCounterStore>()((set) => ({
    ...initialState,
    actions: {
      increase: (by = 1) => set((state) => ({ count: state.count + by })),
      reset: () => set(initialState),
    },
  }));
};

export type ScopedCounterStoreApi = ReturnType<typeof createScopedCounterStore>;
