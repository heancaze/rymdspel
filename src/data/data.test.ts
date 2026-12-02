import { describe, expect, it } from "vitest";
import sv from "../i18n/sv.json";
import {
  items,
  locations,
  missions,
  modules,
  pirates,
  routeOptions,
  routes,
  ships,
  skills,
  tactics
} from "./index";
import type { LocalizedRecord } from "./types";

const byId = <T extends { id: string }>(records: T[]) =>
  new Map(records.map((record) => [record.id, record]));

const hasSwedishText = (record: LocalizedRecord) => {
  const translation = record.i18nKey
    .split(".")
    .reduce<unknown>((current, key) => {
      if (typeof current !== "object" || current === null || !(key in current)) {
        return undefined;
      }

      return (current as Record<string, unknown>)[key];
    }, sv);

  return (
    typeof translation === "object" &&
    translation !== null &&
    "name" in translation &&
    typeof translation.name === "string" &&
    translation.name.length > 0 &&
    "description" in translation &&
    typeof translation.description === "string" &&
    translation.description.length > 0
  );
};

describe("game data references", () => {
  it("provides map coordinates for every location", () => {
    expect(
      locations.every(
        ({ coordinates }) =>
          Number.isFinite(coordinates.x) &&
          coordinates.x >= 0 &&
          coordinates.x <= 100 &&
          Number.isFinite(coordinates.y) &&
          coordinates.y >= 0 &&
          coordinates.y <= 100
      )
    ).toBe(true);
  });

  it("resolves item, ship, module, skill, location, and route references", () => {
    const itemIds = byId(items);
    const shipIds = byId(ships);
    const moduleIds = byId(modules);
    const skillIds = byId(skills);
    const locationIds = byId(locations);
    const pirateIds = byId(pirates);
    const tacticIds = byId(tactics);

    for (const item of items) {
      if (item.refinedFromId) {
        expect(itemIds.get(item.refinedFromId)?.kind).toBe("ore");
      }
      if (item.kind === "component") {
        expect(item.refinedFromId).toBeDefined();
      }
    }

    for (const ship of ships) {
      for (const moduleId of ship.startingModuleIds) {
        expect(moduleIds.has(moduleId)).toBe(true);
      }
      if (ship.skillRequirement) {
        const skill = skillIds.get(ship.skillRequirement.skillId);
        expect(skill).toBeDefined();
        if (skill) {
          expect(ship.skillRequirement.level).toBeLessThanOrEqual(skill.maxLevel);
        }
      }
    }

    for (const module of modules) {
      for (const itemId of Object.keys(module.recipe)) {
        expect(itemIds.get(itemId)?.kind).toBe("component");
        expect(module.recipe[itemId]).toBeGreaterThan(0);
      }
      const skill = skillIds.get(module.skillRequirement.skillId);
      expect(skill).toBeDefined();
      if (skill) {
        expect(module.skillRequirement.level).toBeLessThanOrEqual(skill.maxLevel);
      }
    }

    for (const skill of skills) {
      for (const effect of skill.effects) {
        if (effect.type === "unlock_ship") {
          expect(shipIds.has(effect.shipId)).toBe(true);
        } else if (effect.type === "unlock_tactic") {
          expect(tacticIds.has(effect.tacticId)).toBe(true);
          expect(effect.level).toBeLessThanOrEqual(skill.maxLevel);
        }
      }
    }

    for (const location of locations) {
      for (const itemId of location.contentItemIds) {
        expect(itemIds.get(itemId)?.kind).toBe("ore");
      }
      for (const pirateId of location.pirateIds) {
        expect(pirateIds.has(pirateId)).toBe(true);
      }
    }

    for (const route of routes) {
      expect(locationIds.has(route.fromLocationId)).toBe(true);
      expect(locationIds.has(route.toLocationId)).toBe(true);
    }

    const routePairs = new Set(
      routes.map((route) =>
        [route.fromLocationId, route.toLocationId].sort().join(":")
      )
    );
    for (const option of routeOptions) {
      expect(locationIds.has(option.fromLocationId)).toBe(true);
      expect(locationIds.has(option.toLocationId)).toBe(true);
      expect(option.locationIds[0]).toBe(option.fromLocationId);
      expect(option.locationIds.at(-1)).toBe(option.toLocationId);

      const pathMinutes = option.locationIds.slice(1).reduce((total, locationId, index) => {
        const previousLocationId = option.locationIds[index];
        const pair = [previousLocationId, locationId].sort().join(":");
        const route = routes.find(
          (entry) =>
            [entry.fromLocationId, entry.toLocationId].sort().join(":") === pair
        );
        expect(routePairs.has(pair)).toBe(true);
        return total + (route?.travelMinutes ?? 0);
      }, 0);

      expect(pathMinutes).toBe(option.travelMinutes);
    }

    for (const mission of missions) {
      for (const kind of mission.availableAt) {
        expect(locations.some((location) => location.kind === kind)).toBe(true);
      }
      for (const kind of mission.destinationKinds ?? []) {
        expect(locations.some((location) => location.kind === kind)).toBe(true);
      }
      if (mission.objective.targetItemKind) {
        expect(items.some((item) => item.kind === mission.objective.targetItemKind)).toBe(
          true
        );
      }
      if (mission.objective.targetLocationKind) {
        expect(locations.some((location) => location.kind === mission.objective.targetLocationKind)).toBe(
          true
        );
      }
      if (mission.objective.targetPirateClass) {
        expect(pirates.some((pirate) => pirate.class === mission.objective.targetPirateClass)).toBe(
          true
        );
      }
    }
  });

  it("uses unique ids within each data set", () => {
    const dataSets: Array<Array<{ id: string }>> = [
      items,
      ships,
      modules,
      skills,
      tactics,
      locations,
      routes,
      routeOptions,
      missions,
      pirates
    ];

    for (const records of dataSets) {
      expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
    }
  });

  it("connects all ten locations through the route network", () => {
    expect(locations).toHaveLength(10);

    const neighbors = new Map<string, Set<string>>();
    for (const location of locations) {
      neighbors.set(location.id, new Set());
    }
    for (const route of routes) {
      neighbors.get(route.fromLocationId)?.add(route.toLocationId);
      neighbors.get(route.toLocationId)?.add(route.fromLocationId);
    }

    const visited = new Set<string>();
    const queue = [locations[0].id];
    while (queue.length > 0) {
      const locationId = queue.shift();
      if (!locationId || visited.has(locationId)) {
        continue;
      }
      visited.add(locationId);
      for (const neighbor of neighbors.get(locationId) ?? []) {
        if (!visited.has(neighbor)) {
          queue.push(neighbor);
        }
      }
    }

    expect(visited.size).toBe(10);
  });
});

describe("Swedish data text", () => {
  it("provides a name and description for every data record", () => {
    const records: LocalizedRecord[] = [
      ...items,
      ...ships,
      ...modules,
      ...skills,
      ...tactics,
      ...locations,
      ...routes,
      ...routeOptions,
      ...missions,
      ...pirates
    ];

    expect(records.every(hasSwedishText)).toBe(true);
  });
});
