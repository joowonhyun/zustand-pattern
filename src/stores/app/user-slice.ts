import type { AppSliceCreator } from "./types";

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

export const initialUserState: UserState = {
  name: "홍길동",
  age: 20,
};

export const createUserSlice: AppSliceCreator<UserSlice> = (set) => ({
  ...initialUserState,
  // immer 덕분에 draft 를 직접 수정한다. 세 번째 인자는 Redux DevTools 에 보일 액션 이름.
  setName: (name) =>
    set(
      (state) => {
        state.name = name;
      },
      undefined,
      "user/setName",
    ),
  increaseAge: (by = 1) =>
    set(
      (state) => {
        state.age += by;
      },
      undefined,
      "user/increaseAge",
    ),
  resetUser: () => set(initialUserState, undefined, "user/reset"),
});
