import {
  gameDefaults,
  locations as locationDefinitions,
  skills as skillDefinitions,
  ships as shipDefinitions
} from "../data";

export const GAME_STATE_VERSION = 1;
export const DEFAULT_RNG_SEED = 1;

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | JsonObject;
export interface JsonObject {
  [key: string]: JsonValue;
}

export interface ShipInstance {
  id: string;
  typeId: string;
  locationId: string;
  hull: number;
  shield: number;
  fittedModuleIds: string[];
  cargo: Record<string, number>;
}

export interface TimedOrder {
  id: string;
  type: string;
  startAt: number;
  endAt: number;
  payload?: JsonObject;
}

export type JobSlot = "shipOrder" | "skillJob" | "buildJob";

export interface GameJobs {
  shipOrder: TimedOrder | null;
  skillJob: TimedOrder | null;
  buildJob: TimedOrder | null;
}

export interface GameState {
  version: number;
  now: number;
  rngState: number;
  credits: number;
  ships: ShipInstance[];
  activeShipId: string;
  location: string;
  stationStock: Record<string, Record<string, number>>;
  market: Record<string, Record<string, { stock: number }>>;
  skills: Record<string, { level: number }>;
  jobs: GameJobs;
  missions: JsonObject[];
  log: JsonObject[];
}

export const gameLocationIds = new Set(
  locationDefinitions.map((location) => location.id)
);

export function createInitialState(
  now: number,
  seed = DEFAULT_RNG_SEED
): GameState {
  if (!Number.isFinite(now)) {
    throw new RangeError("Initial time must be finite");
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("Seed must be an unsigned 32-bit integer");
  }

  const startingShip = shipDefinitions.find(
    (ship) => ship.id === gameDefaults.startingShipId
  );
  if (!startingShip) {
    throw new Error(`Starting ship not found: ${gameDefaults.startingShipId}`);
  }
  if (!gameLocationIds.has(gameDefaults.startingLocationId)) {
    throw new Error(
      `Starting location not found: ${gameDefaults.startingLocationId}`
    );
  }

  return {
    version: GAME_STATE_VERSION,
    now,
    rngState: seed,
    credits: gameDefaults.startingCredits,
    ships: [
      {
        id: "player_ship_1",
        typeId: startingShip.id,
        locationId: gameDefaults.startingLocationId,
        hull: startingShip.hull,
        shield: startingShip.shield,
        fittedModuleIds: [...startingShip.startingModuleIds],
        cargo: {}
      }
    ],
    activeShipId: "player_ship_1",
    location: gameDefaults.startingLocationId,
    stationStock: Object.fromEntries(
      locationDefinitions
        .filter((location) => location.kind === "station")
        .map((location) => [location.id, {}])
    ),
    market: {},
    skills: Object.fromEntries(
      skillDefinitions.map((skill) => [skill.id, { level: 0 }])
    ),
    jobs: {
      shipOrder: null,
      skillJob: null,
      buildJob: null
    },
    missions: [],
    log: []
  };
}
