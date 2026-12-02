import { describe, expect, it } from "vitest";
import { advance } from "./advance";
import { createInitialState } from "./state";
import type { GameState, TimedOrder } from "./state";

const order = (id: string, type: string, endAt: number): TimedOrder => ({
  id,
  type,
  startAt: 0,
  endAt
});

describe("advance", () => {
  it("matches many small steps and completes due orders in time order", () => {
    const state = createInitialState(0);
    const stateWithOrders: GameState = {
      ...state,
      jobs: {
        shipOrder: order("ship_order_1", "ship_movement", 200),
        skillJob: order("skill_1", "skill_training", 100),
        buildJob: order("build_1", "manufacturing", 200)
      }
    };

    const atFirstCompletion = advance(stateWithOrders, 100);
    expect(atFirstCompletion.jobs.skillJob).toBeNull();
    expect(atFirstCompletion.jobs.shipOrder?.id).toBe("ship_order_1");
    expect(atFirstCompletion.log.map((entry) => entry.orderId)).toEqual([
      "skill_1"
    ]);

    const singleStep = advance(stateWithOrders, 1000);
    let smallSteps = stateWithOrders;
    for (let now = 50; now <= 1000; now += 50) {
      smallSteps = advance(smallSteps, now);
    }

    expect(singleStep).toEqual(smallSteps);
    expect(singleStep.log.map((entry) => entry.orderId)).toEqual([
      "skill_1",
      "ship_order_1",
      "build_1"
    ]);
    expect(singleStep.log.map((entry) => entry.at)).toEqual([100, 200, 200]);
    expect(stateWithOrders.jobs.shipOrder?.id).toBe("ship_order_1");
  });

  it("allows pure completion handlers for future order types", () => {
    const state = createInitialState(0);
    const stateWithTravel: GameState = {
      ...state,
      jobs: {
        ...state.jobs,
        shipOrder: order("ship_order_1", "custom_ship_order", 100)
      }
    };

    const result = advance(stateWithTravel, 100, {
      custom_ship_order: (current) => ({
        ...current,
        location: "vega",
        ships: current.ships.map((ship) => ({
          ...ship,
          locationId: "vega"
        }))
      })
    });

    expect(result.location).toBe("vega");
    expect(result.jobs.shipOrder).toBeNull();
    expect(result.log[0]).toMatchObject({
      type: "order_completed",
      orderId: "ship_order_1",
      slot: "shipOrder"
    });
  });
});
