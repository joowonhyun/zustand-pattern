import { useEffect } from "react";
import { useCount, useCounterActions } from "../stores/counter";
import {
  subscribeTheme,
  useSettingActions,
  useTheme,
  useUserActions,
  useUserAge,
  useUserName,
} from "../stores/app";
import {
  ScopedCounterProvider,
  useScopedCount,
  useScopedCounterActions,
} from "../stores/scoped-counter";

function Counter() {
  const count = useCount();
  const { increase, decrease, reset } = useCounterActions();
  return (
    <section>
      <p>count: {count}</p>
      <button onClick={() => increase()}>+1</button>
      <button onClick={() => decrease()}>-1</button>
      <button onClick={reset}>reset</button>
    </section>
  );
}

// 컴포넌트를 잘게 나누면 바뀐 값을 쓰는 컴포넌트만 리렌더된다.
function UserInfo() {
  const name = useUserName();
  const age = useUserAge();
  const { increaseAge } = useUserActions();
  return (
    <section>
      <p>
        {name} ({age})
      </p>
      <button onClick={() => increaseAge(20)}>나이 +20</button>
    </section>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const { toggleTheme } = useSettingActions();
  return <button onClick={toggleTheme}>테마: {theme}</button>;
}

function ScopedCounter() {
  const count = useScopedCount();
  const { increase } = useScopedCounterActions();
  return <button onClick={() => increase()}>scoped: {count}</button>;
}

export default function App() {
  // 스토어 → DOM 동기화 같은 부수효과는 subscribe 로, 정리는 cleanup 에서.
  useEffect(
    () =>
      subscribeTheme((theme) => {
        document.documentElement.dataset.theme = theme;
      }),
    [],
  );

  return (
    <main>
      <h1>Zustand Patterns</h1>
      <Counter />
      <UserInfo />
      <ThemeToggle />
      {/* Provider 마다 독립된 스토어 */}
      <ScopedCounterProvider count={10}>
        <ScopedCounter />
      </ScopedCounterProvider>
      <ScopedCounterProvider>
        <ScopedCounter />
      </ScopedCounterProvider>
    </main>
  );
}
