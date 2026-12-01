import itemsData from "./items.json";
import gameData from "./game.json";
import locationsData from "./locations.json";
import missionsData from "./missions.json";
import modulesData from "./modules.json";
import piratesData from "./pirates.json";
import routesData from "./routes.json";
import shipsData from "./ships.json";
import skillsData from "./skills.json";
import type {
  GameDefaults,
  Item,
  Location,
  MissionRules,
  MissionTemplate,
  Module,
  ModuleRules,
  Pirate,
  RefiningRules,
  Route,
  RouteOption,
  Ship,
  Skill,
  SkillRules,
  Tactic
} from "./types";
import {
  isGameDefaults,
  isItem,
  isLocation,
  isMissionRules,
  isMissionTemplate,
  isModule,
  isModuleRules,
  isPirate,
  isRefiningRules,
  isRoute,
  isRouteOption,
  isShip,
  isSkill,
  isSkillRules,
  isTactic,
  parseArray,
  parseRecord
} from "./validation";

export const gameDefaults: GameDefaults = parseRecord(
  gameData,
  isGameDefaults,
  "game.json"
);
export const items: Item[] = parseArray(
  itemsData.items,
  isItem,
  "items.json items"
);
export const refiningRules: RefiningRules = parseRecord(
  itemsData.refiningRules,
  isRefiningRules,
  "items.json refining rules"
);
export const ships: Ship[] = parseArray(shipsData, isShip, "ships.json");
export const modules: Module[] = parseArray(
  modulesData.modules,
  isModule,
  "modules.json"
);
export const moduleRules: ModuleRules = parseRecord(
  modulesData.rules,
  isModuleRules,
  "modules.json rules"
);
export const skills: Skill[] = parseArray(
  skillsData.skills,
  isSkill,
  "skills.json"
);
export const tactics: Tactic[] = parseArray(
  skillsData.tactics,
  isTactic,
  "skills.json tactics"
);
export const skillRules: SkillRules = parseRecord(
  skillsData.rules,
  isSkillRules,
  "skills.json rules"
);
export const locations: Location[] = parseArray(
  locationsData,
  isLocation,
  "locations.json"
);
export const routes: Route[] = parseArray(
  routesData.routes,
  isRoute,
  "routes.json routes"
);
export const routeOptions: RouteOption[] = parseArray(
  routesData.options,
  isRouteOption,
  "routes.json options"
);
export const missions: MissionTemplate[] = parseArray(
  missionsData.templates,
  isMissionTemplate,
  "missions.json templates"
);
export const missionRules: MissionRules = parseRecord(
  missionsData.rules,
  isMissionRules,
  "missions.json rules"
);
export const pirates: Pirate[] = parseArray(piratesData, isPirate, "pirates.json");
