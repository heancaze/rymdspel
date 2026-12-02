import { useLayoutEffect, useRef } from "preact/hooks";
import { locations, routes } from "../data";
import type { LocationKind } from "../data/types";

interface MapCanvasProps {
  ariaLabel: string;
  mapLocationLabels: Record<string, string>;
  locationNames: Record<string, string>;
  selectedLocationId: string | null;
  highlightedPath: string[];
  onSelectLocation: (locationId: string) => void;
}

const colors: Record<LocationKind, string> = {
  station: "#81c7d4",
  planet: "#d8c68a",
  belt: "#b5d89c",
  danger_zone: "#e67c76"
};

const symbols: Record<LocationKind, string> = {
  station: "S",
  planet: "P",
  belt: "B",
  danger_zone: "!"
};

export function MapCanvas({
  ariaLabel,
  mapLocationLabels,
  locationNames,
  selectedLocationId,
  highlightedPath,
  onSelectLocation
}: MapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }

    const draw = () => {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(bounds.width * pixelRatio));
      canvas.height = Math.max(1, Math.round(bounds.height * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, bounds.width, bounds.height);

      const point = (locationId: string) => {
        const location = locations.find((entry) => entry.id === locationId);
        if (!location) {
          return null;
        }
        return {
          x: (location.coordinates.x / 100) * bounds.width,
          y: (location.coordinates.y / 100) * bounds.height
        };
      };

      const highlightedPairs = new Set(
        highlightedPath.slice(1).map((locationId, index) =>
          [highlightedPath[index], locationId].sort().join(":")
        )
      );
      for (const route of routes) {
        const from = point(route.fromLocationId);
        const to = point(route.toLocationId);
        if (!from || !to) {
          continue;
        }
        const pair = [route.fromLocationId, route.toLocationId]
          .sort()
          .join(":");
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.strokeStyle = highlightedPairs.has(pair) ? "#f2f5f7" : "#53636d";
        context.lineWidth = highlightedPairs.has(pair) ? 3 : 1.5;
        context.stroke();
      }

      for (const location of locations) {
        const coordinates = point(location.id);
        if (!coordinates) {
          continue;
        }
        context.beginPath();
        context.fillStyle = colors[location.kind];
        context.strokeStyle =
          selectedLocationId === location.id ? "#ffffff" : "#101820";
        context.lineWidth = selectedLocationId === location.id ? 4 : 2;
        context.arc(coordinates.x, coordinates.y, 13, 0, 2 * Math.PI);
        context.fill();
        context.stroke();
        context.fillStyle = "#101820";
        context.font = "bold 14px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(symbols[location.kind], coordinates.x, coordinates.y);
        context.fillStyle = "#f2f5f7";
        context.font = "16px system-ui";
        context.textBaseline = "top";
        context.fillText(
          mapLocationLabels[location.id] ?? location.id,
          coordinates.x,
          coordinates.y + 16,
          Math.max(58, bounds.width / 5)
        );
      }
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [
    ariaLabel,
    highlightedPath,
    locationNames,
    mapLocationLabels,
    selectedLocationId
  ]);

  return (
    <div class="map-canvas" role="group" aria-label={ariaLabel}>
      <canvas ref={canvasRef} aria-hidden="true" />
      {locations.map((location) => (
        <button
          key={location.id}
          type="button"
          class={`map-node map-node--${location.kind}`}
          style={{
            left: `${location.coordinates.x}%`,
            top: `${location.coordinates.y}%`
          }}
          aria-label={locationNames[location.id] ?? location.id}
          aria-pressed={selectedLocationId === location.id}
          onClick={() => onSelectLocation(location.id)}
        >
          <span aria-hidden="true">{symbols[location.kind]}</span>
        </button>
      ))}
    </div>
  );
}
