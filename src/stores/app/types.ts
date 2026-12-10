import type { StateCreator } from "zustand";
import type { SettingSlice } from "./setting-slice";
import type { UserSlice } from "./user-slice";

export type AppStore = UserSlice & SettingSlice;

/**
 * app-store.ts 에서 감싼 미들웨어 순서(바깥 → 안쪽)와 정확히 같아야 한다.
 * devtools(persist(subscribeWithSelector(immer(...)))))
 */
export type AppMiddlewares = [
  ["zustand/devtools", never],
  ["zustand/persist", unknown],
  ["zustand/subscribeWithSelector", never],
  ["zustand/immer", never],
];

/** 슬라이스 작성용 헬퍼 타입. 미들웨어는 슬라이스가 아니라 합쳐진 스토어에 한 번만 적용한다. */
export type AppSliceCreator<Slice> = StateCreator<
  AppStore,
  AppMiddlewares,
  [],
  Slice
>;
