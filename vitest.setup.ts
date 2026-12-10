// __mocks__/zustand.ts 를 사용해 테스트마다 모든 스토어를 초기 상태로 되돌린다.
vi.mock("zustand");

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
