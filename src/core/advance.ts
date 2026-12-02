import type { GameState, JobSlot, TimedOrder } from "./state";
import { completeTravelOrder } from "./travel";

export type OrderCompletionHandler = (
  state: GameState,
  order: TimedOrder,
  completedAt: number
) => GameState;

export type OrderCompletionHandlers = Readonly<
  Partial<Record<string, OrderCompletionHandler>>
>;

const jobSlots: readonly JobSlot[] = ["shipOrder", "skillJob", "buildJob"];
const builtInHandlers: OrderCompletionHandlers = {
  travel: completeTravelOrder
};

export function advance(
  state: GameState,
  now: number,
  handlers: OrderCompletionHandlers = {}
): GameState {
  if (!Number.isFinite(now)) {
    throw new RangeError("Current time must be finite");
  }
  if (now < state.now) {
    throw new RangeError("Current time cannot precede the game state time");
  }

  const priority = new Map(jobSlots.map((slot, index) => [slot, index]));
  const dueOrders = jobSlots
    .flatMap((slot) => {
      const order = state.jobs[slot];
      return order && order.endAt <= now ? [{ slot, order }] : [];
    })
    .sort(
      (left, right) =>
        left.order.endAt - right.order.endAt ||
        (priority.get(left.slot) ?? 0) - (priority.get(right.slot) ?? 0)
    );

  let nextState: GameState = { ...state, now };
  for (const { slot, order } of dueOrders) {
    const handler = handlers[order.type] ?? builtInHandlers[order.type];
    if (handler) {
      nextState = handler(nextState, order, order.endAt);
    }

    nextState = {
      ...nextState,
      jobs: { ...nextState.jobs, [slot]: null },
      log: [
        ...nextState.log,
        {
          type: "order_completed",
          at: order.endAt,
          orderId: order.id,
          orderType: order.type,
          slot
        }
      ]
    };
  }

  return nextState;
}
