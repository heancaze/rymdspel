import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { createInitialState } from "./state";

describe("applyAction", () => {
  it("dispatches registered handlers after advancing time", () => {
    const state = createInitialState(0);
    const result = applyAction(
      state,
      { type: "dock" },
      100,
      {
        dock: (advancedState) => ({
          ...advancedState,
          credits: advancedState.credits + 1
        })
      }
    );

    expect(result.now).toBe(100);
    expect(result.credits).toBe(2001);
  });

  it("rejects actions without an implemented handler", () => {
    const state = createInitialState(0);

    expect(() => applyAction(state, { type: "startTravel" }, 100)).toThrow(
      "Action handler is not implemented: startTravel"
    );
    expect(state.now).toBe(0);
  });
});
