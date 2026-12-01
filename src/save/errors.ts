export type SaveErrorCode =
  | "invalid_json"
  | "invalid_save"
  | "unsupported_version"
  | "storage_unavailable";

export class SaveError extends Error {
  constructor(readonly code: SaveErrorCode) {
    super(code);
    this.name = "SaveError";
  }
}
