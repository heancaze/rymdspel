import type { GameState } from "../core";
import {
  exportSave,
  importAndSave
} from "./index";
import type { StorageLike } from "./index";

export async function importSaveFile(
  file: Pick<File, "text">,
  storage?: StorageLike
): Promise<GameState> {
  return importAndSave(await file.text(), storage);
}

export function downloadSaveFile(state: GameState): void {
  const file = new Blob([exportSave(state)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "rymdspel-save.json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
