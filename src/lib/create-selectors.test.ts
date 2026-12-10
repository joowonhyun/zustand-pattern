import { renderHook } from "@testing-library/react";
import { create } from "zustand";
import { createSelectors } from "./create-selectors";

describe("createSelectors", () => {
  it("최상위 키마다 use.<key>() 훅을 만든다", () => {
    const useStore = createSelectors(
      create<{ a: number; b: string }>()(() => ({ a: 1, b: "x" })),
    );
    const { result } = renderHook(() => [useStore.use.a(), useStore.use.b()]);
    expect(result.current).toEqual([1, "x"]);
  });
});
