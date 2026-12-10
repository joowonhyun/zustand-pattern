import { useCounterStore } from "./counter-store";

// 공개 API: 스토어 자체가 아니라 원자적(atomic) 셀렉터 훅만 내보낸다.
export const useCount = () => useCounterStore((state) => state.count);
export const useCounterActions = () => useCounterStore((state) => state.actions);

export type { CounterActions, CounterState } from "./counter-store";
