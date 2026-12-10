import type { AppSliceCreator } from "./types";

export type Theme = "light" | "dark";

export interface SettingState {
  theme: Theme;
}

export interface SettingActions {
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  resetSetting: () => void;
}

export type SettingSlice = SettingState & SettingActions;

export const initialSettingState: SettingState = {
  theme: "light",
};

export const createSettingSlice: AppSliceCreator<SettingSlice> = (set) => ({
  ...initialSettingState,
  setTheme: (theme) =>
    set(
      (state) => {
        state.theme = theme;
      },
      undefined,
      "setting/setTheme",
    ),
  toggleTheme: () =>
    set(
      (state) => {
        state.theme = state.theme === "light" ? "dark" : "light";
      },
      undefined,
      "setting/toggleTheme",
    ),
  resetSetting: () => set(initialSettingState, undefined, "setting/reset"),
});
