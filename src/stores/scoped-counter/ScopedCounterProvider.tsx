import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import {
  createScopedCounterStore,
  type ScopedCounterState,
  type ScopedCounterStore,
  type ScopedCounterStoreApi,
} from "./scoped-counter-store";

const ScopedCounterContext = createContext<ScopedCounterStoreApi | null>(null);

interface ScopedCounterProviderProps extends Partial<ScopedCounterState> {
  children: ReactNode;
}

export function ScopedCounterProvider({
  children,
  ...initialState
}: ScopedCounterProviderProps) {
  // lazy initializer: 마운트 시 한 번만 만든다. (리렌더마다 새 스토어 X)
  const [store] = useState(() => createScopedCounterStore(initialState));
  return (
    <ScopedCounterContext.Provider value={store}>
      {children}
    </ScopedCounterContext.Provider>
  );
}

function useScopedCounterStore<T>(selector: (state: ScopedCounterStore) => T) {
  const store = useContext(ScopedCounterContext);
  if (!store) {
    throw new Error("useScopedCounter* 훅은 <ScopedCounterProvider> 안에서만 사용할 수 있습니다.");
  }
  return useStore(store, selector);
}

export const useScopedCount = () => useScopedCounterStore((state) => state.count);
export const useScopedCounterActions = () =>
  useScopedCounterStore((state) => state.actions);
