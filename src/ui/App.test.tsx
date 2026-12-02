import { render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "preact/test-utils";
import { App } from "./App";

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("App", () => {
  it("renders the map and all five navigation tabs", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const root = document.createElement("div");
    document.body.append(root);

    render(<App />, root);

    expect(
      Array.from(root.querySelectorAll(".bottom-nav button")).map(
        (button) => button.textContent?.replace(/\u00ad/g, "")
      )
    ).toEqual(["Karta", "Skepp", "Marknad", "Färdigheter", "Uppdrag"]);
    expect(root.querySelectorAll(".map-node")).toHaveLength(10);
  });

  it("opens route selection and starts the chosen route", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const root = document.createElement("div");
    document.body.append(root);

    render(<App />, root);
    await act(() => {
      root.querySelector<HTMLButtonElement>(
        '.map-node[aria-label="Vega Hub"]'
      )?.click();
    });
    await act(() => {
      root.querySelector<HTMLButtonElement>(".primary-button")?.click();
    });

    const routeButtons = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".route-option")
    );
    expect(routeButtons).toHaveLength(2);
    await act(() => {
      routeButtons.find((button) => button.textContent?.includes("Säkrast"))?.click();
    });
    await act(() => {
      Array.from(root.querySelectorAll<HTMLButtonElement>(".primary-button"))
        .find((button) => button.textContent === "Bekräfta resa")
        ?.click();
    });

    const savedState = JSON.parse(
      localStorage.getItem("save.v1") ?? "null"
    ) as { jobs?: { shipOrder?: { payload?: { routeChoice?: string } } } };
    expect(savedState.jobs?.shipOrder?.payload?.routeChoice).toBe("safest");
    expect(root.textContent).toContain("Resan har startat.");
  });
});
