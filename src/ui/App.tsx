import { useRef, useState } from "preact/hooks";
import translations from "../i18n/sv.json";
import { advance, createInitialState } from "../core";
import type { GameState } from "../core";
import {
  loadGame,
  SaveError,
  saveGame
} from "../save";
import { downloadSaveFile, importSaveFile } from "../save/file";

interface Notice {
  text: string;
  isError: boolean;
}

function getErrorText(error: unknown): string {
  if (error instanceof SaveError) {
    return translations.savePage.errors[error.code];
  }
  return translations.savePage.errors.operationFailed;
}

function initialize(): { state: GameState; notice: Notice | null } {
  const now = Date.now();
  try {
    const savedState = loadGame();
    const state = savedState
      ? advance(savedState, now)
      : createInitialState(now);
    saveGame(state);
    return {
      state,
      notice: {
        text: savedState
          ? translations.savePage.loaded
          : translations.savePage.initialized,
        isError: false
      }
    };
  } catch (error) {
    return {
      state: createInitialState(now),
      notice: { text: getErrorText(error), isError: true }
    };
  }
}

export function App() {
  const [initial] = useState(initialize);
  const [state, setState] = useState(initial.state);
  const [notice, setNotice] = useState(initial.notice);
  const importInput = useRef<HTMLInputElement>(null);

  const saveState = (nextState: GameState, successMessage: string) => {
    try {
      saveGame(nextState);
      setState(nextState);
      setNotice({ text: successMessage, isError: false });
    } catch (error) {
      setNotice({ text: getErrorText(error), isError: true });
    }
  };

  const exportState = () => {
    try {
      downloadSaveFile(state);
      setNotice({
        text: translations.savePage.exported,
        isError: false
      });
    } catch (error) {
      setNotice({ text: getErrorText(error), isError: true });
    }
  };

  const resetState = () => {
    saveState(
      createInitialState(Date.now()),
      translations.savePage.resetComplete
    );
  };

  const importFile = async (event: Event) => {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0];
    if (!file) {
      return;
    }

    try {
      const importedState = await importSaveFile(file);
      setState(importedState);
      setNotice({
        text: translations.savePage.imported,
        isError: false
      });
    } catch (error) {
      const message =
        error instanceof SaveError
          ? getErrorText(error)
          : translations.savePage.errors.fileReadFailed;
      setNotice({ text: message, isError: true });
    } finally {
      input.value = "";
    }
  };

  return (
    <main>
      <h1>{translations.app.title}</h1>
      <section class="save-tools" aria-labelledby="save-tools-title">
        <h2 id="save-tools-title">{translations.savePage.title}</h2>
        <p>{translations.savePage.description}</p>
        <div class="save-tools__buttons">
          <button
            type="button"
            onClick={() =>
              saveState(state, translations.savePage.saved)
            }
          >
            {translations.savePage.save}
          </button>
          <button type="button" onClick={exportState}>
            {translations.savePage.export}
          </button>
          <button
            type="button"
            onClick={() => importInput.current?.click()}
          >
            {translations.savePage.import}
          </button>
          <button type="button" onClick={resetState}>
            {translations.savePage.reset}
          </button>
          <input
            ref={importInput}
            class="save-tools__file"
            type="file"
            accept=".json,application/json"
            onChange={importFile}
          />
        </div>
        {notice && (
          <p role={notice.isError ? "alert" : "status"} aria-live="polite">
            {notice.text}
          </p>
        )}
      </section>
    </main>
  );
}
