import { describe, expect, it } from "vitest";
import { createInitialState } from "../core";
import {
  exportSave,
  importAndSave,
  importSave,
  loadGame,
  SAVE_STORAGE_KEY,
  SaveError,
  saveGame
} from "./index";
import { importSaveFile } from "./file";
import type { StorageLike } from "./index";

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe("save storage and file round trip", () => {
  it("saves, loads, exports, and imports identical state", () => {
    const state = createInitialState(123456, 987);
    const storage = new MemoryStorage();

    expect(loadGame(storage)).toBeNull();
    saveGame(state, storage);

    expect(storage.getItem(SAVE_STORAGE_KEY)).toBe(exportSave(state));
    expect(loadGame(storage)).toEqual(state);
    expect(importSave(exportSave(state))).toEqual(state);
  });

  it("imports a file through the save layer", async () => {
    const state = createInitialState(123456, 987);
    const storage = new MemoryStorage();

    await expect(
      importSaveFile({ text: async () => exportSave(state) }, storage)
    ).resolves.toEqual(state);
    expect(loadGame(storage)).toEqual(state);
  });

  it("rejects malformed or unsupported files without replacing the current save", () => {
    const state = createInitialState(123456, 987);
    const storage = new MemoryStorage();
    saveGame(state, storage);
    const originalSave = storage.getItem(SAVE_STORAGE_KEY);

    expect(() => importAndSave("{", storage)).toThrow(SaveError);
    expect(storage.getItem(SAVE_STORAGE_KEY)).toBe(originalSave);

    expect(() =>
      importAndSave(JSON.stringify({ version: 999 }), storage)
    ).toThrow(SaveError);
    expect(storage.getItem(SAVE_STORAGE_KEY)).toBe(originalSave);
    expect(loadGame(storage)).toEqual(state);
  });

  it("returns a friendly error code for structurally invalid game data", () => {
    const state = createInitialState(123456, 987);
    const invalidSave = { ...state, credits: "not a number" };

    try {
      importSave(JSON.stringify(invalidSave));
      throw new Error("Expected invalid save to be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(SaveError);
      if (error instanceof SaveError) {
        expect(error.code).toBe("invalid_save");
      }
    }
  });
});
