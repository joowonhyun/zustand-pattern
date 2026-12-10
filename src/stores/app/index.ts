import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "./app-store";
import type { Theme } from "./setting-slice";

// ── 상태: 필요한 값만 원자적으로 구독 ───────────────────────────
export const useUserName = () => useAppStore((state) => state.name);
export const useUserAge = () => useAppStore((state) => state.age);
export const useTheme = () => useAppStore((state) => state.theme);

// ── 액션: 함수 참조는 바뀌지 않으므로 useShallow 로 묶어도 리렌더가 없다 ─
export const useUserActions = () =>
  useAppStore(
    useShallow((state) => ({
      setName: state.setName,
      increaseAge: state.increaseAge,
      resetUser: state.resetUser,
    })),
  );

export const useSettingActions = () =>
  useAppStore(
    useShallow((state) => ({
      setTheme: state.setTheme,
      toggleTheme: state.toggleTheme,
      resetSetting: state.resetSetting,
    })),
  );

// ── React 밖에서 쓰는 API ───────────────────────────────────────
/**
 * 상태 변화에 반응하는 "부수효과" 전용 구독. 리스너 안에서 setState 하지 않는다.
 * 반환값(unsubscribe)을 반드시 호출해 정리할 것. (예: useEffect cleanup)
 */
export const subscribeTheme = (listener: (theme: Theme, prev: Theme) => void) =>
  useAppStore.subscribe((state) => state.theme, listener, {
    fireImmediately: true,
  });

/** persist 복원이 끝났는지. SSR/hydration mismatch 를 피할 때 사용. */
export const hasAppStoreHydrated = () => useAppStore.persist.hasHydrated();

export { resetAppStore } from "./app-store";
export type { Theme } from "./setting-slice";
