import { advance } from "./advance";
import type { GameState, JsonObject } from "./state";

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

export function applyAction(
  state: GameState,
  action: GameAction,
  now: number,
  handlers: ActionHandlers = {}
): GameState {
  const handler = handlers[action.type];
  if (!handler) {
    throw new Error(`Action handler is not implemented: ${action.type}`);
  }

  return handler(advance(state, now), action, now);
}
