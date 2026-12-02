import { describe, expect, it } from "vitest";
import { advance, createInitialState, getTravelRoutes, startTravel } from "./index";
import { loadGame, saveGame } from "../save";
import type { StorageLike } from "../save";

class MemoryStorage implements StorageLike {
  private value: string | null = null;

  getItem(): string | null {
    return this.value;
  }

  setItem(_key: string, value: string): void {
    this.value = value;
  }
}

describe("travel routes", () => {
  it("finds the fastest and safest Helios-to-Vega routes", () => {
    const { fastest, safest } = getTravelRoutes("helios", "vega", 1);

    expect(fastest).toMatchObject({
      path: ["helios", "roda", "vega"],
      routeMinutes: 8,
      travelMinutes: 8,
      dangerZoneIds: ["roda"],
      ambushChance: 0.5
    });
    expect(safest).toMatchObject({
      path: ["helios", "alfa", "beta", "vega"],
      routeMinutes: 12,
      travelMinutes: 12,
      dangerZoneIds: [],
      ambushChance: 0
    });
  });

  it("scales travel time with ship speed and scanner risk reduction", () => {
    const atDoubleSpeed = getTravelRoutes("helios", "vega", 2);
    const withScanner = getTravelRoutes(
      "helios",
      "vega",
      1,
      ["module_scanner"]
    );

    expect(atDoubleSpeed.fastest.travelMinutes).toBe(4);
    expect(atDoubleSpeed.safest.travelMinutes).toBe(6);
    expect(withScanner.fastest.ambushChance).toBe(0.35);
  });
});

describe("travel orders", () => {
  it("persists an in-progress trip and completes it at its scheduled time", () => {
    const storage = new MemoryStorage();
    const started = startTravel(
      createInitialState(0),
      "vega",
      "fastest",
      100
    );
    saveGame(started, storage);

    const reloaded = loadGame(storage);
    expect(reloaded?.jobs.shipOrder).toEqual(started.jobs.shipOrder);
    expect(reloaded?.location).toBe("helios");
    if (!reloaded?.jobs.shipOrder) {
      throw new Error("Expected saved travel order");
    }

    const oneMillisecondBeforeArrival = advance(
      reloaded,
      reloaded.jobs.shipOrder.endAt - 1
    );
    expect(oneMillisecondBeforeArrival.location).toBe("helios");
    expect(oneMillisecondBeforeArrival.jobs.shipOrder).not.toBeNull();

    const arrived = advance(reloaded, reloaded.jobs.shipOrder.endAt);
    expect(arrived.location).toBe("vega");
    expect(arrived.ships[0].locationId).toBe("vega");
    expect(arrived.jobs.shipOrder).toBeNull();
    expect(arrived.log).toContainEqual(
      expect.objectContaining({
        type: "travel_arrived",
        at: reloaded.jobs.shipOrder.endAt,
        originId: "helios",
        destinationId: "vega"
      })
    );
  });

  it("rejects a second trip while traveling and an unknown destination", () => {
    const traveling = startTravel(
      createInitialState(0),
      "vega",
      "fastest",
      100
    );

    expect(() =>
      startTravel(traveling, "aurelia", "fastest", 101)
    ).toThrow("ship_in_transit");
    expect(() =>
      startTravel(createInitialState(0), "unknown", "fastest", 100)
    ).toThrow("unknown_location");
  });

  it("matches large and small offline catch-up steps during a trip", () => {
    const traveling = startTravel(
      createInitialState(0),
      "vega",
      "fastest",
      0
    );
    const targetTime = 600_000;
    const singleStep = advance(traveling, targetTime);
    let smallSteps = traveling;
    for (let now = 60_000; now <= targetTime; now += 60_000) {
      smallSteps = advance(smallSteps, now);
    }

    expect(singleStep).toEqual(smallSteps);
    expect(singleStep.location).toBe("vega");
    expect(singleStep.log.some((entry) => entry.type === "travel_arrived")).toBe(
      true
    );
  });
});
