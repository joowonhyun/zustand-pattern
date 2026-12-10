import { create } from "zustand";
import {
  createJSONStorage,
  devtools,
  persist,
  subscribeWithSelector,
} from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import {
  createSettingSlice,
  initialSettingState,
  type SettingState,
} from "./setting-slice";
import type { AppStore } from "./types";
import { createUserSlice, initialUserState } from "./user-slice";

/** 저장소에 남길 상태만 고른다. 액션·민감 정보·휘발성 UI 상태는 저장하지 않는다. */
type PersistedAppState = SettingState;

export const APP_STORE_VERSION = 1;

/**
 * 미들웨어 순서 (공식 문서 권장):
 * - devtools 는 가장 바깥: 다른 미들웨어가 만든 setState 까지 모두 기록하도록.
 * - immer 는 가장 안쪽: 슬라이스의 set 에서 draft 를 쓰도록.
 * 순서를 바꾸면 types.ts 의 AppMiddlewares 도 같이 바꿔야 한다.
 */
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
        version: APP_STORE_VERSION,
        storage: createJSONStorage(() => localStorage),
        partialize: (state): PersistedAppState => ({ theme: state.theme }),
        // 스키마가 바뀌면 version 을 올리고 여기서 이전 데이터를 변환한다.
        migrate: (persisted, version) => {
          if (version < 1) {
            // v0 에는 theme 대신 isDark: boolean 이 저장되어 있었다고 가정한 예시.
            const old = persisted as { isDark?: boolean };
            return { theme: old.isDark ? "dark" : "light" };
          }
          return persisted as PersistedAppState;
        },
      },
    ),
    {
      name: "app-store",
      // 운영 빌드에서는 DevTools 연결을 끈다.
      enabled: process.env.NODE_ENV === "development",
    },
  ),
);

/** 모든 슬라이스를 초기 상태로 되돌린다. (로그아웃 등) */
export const resetAppStore = () =>
  useAppStore.setState(
    { ...initialUserState, ...initialSettingState },
    undefined,
    "app/resetAll",
  );
