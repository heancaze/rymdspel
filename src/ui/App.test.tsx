import { render } from "preact";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("App", () => {
  it("renders the Swedish app title", () => {
    const root = document.createElement("div");
    document.body.append(root);

    render(<App />, root);

    expect(root.querySelector("h1")?.textContent).toBe("Rymdspel");
  });
});
