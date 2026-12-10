import { subscribeTheme } from ".";
import { resetAppStore, useAppStore } from "./app-store";

describe("app store (slices + middleware)", () => {
  it("increaseAge 는 숫자 덧셈을 하고 by 를 반영한다", () => {
    useAppStore.getState().increaseAge(20);
    expect(useAppStore.getState().age).toBe(40);
  });

  it("theme 만 localStorage 에 저장된다 (partialize)", () => {
    useAppStore.getState().toggleTheme();
    useAppStore.getState().setName("김철수");
    const saved = JSON.parse(localStorage.getItem("app-store") ?? "{}");
    expect(saved.state).toEqual({ theme: "dark" });
    expect(saved.version).toBe(1);
  });

  it("v0 저장 데이터를 migrate 한다", async () => {
    localStorage.setItem(
      "app-store",
      JSON.stringify({ state: { isDark: true }, version: 0 }),
    );
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState().theme).toBe("dark");
  });

  it("subscribeTheme 는 theme 변화에만 반응하고 해제할 수 있다", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeTheme(listener);
    expect(listener).toHaveBeenLastCalledWith("light", "light"); // fireImmediately

    useAppStore.getState().setName("이름만 변경");
    expect(listener).toHaveBeenCalledTimes(1);

    useAppStore.getState().toggleTheme();
    expect(listener).toHaveBeenLastCalledWith("dark", "light");

    unsubscribe();
    useAppStore.getState().toggleTheme();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("resetAppStore 는 모든 슬라이스를 초기화한다", () => {
    useAppStore.getState().setName("김철수");
    useAppStore.getState().toggleTheme();
    resetAppStore();
    const { name, age, theme } = useAppStore.getState();
    expect({ name, age, theme }).toEqual({ name: "홍길동", age: 20, theme: "light" });
  });
});
