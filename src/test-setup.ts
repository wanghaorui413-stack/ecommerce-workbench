import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { JSDOM } from "jsdom";
const browserStorage = new JSDOM("", { url: "https://workbench.test" }).window
  .localStorage;
Object.defineProperty(globalThis, "localStorage", {
  value: browserStorage,
  configurable: true,
});
Object.defineProperty(window, "localStorage", {
  value: browserStorage,
  configurable: true,
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
