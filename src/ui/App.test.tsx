import { render } from "preact";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("App", () => {
  it("renders the Swedish title and save test controls", () => {
    const root = document.createElement("div");
    document.body.append(root);

    render(<App />, root);

    expect(root.querySelector("h1")?.textContent).toBe("Rymdspel");
    expect(
      Array.from(root.querySelectorAll("button")).map((button) => button.textContent)
    ).toEqual(["Spara", "Exportera", "Importera", "Nollställ"]);
  });
});
