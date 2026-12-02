import type {
  GameDefaults,
  Item,
  ItemKind,
  Location,
  LocationKind,
  LocalizedRecord,
  MissionObjective,
  MissionRules,
  MissionTemplate,
  Module,
  ModuleRules,
  Pirate,
  PirateClass,
  RefiningRules,
  Route,
  RouteOption,
  Ship,
  Skill,
  SkillEffect,
  SkillRules,
  Tactic
} from "./types";

type Validator<T> = (value: unknown) => value is T;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isBoolean = (value: unknown): value is boolean =>
  typeof value === "boolean";
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);
const isNumberRecord = (value: unknown): value is Record<string, number> =>
  isRecord(value) && Object.values(value).every(isNumber);

export const isGameDefaults: Validator<GameDefaults> = (
  value
): value is GameDefaults =>
  isRecord(value) &&
  isNumber(value.startingCredits) &&
  isString(value.startingShipId) &&
  isString(value.startingLocationId);

const itemKinds: readonly string[] = ["ore", "component"];
const locationKinds: readonly string[] = [
  "station",
  "planet",
  "belt",
  "danger_zone"
];
const marketAccessValues: readonly string[] = [
  "all",
  "ores_and_components",
  "none"
];
const pirateClasses: readonly string[] = ["light", "medium", "heavy"];

const isItemKind = (value: unknown): value is ItemKind =>
  isString(value) && itemKinds.includes(value);
const isLocationKind = (value: unknown): value is LocationKind =>
  isString(value) && locationKinds.includes(value);
const isPirateClass = (value: unknown): value is PirateClass =>
  isString(value) && pirateClasses.includes(value);

const isLocalizedRecord = (
  value: unknown
): value is Record<string, unknown> & LocalizedRecord =>
  isRecord(value) && isString(value.id) && isString(value.i18nKey);

const isSkillRequirement = (
  value: unknown
): value is { skillId: string; level: number } =>
  isRecord(value) && isString(value.skillId) && isNumber(value.level);

export const isItem: Validator<Item> = (
  value
): value is Item =>
  isLocalizedRecord(value) &&
  isItemKind(value.kind) &&
  isNumber(value.basePriceCr) &&
  isNumber(value.volumeM3) &&
  (value.kind === "ore"
    ? value.refinedFromId === undefined
    : isString(value.refinedFromId));

export const isRefiningRules: Validator<RefiningRules> = (
  value
): value is RefiningRules =>
  isRecord(value) &&
  isNumber(value.baseYieldPerOre) &&
  isNumber(value.maximumYieldPerOre);

export const isShip: Validator<Ship> = (value): value is Ship => {
  if (!isLocalizedRecord(value) || !isRecord(value.slots)) {
    return false;
  }

  const slots = value.slots;
  return (
    isNumber(value.hull) &&
    isNumber(value.shield) &&
    isNumber(value.energy) &&
    isNumber(value.area) &&
    isNumber(slots.weapon) &&
    isNumber(slots.defense) &&
    isNumber(slots.system) &&
    isNumber(slots.tool) &&
    isNumber(value.cargoM3) &&
    isNumber(value.speed) &&
    isNumber(value.priceCr) &&
    (value.skillRequirement === undefined ||
      isSkillRequirement(value.skillRequirement)) &&
    isStringArray(value.startingModuleIds)
  );
};

const moduleEffectKeys = [
  "damagePerTick",
  "shieldBypassFraction",
  "shieldBonus",
  "hullBonus",
  "shieldRepairPerTick",
  "incomingDamageReduction",
  "cargoCapacityBonusFraction",
  "speedBonusFraction",
  "energyBonus",
  "ambushChanceReduction",
  "orePerMinute",
  "oreYieldBonusFraction"
];

const isModuleEffects = (value: unknown) =>
  isRecord(value) &&
  Object.entries(value).every(
    ([key, amount]) => moduleEffectKeys.includes(key) && isNumber(amount)
  );

export const isModule: Validator<Module> = (
  value
): value is Module =>
  isLocalizedRecord(value) &&
  isString(value.slot) &&
  ["weapon", "defense", "system", "tool"].includes(value.slot) &&
  isNumber(value.energy) &&
  isNumber(value.area) &&
  isModuleEffects(value.effects) &&
  isNumberRecord(value.recipe) &&
  isSkillRequirement(value.skillRequirement);

export const isModuleRules: Validator<ModuleRules> = (
  value
): value is ModuleRules =>
  isRecord(value) &&
  isNumber(value.volumeM3) &&
  isRecord(value.manufacturingTimeRangeMinutes) &&
  isNumber(value.manufacturingTimeRangeMinutes.minimum) &&
  isNumber(value.manufacturingTimeRangeMinutes.maximum) &&
  isNumber(value.marketValueMultiplier);

