import type { StoreApi, UseBoundStore } from "zustand";

/**
 * 공식 문서 "Auto Generating Selectors"
 * https://zustand.docs.pmnd.rs/guides/auto-generating-selectors
 *
 * const useStore = createSelectors(useStoreBase);
 * const count = useStore.use.count(); // = useStoreBase((s) => s.count)
 *
 * 최상위 키에 대해서만 셀렉터를 만든다. 셀렉터 훅을 일일이 쓰기 귀찮을 때 선택적으로 사용.
 */
type WithSelectors<S> = S extends { getState: () => infer T }
  ? S & { use: { [K in keyof T]: () => T[K] } }
  : never;

export const createSelectors = <S extends UseBoundStore<StoreApi<object>>>(
  _store: S,
) => {
  const store = _store as WithSelectors<typeof _store>;
  store.use = {} as WithSelectors<typeof _store>["use"];
  for (const k of Object.keys(store.getState())) {
    (store.use as Record<string, () => unknown>)[k] = () =>
      store((s) => s[k as keyof typeof s]);
  }
  return store;
};
