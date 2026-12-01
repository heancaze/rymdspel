import { describe, expect, it } from "vitest";
import { createInitialState } from "./state";

describe("createInitialState", () => {
  it("creates the specified starting game as serializable JSON", () => {
    const state = createInitialState(1234);

    expect(state.version).toBe(1);
    expect(state.now).toBe(1234);
    expect(state.credits).toBe(2000);
    expect(state.location).toBe("helios");
    expect(state.activeShipId).toBe("player_ship_1");
    expect(state.ships).toHaveLength(1);
    expect(state.ships[0]).toMatchObject({
      typeId: "ship_prospector",
      locationId: "helios",
      fittedModuleIds: ["module_mining_laser_1", "module_pulse_laser"]
    });
    expect(Object.values(state.skills).every(({ level }) => level === 0)).toBe(
      true
    );
    expect(state.jobs).toEqual({
      shipOrder: null,
      skillJob: null,
      buildJob: null
    });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});
