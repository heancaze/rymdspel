export type ItemKind = "ore" | "component";
export type ModuleSlot = "weapon" | "defense" | "system" | "tool";
export type LocationKind = "station" | "planet" | "belt" | "danger_zone";
export type MarketAccess = "all" | "ores_and_components" | "none";
export type PirateClass = "light" | "medium" | "heavy";

export interface LocalizedRecord {
  id: string;
  i18nKey: string;
}

export interface GameDefaults {
  startingCredits: number;
  startingShipId: string;
  startingLocationId: string;
}

export interface Item extends LocalizedRecord {
  kind: ItemKind;
  basePriceCr: number;
  volumeM3: number;
  refinedFromId?: string;
}

export interface RefiningRules {
  baseYieldPerOre: number;
  maximumYieldPerOre: number;
}

export interface SkillRequirement {
  skillId: string;
  level: number;
}

export interface Ship extends LocalizedRecord {
  hull: number;
  shield: number;
  energy: number;
  area: number;
  slots: Record<ModuleSlot, number>;
  cargoM3: number;
  speed: number;
  priceCr: number;
  skillRequirement?: SkillRequirement;
  startingModuleIds: string[];
}

export interface ModuleEffects {
  damagePerTick?: number;
  shieldBypassFraction?: number;
  shieldBonus?: number;
  hullBonus?: number;
  shieldRepairPerTick?: number;
  incomingDamageReduction?: number;
  cargoCapacityBonusFraction?: number;
  speedBonusFraction?: number;
  energyBonus?: number;
  ambushChanceReduction?: number;
  orePerMinute?: number;
  oreYieldBonusFraction?: number;
}

export interface Module extends LocalizedRecord {
  slot: ModuleSlot;
  energy: number;
  area: number;
  effects: ModuleEffects;
  recipe: Record<string, number>;
  skillRequirement: SkillRequirement;
}

export interface ModuleRules {
  volumeM3: number;
  manufacturingTimeRangeMinutes: {
    minimum: number;
    maximum: number;
  };
  marketValueMultiplier: number;
}

export type SkillEffect =
  | { type: "ore_yield_bonus"; valuePerLevel: number }
  | { type: "refining_yield_bonus"; valuePerLevel: number }
  | { type: "manufacturing_time_reduction"; valuePerLevel: number }
  | { type: "market_spread_reduction"; valuePerLevel: number }
  | { type: "mission_reward_bonus"; valuePerLevel: number }
  | { type: "weapon_damage_bonus"; valuePerLevel: number }
  | { type: "hit_chance_bonus"; valuePerLevel: number }
  | { type: "shield_and_hull_bonus"; valuePerLevel: number }
  | { type: "speed_bonus"; valuePerLevel: number }
  | { type: "energy_and_area_bonus"; valuePerLevel: number }
  | { type: "unlock_tactic"; level: number; tacticId: string }
  | { type: "unlock_ship"; level: number; shipId: string };

export interface Skill extends LocalizedRecord {
  maxLevel: number;
  effects: SkillEffect[];
}

export interface Tactic extends LocalizedRecord {
  ownDamageMultiplier?: number;
  incomingDamageMultiplier?: number;
  baseEscapeChance?: number;
  cargoLossFraction?: number;
}

export interface SkillRules {
  maxLevel: number;
  trainingBaseMinutes: number;
  trainingTimeMultiplier: number;
}

export interface Location extends LocalizedRecord {
  kind: LocationKind;
  coordinates: { x: number; y: number };
  contentItemIds: string[];
  pirateIds: string[];
  pirateCountRange?: {
    minimum: number;
    maximum: number;
  };
  ambushChance?: number;
  marketAccess: MarketAccess;
  missionBoard: boolean;
}

export interface Route extends LocalizedRecord {
  fromLocationId: string;
  toLocationId: string;
  travelMinutes: number;
}

export interface RouteOption extends LocalizedRecord {
  fromLocationId: string;
  toLocationId: string;
  locationIds: string[];
  travelMinutes: number;
  risk: "safe" | "dangerous";
}

export interface MissionObjective {
  type: "deliver_items" | "mine_items" | "hunt_pirates";
  targetItemKind?: ItemKind;
  targetLocationKind?: LocationKind;
  targetPirateClass?: PirateClass;
}

export interface MissionTemplate extends LocalizedRecord {
  availableAt: LocationKind[];
  objective: MissionObjective;
  destinationKinds?: LocationKind[];
}

export interface MissionRules {
  maxActive: number;
  generationIntervalMinutes: number;
  estimatedValueRewardMultiplier: number;
  negotiationBonusPerLevel: number;
  canAwardComponentBonus: boolean;
}

export interface Pirate extends LocalizedRecord {
  class: PirateClass;
  hull: number;
  shield: number;
  damagePerTick: number;
  bountyCr: number;
}