const isSkillEffect = (value: unknown): value is SkillEffect => {
  if (!isRecord(value) || !isString(value.type)) {
    return false;
  }

  switch (value.type) {
    case "ore_yield_bonus":
    case "refining_yield_bonus":
    case "manufacturing_time_reduction":
    case "market_spread_reduction":
    case "mission_reward_bonus":
    case "weapon_damage_bonus":
    case "hit_chance_bonus":
    case "shield_and_hull_bonus":
    case "speed_bonus":
    case "energy_and_area_bonus":
      return isNumber(value.valuePerLevel);
    case "unlock_tactic":
      return isNumber(value.level) && isString(value.tacticId);
    case "unlock_ship":
      return isNumber(value.level) && isString(value.shipId);
    default:
      return false;
  }
};

export const isSkill: Validator<Skill> = (
  value
): value is Skill =>
  isLocalizedRecord(value) &&
  isNumber(value.maxLevel) &&
  Array.isArray(value.effects) &&
  value.effects.every(isSkillEffect);

export const isTactic: Validator<Tactic> = (
  value
): value is Tactic =>
  isLocalizedRecord(value) &&
  ["ownDamageMultiplier", "incomingDamageMultiplier", "baseEscapeChance", "cargoLossFraction"]
    .every((key) => value[key] === undefined || isNumber(value[key]));

export const isSkillRules: Validator<SkillRules> = (
  value
): value is SkillRules =>
  isRecord(value) &&
  isNumber(value.maxLevel) &&
  isNumber(value.trainingBaseMinutes) &&
  isNumber(value.trainingTimeMultiplier);

export const isLocation: Validator<Location> = (
  value
): value is Location => {
  if (
    !isLocalizedRecord(value) ||
    !isLocationKind(value.kind) ||
    !isRecord(value.coordinates) ||
    !isNumber(value.coordinates.x) ||
    !isNumber(value.coordinates.y) ||
    value.coordinates.x < 0 ||
    value.coordinates.x > 100 ||
    value.coordinates.y < 0 ||
    value.coordinates.y > 100 ||
    !isStringArray(value.contentItemIds) ||
    !isStringArray(value.pirateIds) ||
    !isString(value.marketAccess) ||
    !marketAccessValues.includes(value.marketAccess) ||
    !isBoolean(value.missionBoard)
  ) {
    return false;
  }

  const countRange = value.pirateCountRange;
  return (
    (countRange === undefined ||
      (isRecord(countRange) &&
        isNumber(countRange.minimum) &&
        isNumber(countRange.maximum))) &&
    (value.ambushChance === undefined || isNumber(value.ambushChance))
  );
};

export const isRoute: Validator<Route> = (
  value
): value is Route =>
  isLocalizedRecord(value) &&
  isString(value.fromLocationId) &&
  isString(value.toLocationId) &&
  isNumber(value.travelMinutes);

export const isRouteOption: Validator<RouteOption> = (
  value
): value is RouteOption =>
  isLocalizedRecord(value) &&
  isString(value.fromLocationId) &&
  isString(value.toLocationId) &&
  isStringArray(value.locationIds) &&
  isNumber(value.travelMinutes) &&
  (value.risk === "safe" || value.risk === "dangerous");

const isMissionObjective = (
  value: unknown
): value is MissionObjective => {
  if (!isRecord(value)) {
    return false;
  }

  switch (value.type) {
    case "deliver_items":
    case "mine_items":
      return isItemKind(value.targetItemKind);
    case "hunt_pirates":
      return isLocationKind(value.targetLocationKind);
    default:
      return false;
  }
};

export const isMissionTemplate: Validator<MissionTemplate> = (
  value
): value is MissionTemplate =>
  isLocalizedRecord(value) &&
  Array.isArray(value.availableAt) &&
  value.availableAt.every(isLocationKind) &&
  isMissionObjective(value.objective) &&
  (value.destinationKinds === undefined ||
    (Array.isArray(value.destinationKinds) &&
      value.destinationKinds.every(isLocationKind)));

export const isMissionRules: Validator<MissionRules> = (
  value
): value is MissionRules =>
  isRecord(value) &&
  isNumber(value.maxActive) &&
  isNumber(value.generationIntervalMinutes) &&
  isNumber(value.estimatedValueRewardMultiplier) &&
  isNumber(value.negotiationBonusPerLevel) &&
  isBoolean(value.canAwardComponentBonus);

export const isPirate: Validator<Pirate> = (
  value
): value is Pirate =>
  isLocalizedRecord(value) &&
  isPirateClass(value.class) &&
  isNumber(value.hull) &&
  isNumber(value.shield) &&
  isNumber(value.damagePerTick) &&
  isNumber(value.bountyCr);

export function parseArray<T>(
  value: unknown,
  validator: Validator<T>,
  source: string
): T[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${source} must contain an array`);
  }

  const records = value.filter(validator);
  if (records.length !== value.length) {
    throw new TypeError(`${source} contains an invalid record`);
  }
  return records;
}

export function parseRecord<T>(
  value: unknown,
  validator: Validator<T>,
  source: string
): T {
  if (!validator(value)) {
    throw new TypeError(`${source} contains invalid data`);
  }
  return value;
}
