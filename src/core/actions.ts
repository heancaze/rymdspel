import { advance } from "./advance";
import { handleStartTravel } from "./travel";
import type { GameState, JsonObject } from "./state";
import type { RouteChoice } from "./travel";

export type GameActionType =
  | "startTravel"
  | "startMining"
  | "dock"
  | "refine"
  | "startBuild"
  | "fitModule"
  | "buy"
  | "sell"
  | "startSkill"
  | "acceptMission"
  | "setTactic"
  | "hireEscort";

export interface GameAction {
  type: GameActionType;
  payload?: JsonObject;
}

export type ActionHandler = (
  state: GameState,
  action: GameAction,
  now: number
) => GameState;

export type ActionHandlers = Readonly<
  Partial<Record<GameActionType, ActionHandler>>
>;

const builtInHandlers: ActionHandlers = {
  startTravel: (state, action, now) =>
    handleStartTravel(state, action.payload, now)
};

export function applyAction(
  state: GameState,
  action: GameAction,
  now: number,
  handlers: ActionHandlers = {}
): GameState {
  const handler = handlers[action.type] ?? builtInHandlers[action.type];
  if (!handler) {
    throw new Error(`Action handler is not implemented: ${action.type}`);
  }

  return handler(advance(state, now), action, now);
}

export function startTravel(
  state: GameState,
  destinationId: string,
  routeChoice: RouteChoice,
  now: number
): GameState {
  return applyAction(
    state,
    {
      type: "startTravel",
      payload: { destinationId, routeChoice }
    },
    now
  );
}
