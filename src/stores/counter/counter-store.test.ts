import { useCounterStore } from "./counter-store";

const { actions } = useCounterStore.getState();

describe("counter store", () => {
  it("increase / decrease 는 by 만큼 변경하고 0 아래로 내려가지 않는다", () => {
    actions.increase(5);
    expect(useCounterStore.getState().count).toBe(5);
    actions.decrease(10);
    expect(useCounterStore.getState().count).toBe(0);
  });

  it("테스트 사이에 상태가 초기화된다 (__mocks__/zustand.ts)", () => {
    expect(useCounterStore.getState().count).toBe(0);
  });

  it("reset 은 초기 상태로 되돌린다", () => {
    actions.increase(3);
    actions.reset();
    expect(useCounterStore.getState().count).toBe(0);
  });

  it("actions 참조는 상태가 바뀌어도 유지된다", () => {
    actions.increase();
    expect(useCounterStore.getState().actions).toBe(actions);
  });
});
