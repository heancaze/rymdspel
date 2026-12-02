import {
  items,
  locations,
  modules,
  routes,
  ships as shipDefinitions,
  skills as skillDefinitions
} from "../data";
import { GAME_STATE_VERSION } from "../core/state";
import type {
  GameState,
  JsonObject,
  JobSlot,
  ShipInstance,
  TimedOrder
} from "../core/state";
import { SaveError } from "./errors";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

const isJsonValue = (value: unknown): boolean => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (typeof value === "number") {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }
  return (
    isRecord(value) &&
    Object.values(value).every(isJsonValue)
  );
};

const isJsonObject = (value: unknown): value is JsonObject =>
  isRecord(value) && Object.values(value).every(isJsonValue);

const itemIds = new Set(items.map((item) => item.id));
const moduleIds = new Set(modules.map((module) => module.id));
const locationById = new Map(locations.map((location) => [location.id, location]));
const shipById = new Map(shipDefinitions.map((ship) => [ship.id, ship]));
const skillById = new Map(skillDefinitions.map((skill) => [skill.id, skill]));
const stationIds = new Set(
  locations
    .filter((location) => location.kind === "station")
    .map((location) => location.id)
);
const locationRoutePairs = new Set(
  routes.map((route) =>
    [route.fromLocationId, route.toLocationId].sort().join(":")
  )
);

const isInventory = (value: unknown): value is Record<string, number> =>
  isRecord(value) &&
  Object.entries(value).every(
    ([itemId, quantity]) =>
      itemIds.has(itemId) && isNumber(quantity) && quantity >= 0
  );

const isShipInstance = (value: unknown): value is ShipInstance => {
  if (!isRecord(value)) {
    return false;
  }

  const definition =
    typeof value.typeId === "string" ? shipById.get(value.typeId) : undefined;
  return (
    typeof value.id === "string" &&
    definition !== undefined &&
    typeof value.locationId === "string" &&
    locationById.has(value.locationId) &&
    isNumber(value.hull) &&
    value.hull >= 0 &&
    isNumber(value.shield) &&
    value.shield >= 0 &&
    isStringArray(value.fittedModuleIds) &&
    value.fittedModuleIds.every((moduleId) => moduleIds.has(moduleId)) &&
    isInventory(value.cargo)
  );
};

const isTimedOrder = (value: unknown): value is TimedOrder =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.type === "string" &&
  isNumber(value.startAt) &&
  isNumber(value.endAt) &&
  value.endAt >= value.startAt &&
  (value.payload === undefined || isJsonObject(value.payload));

const isTravelOrder = (value: TimedOrder): boolean => {
  const payload = value.payload;
  const path = payload?.path;
  const routeIds = payload?.routeIds;
  const dangerZoneIds = payload?.dangerZoneIds;
  if (
    !payload ||
    typeof payload.originId !== "string" ||
    typeof payload.destinationId !== "string" ||
    !isStringArray(path) ||
    !path.every((locationId) => locationById.has(locationId)) ||
    path.length < 2 ||
    path[0] !== payload.originId ||
    path.at(-1) !== payload.destinationId ||
    !isStringArray(routeIds) ||
    routeIds.length !== path.length - 1 ||
    !isStringArray(dangerZoneIds) ||
    !dangerZoneIds.every(
      (locationId) =>
        locationById.get(locationId)?.kind === "danger_zone"
    ) ||
    !isNumber(payload.ambushChance) ||
    payload.ambushChance < 0 ||
    payload.ambushChance > 1 ||
    (payload.routeChoice !== "fastest" &&
      payload.routeChoice !== "safest")
  ) {
    return false;
  }

  const expectedDangerZoneIds = path
    .slice(1)
    .filter(
      (locationId) =>
        locationById.get(locationId)?.kind === "danger_zone"
    );
  return (
    dangerZoneIds.length === expectedDangerZoneIds.length &&
    dangerZoneIds.every(
      (locationId, index) => locationId === expectedDangerZoneIds[index]
    ) &&
    path.slice(1).every((locationId, index) => {
      const previousLocationId = path[index];
      return (
        typeof previousLocationId === "string" &&
        locationRoutePairs.has(
          [previousLocationId, locationId].sort().join(":")
        )
      );
    })
  );
};

const jobSlots: readonly JobSlot[] = ["shipOrder", "skillJob", "buildJob"];

const isJobs = (value: unknown): value is GameState["jobs"] =>
  isRecord(value) &&
  jobSlots.every(
    (slot) => {
      const order = value[slot];
      if (order === null) {
        return true;
      }
      if (!isTimedOrder(order)) {
        return false;
      }
      return (
        order.type !== "travel" ||
        (slot === "shipOrder" && isTravelOrder(order))
      );
    }
  );

const isStationStock = (value: unknown): value is GameState["stationStock"] =>
  isRecord(value) &&
  Object.entries(value).every(
    ([locationId, stock]) => stationIds.has(locationId) && isInventory(stock)
  );

const isMarket = (value: unknown): value is GameState["market"] =>
  isRecord(value) &&
  Object.entries(value).every(([locationId, locationStock]) => {
    if (!locationById.has(locationId) || !isRecord(locationStock)) {
      return false;
    }

    return Object.entries(locationStock).every(
      ([itemId, marketItem]) =>
        itemIds.has(itemId) &&
        isRecord(marketItem) &&
        isNumber(marketItem.stock) &&
        marketItem.stock >= 0
    );
  });

const isSkills = (value: unknown): value is GameState["skills"] =>
  isRecord(value) &&
  Object.keys(value).length === skillById.size &&
  skillDefinitions.every((skill) => {
    const skillState = value[skill.id];
    return (
      isRecord(skillState) &&
      Number.isInteger(skillState.level) &&
      typeof skillState.level === "number" &&
      skillState.level >= 0 &&
      skillState.level <= skill.maxLevel
    );
  });

export function isGameState(value: unknown): value is GameState {
  if (
    !isRecord(value) ||
    value.version !== GAME_STATE_VERSION ||
    !isNumber(value.now) ||
    !Number.isInteger(value.rngState) ||
    typeof value.rngState !== "number" ||
    value.rngState < 0 ||
    value.rngState > 0xffffffff ||
    !isNumber(value.credits) ||
    !Array.isArray(value.ships) ||
    !value.ships.every(isShipInstance) ||
    !isStationStock(value.stationStock) ||
    !isMarket(value.market) ||
    !isSkills(value.skills) ||
    !isJobs(value.jobs) ||
    !Array.isArray(value.missions) ||
    !value.missions.every(isJsonObject) ||
    !Array.isArray(value.log) ||
    !value.log.every(isJsonObject)
  ) {
    return false;
  }

  const shipIds = new Set(value.ships.map((ship) => ship.id));
  if (
    shipIds.size !== value.ships.length ||
    typeof value.activeShipId !== "string" ||
    !shipIds.has(value.activeShipId) ||
    typeof value.location !== "string" ||
    !locationById.has(value.location)
  ) {
    return false;
  }

  const activeShip = value.ships.find((ship) => ship.id === value.activeShipId);
  const travelOrder = value.jobs.shipOrder;
  return (
    activeShip?.locationId === value.location &&
    (travelOrder?.type !== "travel" ||
      travelOrder.payload?.originId === value.location)
  );
}

export function validateGameState(value: unknown): GameState {
  if (!isGameState(value)) {
    throw new SaveError("invalid_save");
  }
  return value;
}
