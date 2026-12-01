import { migrateSave } from "./migrations";
import { SaveError } from "./errors";
import { validateGameState } from "./validation";
import type { GameState } from "../core/state";

export const SAVE_STORAGE_KEY = "save.v1";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getStorage(storage?: StorageLike): StorageLike {
  if (storage) {
    return storage;
  }
  try {
    if (typeof localStorage === "undefined") {
      throw new Error("localStorage unavailable");
    }
    return localStorage;
  } catch {
    throw new SaveError("storage_unavailable");
  }
}

export function importSave(text: string): GameState {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new SaveError("invalid_json");
  }
  return migrateSave(value);
}

export function exportSave(state: GameState): string {
  let text: string | undefined;
  try {
    text = JSON.stringify(state, null, 2);
  } catch {
    throw new SaveError("invalid_save");
  }
  if (text === undefined) {
    throw new SaveError("invalid_save");
  }
  validateGameState(JSON.parse(text));
  return text;
}

export function saveGame(state: GameState, storage?: StorageLike): void {
  const text = exportSave(state);
  try {
    getStorage(storage).setItem(SAVE_STORAGE_KEY, text);
  } catch (error) {
    if (error instanceof SaveError) {
      throw error;
    }
    throw new SaveError("storage_unavailable");
  }
}

export function loadGame(storage?: StorageLike): GameState | null {
  let text: string | null;
  try {
    text = getStorage(storage).getItem(SAVE_STORAGE_KEY);
  } catch (error) {
    if (error instanceof SaveError) {
      throw error;
    }
    throw new SaveError("storage_unavailable");
  }
  return text === null ? null : importSave(text);
}

export function importAndSave(
  text: string,
  storage?: StorageLike
): GameState {
  const state = importSave(text);
  saveGame(state, storage);
  return state;
}

export { SaveError } from "./errors";
export type { SaveErrorCode } from "./errors";
