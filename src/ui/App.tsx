import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { locations, ships } from "../data";
import translations from "../i18n/sv.json";
import {
  advance,
  createInitialState,
  getTravelRoutes,
  startTravel,
  TravelError
} from "../core";
import type { GameState, RouteChoice } from "../core";
import { MapCanvas } from "../map/MapCanvas";
import { loadGame, SaveError, saveGame } from "../save";

type TabId = "map" | "ship" | "market" | "skills" | "missions";

interface Notice {
  text: string;
  isError: boolean;
}

const tabIds: TabId[] = ["map", "ship", "market", "skills", "missions"];

function getErrorText(error: unknown): string {
  if (error instanceof SaveError) {
    return translations.savePage.errors[error.code];
  }
  if (error instanceof TravelError) {
    return translations.gameUI.travelErrors[error.code];
  }
  return translations.savePage.errors.operationFailed;
}

function getOrderDestination(state: GameState): string | null {
  const destinationId = state.jobs.shipOrder?.payload?.destinationId;
  return typeof destinationId === "string" ? destinationId : null;
}

function getOrderPath(state: GameState): string[] {
  const path = state.jobs.shipOrder?.payload?.path;
  if (!Array.isArray(path)) {
    return [];
  }
  const locationIds = path.filter(
    (locationId): locationId is string => typeof locationId === "string"
  );
  return locationIds.length === path.length ? locationIds : [];
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function formatMinutes(minutes: number): string {
  return new Intl.NumberFormat("sv-SE", {
    maximumFractionDigits: 1
  }).format(minutes);
}

function initialize(): { state: GameState; notice: Notice | null } {
  const now = Date.now();
  try {
    const savedState = loadGame();
    const wasTraveling =
      savedState?.jobs.shipOrder?.type === "travel" &&
      savedState.jobs.shipOrder.endAt <= now;
    const state = savedState
      ? advance(savedState, now)
      : createInitialState(now);
    saveGame(state);
    return {
      state,
      notice: wasTraveling
        ? { text: translations.gameUI.notices.travelArrived, isError: false }
        : null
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
  const stateRef = useRef(initial.state);
  const [notice, setNotice] = useState(initial.notice);
  const [displayNow, setDisplayNow] = useState(initial.state.now);
  const [activeTab, setActiveTab] = useState<TabId>("map");
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null
  );
  const [choosingRoute, setChoosingRoute] = useState(false);
  const [routeChoice, setRouteChoice] = useState<RouteChoice>("fastest");

  const locationNames = useMemo(
    () =>
      Object.fromEntries(
        locations.map((location) => [
          location.id,
          translations.locations[
            location.id as keyof typeof translations.locations
          ].name
        ])
      ),
    []
  );
  const locationDescriptions = useMemo(
    () =>
      Object.fromEntries(
        locations.map((location) => [
          location.id,
          translations.locations[
            location.id as keyof typeof translations.locations
          ].description
        ])
      ),
    []
  );
  const activeShip = state.ships.find((ship) => ship.id === state.activeShipId);
  const shipDefinition = activeShip
    ? ships.find((ship) => ship.id === activeShip.typeId)
    : undefined;
  const selectedLocation = locations.find(
    (location) => location.id === selectedLocationId
  );
  const routePlans =
    selectedLocation &&
    selectedLocation.id !== state.location &&
    state.jobs.shipOrder === null &&
    activeShip &&
    shipDefinition
      ? getTravelRoutes(
        state.location,
        selectedLocation.id,
        shipDefinition.speed,
        activeShip.fittedModuleIds
      )
    : null;
  const plansDiffer =
    routePlans !== null &&
    routePlans.fastest.path.join(":") !== routePlans.safest.path.join(":");
  const highlightedPath = choosingRoute && routePlans
    ? routePlans[routeChoice].path
    : getOrderPath(state);
  const orderEndAt = state.jobs.shipOrder?.endAt;

  useEffect(() => {
    setDisplayNow(Date.now());
    if (orderEndAt === undefined) {
      return;
    }

    const timer = window.setInterval(() => {
      const now = Date.now();
      setDisplayNow(now);
      const currentState = stateRef.current;
      const currentOrder = currentState.jobs.shipOrder;
      if (!currentOrder || currentOrder.endAt > now) {
        return;
      }

      const arrivedState = advance(currentState, now);
      stateRef.current = arrivedState;
      setState(arrivedState);
      setSelectedLocationId(null);
      setChoosingRoute(false);
      try {
        saveGame(arrivedState);
        setNotice({
          text: translations.gameUI.notices.travelArrived,
          isError: false
        });
      } catch (error) {
        setNotice({ text: getErrorText(error), isError: true });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [orderEndAt]);

  const saveState = (nextState: GameState, successMessage: string) => {
    try {
      saveGame(nextState);
      stateRef.current = nextState;
      setState(nextState);
      setDisplayNow(Date.now());
      setNotice({ text: successMessage, isError: false });
    } catch (error) {
      setNotice({ text: getErrorText(error), isError: true });
    }
  };

  const selectLocation = (locationId: string) => {
    setSelectedLocationId(locationId);
    setChoosingRoute(false);
    setRouteChoice("fastest");
    setNotice(null);
  };

  const confirmTravel = () => {
    if (!selectedLocationId) {
      return;
    }
    try {
      const nextState = startTravel(
        state,
        selectedLocationId,
        routeChoice,
        Date.now()
      );
      saveState(nextState, translations.gameUI.notices.travelStarted);
    } catch (error) {
      setNotice({ text: getErrorText(error), isError: true });
    }
  };

  const currentLocationName = locationNames[state.location] ?? state.location;
  const destinationId = getOrderDestination(state);
  const destinationName = destinationId
    ? locationNames[destinationId] ?? destinationId
    : null;
  const activeOrder = state.jobs.shipOrder;

  return (
    <div class="game-shell">
      <header class="top-bar">
        <div class="top-bar__summary">
          <div>
            <span class="top-bar__label">{translations.gameUI.credits}</span>
            <strong>{state.credits.toLocaleString("sv-SE")}</strong>
          </div>
          <div>
            <span class="top-bar__label">{translations.gameUI.location}</span>
            <strong>
              {destinationName
                ? `${currentLocationName} → ${destinationName}`
                : currentLocationName}
            </strong>
          </div>
        </div>
        <div class="top-bar__order" aria-live="polite">
          <span class="top-bar__label">{translations.gameUI.activeOrder}</span>
          {activeOrder && destinationName ? (
            <strong>
              {translations.gameUI.travellingTo} {destinationName} ·{" "}
              {formatCountdown(activeOrder.endAt - displayNow)}
            </strong>
          ) : (
            <strong>{translations.gameUI.noActiveOrder}</strong>
          )}
        </div>
      </header>

      <main class="game-content">
        {activeTab === "map" ? (
          <section class="map-page" aria-label={translations.gameUI.navigation.map}>
            <MapCanvas
              mapLocationLabels={translations.gameUI.map.locationLabels}
              locationNames={locationNames}
              selectedLocationId={selectedLocationId}
              highlightedPath={highlightedPath}
              onSelectLocation={selectLocation}
              ariaLabel={translations.gameUI.map.label}
            />
            {selectedLocation && (
              <section class="location-panel" aria-live="polite">
                <div class="location-panel__heading">
                  <div>
                    <h2>{locationNames[selectedLocation.id]}</h2>
                    <p>{locationDescriptions[selectedLocation.id]}</p>
                  </div>
                  <button
                    class="icon-button"
                    type="button"
                    aria-label={translations.gameUI.map.closePanel}
                    onClick={() => {
                      setSelectedLocationId(null);
                      setChoosingRoute(false);
                    }}
                  >
                    ×
                  </button>
                </div>
                {state.jobs.shipOrder ? (
                  <p>{translations.gameUI.map.shipInTransit}</p>
                ) : selectedLocation.id === state.location ? (
                  <p>{translations.gameUI.map.currentlyHere}</p>
                ) : !choosingRoute ? (
                  <button
                    class="primary-button"
                    type="button"
                    onClick={() => setChoosingRoute(true)}
                  >
                    {translations.gameUI.map.travelTo}
                  </button>
                ) : routePlans ? (
                  <>
                    <h3>{translations.gameUI.map.selectRoute}</h3>
                    <div class="route-options">
                      {(plansDiffer
                        ? [
                            {
                              choice: "fastest" as const,
                              plan: routePlans.fastest,
                              label: translations.gameUI.map.fastest
                            },
                            {
                              choice: "safest" as const,
                              plan: routePlans.safest,
                              label: translations.gameUI.map.safest
                            }
                          ]
                        : [
                            {
                              choice: "fastest" as const,
                              plan: routePlans.fastest,
                              label: translations.gameUI.map.fastestAndSafest
                            }
                          ]
                      ).map(({ choice, plan, label }) => (
                        <button
                          key={choice}
                          class="route-option"
                          type="button"
                          aria-pressed={routeChoice === choice}
                          onClick={() => setRouteChoice(choice)}
                        >
                          <strong>{label}</strong>
                          <span>
                            {formatMinutes(plan.travelMinutes)}{" "}
                            {translations.gameUI.map.minutesShort}
                          </span>
                          <span>
                            {translations.gameUI.map.dangerZones}:{" "}
                            {plan.dangerZoneIds.length === 0
                              ? translations.gameUI.map.noDangerZones
                              : plan.dangerZoneIds
                                  .map((id) => locationNames[id])
                                  .join(", ")}
                          </span>
                          <span>
                            {translations.gameUI.map.ambushChance}:{" "}
                            {Math.round(plan.ambushChance * 100)}
                            {translations.gameUI.map.percent}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      class="primary-button"
                      type="button"
                      onClick={confirmTravel}
                    >
                      {translations.gameUI.map.confirmTravel}
                    </button>
                  </>
                ) : null}
              </section>
            )}
            {notice && (
              <p
                class={`game-notice${notice.isError ? " game-notice--error" : ""}`}
                role={notice.isError ? "alert" : "status"}
                aria-live="polite"
              >
                {notice.text}
              </p>
            )}
          </section>
        ) : (
          <section class="coming-soon">
            <h1>{translations.gameUI.navigation[activeTab]}</h1>
            <p>{translations.gameUI.comingSoon}</p>
          </section>
        )}
      </main>

      <nav class="bottom-nav" aria-label={translations.gameUI.navigationLabel}>
        {tabIds.map((tabId) => (
          <button
            key={tabId}
            type="button"
            class={activeTab === tabId ? "bottom-nav__tab is-active" : "bottom-nav__tab"}
            aria-current={activeTab === tabId ? "page" : undefined}
            onClick={() => setActiveTab(tabId)}
          >
            {translations.gameUI.navigation[tabId]}
          </button>
        ))}
      </nav>
    </div>
  );
}
