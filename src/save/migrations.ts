import { GAME_STATE_VERSION } from "../core/state";
import type { GameState } from "../core/state";
import { SaveError } from "./errors";
import { validateGameState } from "./validation";

type VersionedSave = Record<string, unknown> & { version: number };
type Migration = (save: VersionedSave) => VersionedSave;

const migrations: Partial<Record<number, Migration>> = {};

const isVersionedSave = (value: unknown): value is VersionedSave =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "version" in value &&
  typeof value.version === "number" &&
  Number.isInteger(value.version);

export function migrateSave(value: unknown): GameState {
  if (!isVersionedSave(value)) {
    throw new SaveError("unsupported_version");
  }

  let save = value;
  while (save.version < GAME_STATE_VERSION) {
    const migration = migrations[save.version];
    if (!migration) {
      throw new SaveError("unsupported_version");
    }

    const migrated = migration(save);
    if (migrated.version !== save.version + 1) {
      throw new SaveError("invalid_save");
    }
    save = migrated;
  }

  if (save.version !== GAME_STATE_VERSION) {
    throw new SaveError("unsupported_version");
  }
  return validateGameState(save);
}
