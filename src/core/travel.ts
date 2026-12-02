import { locations, modules, routes, ships } from "../data";
import type { Location } from "../data/types";
import type { GameState, JsonObject, TimedOrder } from "./state";

export type RouteChoice = "fastest" | "safest";

export type TravelErrorCode =
  | "unknown_location"
  | "same_location"
  | "unreachable_location"
  | "invalid_speed"
  | "ship_in_transit"
  | "invalid_travel_action"
  | "invalid_travel_order";

export class TravelError extends Error {
  constructor(readonly code: TravelErrorCode) {
    super(code);
    this.name = "TravelError";
  }
}

export interface TravelRoute {
  path: string[];
  routeIds: string[];
  routeMinutes: number;
  travelMinutes: number;
  dangerZoneIds: string[];
  dangerZoneChances: number[];
  ambushChance: number;
}

interface PathCandidate {
  locationIds: string[];
  routeIds: string[];
  routeMinutes: number;
  dangerZoneCount: number;
}

const locationById = new Map(
  locations.map((location) => [location.id, location])
);
const moduleById = new Map(modules.map((module) => [module.id, module]));
const shipById = new Map(ships.map((ship) => [ship.id, ship]));

const adjacency = new Map<
  string,
  Array<{ locationId: string; routeId: string; minutes: number }>
>(locations.map((location) => [location.id, []]));

for (const route of routes) {
  adjacency.get(route.fromLocationId)?.push({
    locationId: route.toLocationId,
    routeId: route.id,
    minutes: route.travelMinutes
  });
  adjacency.get(route.toLocationId)?.push({
    locationId: route.fromLocationId,
    routeId: route.id,
    minutes: route.travelMinutes
  });
}

for (const neighbors of adjacency.values()) {
  neighbors.sort(
    (left, right) =>
      left.locationId.localeCompare(right.locationId) ||
      left.routeId.localeCompare(right.routeId)
  );
}

function comparePaths(
  left: PathCandidate,
  right: PathCandidate,
  choice: RouteChoice
): number {
  const firstMetric =
    choice === "fastest"
      ? left.routeMinutes - right.routeMinutes
      : left.dangerZoneCount - right.dangerZoneCount;
  const secondMetric =
    choice === "fastest"
      ? left.dangerZoneCount - right.dangerZoneCount
      : left.routeMinutes - right.routeMinutes;

  return (
    firstMetric ||
    secondMetric ||
    left.locationIds.join("/").localeCompare(right.locationIds.join("/"))
  );
}

function findPath(
  fromLocationId: string,
  toLocationId: string,
  choice: RouteChoice
): PathCandidate {
  const initial: PathCandidate = {
    locationIds: [fromLocationId],
    routeIds: [],
    routeMinutes: 0,
    dangerZoneCount: 0
  };
  const frontier = [initial];
  const bestByLocation = new Map([[fromLocationId, initial]]);

  while (frontier.length > 0) {
    frontier.sort((left, right) => comparePaths(left, right, choice));
    const current = frontier.shift();
    if (!current) {
      break;
    }

    const currentLocationId = current.locationIds.at(-1);
    if (currentLocationId === toLocationId) {
      return current;
    }

    for (const neighbor of adjacency.get(currentLocationId ?? "") ?? []) {
      if (current.locationIds.includes(neighbor.locationId)) {
        continue;
      }

      const location = locationById.get(neighbor.locationId);
      if (!location) {
        continue;
      }
      const candidate: PathCandidate = {
        locationIds: [...current.locationIds, neighbor.locationId],
        routeIds: [...current.routeIds, neighbor.routeId],
        routeMinutes: current.routeMinutes + neighbor.minutes,
        dangerZoneCount:
          current.dangerZoneCount +
          (location.kind === "danger_zone" ? 1 : 0)
      };
      const previous = bestByLocation.get(neighbor.locationId);
      if (previous && comparePaths(candidate, previous, choice) >= 0) {
        continue;
      }
      bestByLocation.set(neighbor.locationId, candidate);
      frontier.push(candidate);
    }
  }

  throw new TravelError("unreachable_location");
}

