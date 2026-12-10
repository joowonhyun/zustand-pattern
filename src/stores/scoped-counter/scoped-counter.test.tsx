import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import {
  ScopedCounterProvider,
  useScopedCount,
  useScopedCounterActions,
} from ".";

function Counter({ label }: { label: string }) {
  const count = useScopedCount();
  const { increase } = useScopedCounterActions();
  return <button onClick={() => increase()}>{`${label}:${count}`}</button>;
}

describe("scoped (context) store", () => {
  it("Provider 마다 독립된 스토어를 가진다", () => {
    render(
      <>
        <ScopedCounterProvider count={10}>
          <Counter label="a" />
        </ScopedCounterProvider>
        <ScopedCounterProvider>
          <Counter label="b" />
        </ScopedCounterProvider>
      </>,
    );
    fireEvent.click(screen.getByText("a:10"));
    expect(screen.getByText("a:11")).toBeTruthy();
    expect(screen.getByText("b:0")).toBeTruthy();
  });

  it("Provider 밖에서 쓰면 에러를 던진다", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useScopedCount())).toThrow(/ScopedCounterProvider/);
  });

  it("리렌더되어도 같은 스토어를 유지한다", () => {
    const { result, rerender } = renderHook(
      () => ({ count: useScopedCount(), actions: useScopedCounterActions() }),
      { wrapper: ({ children }) => <ScopedCounterProvider count={1}>{children}</ScopedCounterProvider> },
    );
    act(() => result.current.actions.increase(2));
    rerender();
    expect(result.current.count).toBe(3);
  });
});