function createTravelRoute(
  candidate: PathCandidate,
  speed: number,
  fittedModuleIds: readonly string[]
): TravelRoute {
  const scannerReduction = fittedModuleIds.reduce((maximum, moduleId) => {
    const reduction =
      moduleById.get(moduleId)?.effects.ambushChanceReduction ?? 0;
    return Math.max(maximum, reduction);
  }, 0);
  const dangerZones = candidate.locationIds
    .slice(1)
    .map((locationId) => locationById.get(locationId))
    .filter(
      (location): location is Location =>
        location?.kind === "danger_zone"
    );
  const dangerZoneChances = dangerZones.map(
    (location) =>
      (location.ambushChance ?? 0) * (1 - scannerReduction)
  );
  const noAmbushChance = dangerZoneChances.reduce(
    (remainingChance, chance) => remainingChance * (1 - chance),
    1
  );

  return {
    path: candidate.locationIds,
    routeIds: candidate.routeIds,
    routeMinutes: candidate.routeMinutes,
    travelMinutes: candidate.routeMinutes / speed,
    dangerZoneIds: dangerZones.map((location) => location.id),
    dangerZoneChances,
    ambushChance: 1 - noAmbushChance
  };
}

export function getTravelRoutes(
  fromLocationId: string,
  toLocationId: string,
  speed: number,
  fittedModuleIds: readonly string[] = []
): Record<RouteChoice, TravelRoute> {
  if (!locationById.has(fromLocationId) || !locationById.has(toLocationId)) {
    throw new TravelError("unknown_location");
  }
  if (fromLocationId === toLocationId) {
    throw new TravelError("same_location");
  }
  if (!Number.isFinite(speed) || speed <= 0) {
    throw new TravelError("invalid_speed");
  }

  return {
    fastest: createTravelRoute(
      findPath(fromLocationId, toLocationId, "fastest"),
      speed,
      fittedModuleIds
    ),
    safest: createTravelRoute(
      findPath(fromLocationId, toLocationId, "safest"),
      speed,
      fittedModuleIds
    )
  };
}

function isRouteChoice(value: unknown): value is RouteChoice {
  return value === "fastest" || value === "safest";
}

export function handleStartTravel(
  state: GameState,
  payload: JsonObject | undefined,
  now: number
): GameState {
  if (
    !payload ||
    typeof payload.destinationId !== "string" ||
    !isRouteChoice(payload.routeChoice)
  ) {
    throw new TravelError("invalid_travel_action");
  }
  if (state.jobs.shipOrder) {
    throw new TravelError("ship_in_transit");
  }

  const activeShip = state.ships.find(
    (ship) => ship.id === state.activeShipId
  );
  const shipDefinition = activeShip
    ? shipById.get(activeShip.typeId)
    : undefined;
  if (!activeShip || !shipDefinition || activeShip.locationId !== state.location) {
    throw new TravelError("invalid_travel_action");
  }
  const plans = getTravelRoutes(
    state.location,
    payload.destinationId,
    shipDefinition.speed,
    activeShip.fittedModuleIds
  );
  const plan = plans[payload.routeChoice];
  const endAt = now + plan.travelMinutes * 60_000;
  if (!Number.isFinite(endAt)) {
    throw new TravelError("invalid_travel_action");
  }

  const orderPayload: JsonObject = {
    originId: state.location,
    destinationId: payload.destinationId,
    routeChoice: payload.routeChoice,
    path: plan.path,
    routeIds: plan.routeIds,
    dangerZoneIds: plan.dangerZoneIds,
    ambushChance: plan.ambushChance
  };
  const order: TimedOrder = {
    id: `travel_${activeShip.id}_${now}`,
    type: "travel",
    startAt: now,
    endAt,
    payload: orderPayload
  };

  return {
    ...state,
    jobs: { ...state.jobs, shipOrder: order }
  };
}

function isTravelPayload(
  payload: JsonObject | undefined
): payload is JsonObject & {
  originId: string;
  destinationId: string;
  path: string[];
} {
  return (
    payload !== undefined &&
    typeof payload.originId === "string" &&
    typeof payload.destinationId === "string" &&
    Array.isArray(payload.path) &&
    payload.path.every((locationId) => typeof locationId === "string")
  );
}

export function completeTravelOrder(
  state: GameState,
  order: TimedOrder,
  completedAt: number
): GameState {
  if (!isTravelPayload(order.payload)) {
    throw new TravelError("invalid_travel_order");
  }
  const { originId, destinationId, path } = order.payload;
  const activeShip = state.ships.find(
    (ship) => ship.id === state.activeShipId
  );
  if (
    !activeShip ||
    state.location !== originId ||
    activeShip.locationId !== originId ||
    path[0] !== originId ||
    path.at(-1) !== destinationId ||
    !locationById.has(destinationId)
  ) {
    throw new TravelError("invalid_travel_order");
  }

  return {
    ...state,
    location: destinationId,
    ships: state.ships.map((ship) =>
      ship.id === activeShip.id
        ? { ...ship, locationId: destinationId }
        : ship
    ),
    log: [
      ...state.log,
      {
        type: "travel_arrived",
        at: completedAt,
        originId,
        destinationId,
        path: [...path]
      }
    ]
  };
}
