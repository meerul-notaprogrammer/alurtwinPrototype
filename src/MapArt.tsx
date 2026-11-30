import { useId, type KeyboardEvent, type ReactNode } from "react";
import Icon from "./Icon";

export type Incident = "quiet" | "review" | "closed";
export type MapFeature = "road" | "sensor" | "report" | "shelter";
export type MapLayers = {
  flood: boolean;
  roads: boolean;
  sensors: boolean;
  reports: boolean;
  shelters: boolean;
};
export type MapVariant = "full" | "feature" | "hero" | "detail" | "compact" | "thumb";

export const noLayers: MapLayers = {
  flood: false,
  roads: false,
  sensors: false,
  reports: false,
  shelters: false,
};

export const allLayers: MapLayers = {
  flood: true,
  roads: true,
  sensors: true,
  reports: true,
  shelters: true,
};

// One 390 × 844 world. Each variant shows a window of it; `slice` makes the
// window fill its container so the map never letterboxes.
const viewBoxes: Record<MapVariant, string> = {
  full: "0 0 390 844",
  feature: "0 190 390 470",
  hero: "0 150 390 400",
  detail: "0 230 390 330",
  compact: "0 290 390 260",
  thumb: "0 290 390 260",
};

const ROAD_A = "M-20 300 C60 320 120 345 196 410 S330 490 420 490"; // Jalan Batu Belah
const ROAD_B = "M80 -10 C108 200 100 330 146 420 S210 640 200 860"; // Jalan Sungai
const ROAD_C = "M262 -10 C248 180 255 300 292 380 S345 560 340 860"; // Jalan Sentosa
const ROAD_D = "M-20 210 C120 230 260 190 420 220"; // Persiaran Batu Belah
const LANE = "M-20 438 L146 420"; // Lorong Dewan
const RIVER = "M-40 600 C60 520 130 650 220 570 S350 480 430 530";
// Sub-section of ROAD_A between the two flooded junctions; traced along the road curve.
const CLOSURE = "M141 368 C152 375 175 393 196 410 C210 421 235 442 267 459";
const FLOOD =
  "M120 350 C165 330 225 370 262 410 C300 448 340 460 362 466 C352 510 300 528 246 510 C196 494 160 450 108 420 C96 396 102 362 120 350 Z";
const ALT_ROUTE = "M64 432 L146 420 C120 370 106 300 102 226 C200 228 300 200 420 216";
const ROADS = [ROAD_D, ROAD_B, ROAD_C, ROAD_A, LANE];

function interactiveProps(label: string, onActivate?: () => void) {
  if (!onActivate) return { "aria-hidden": true as const };
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: onActivate,
    onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate();
      }
    },
  };
}

function Marker({
  x,
  y,
  kind,
  shape,
  icon,
  label,
  onActivate,
}: {
  x: number;
  y: number;
  kind: Exclude<MapFeature, "road">;
  shape: "circle" | "diamond" | "square";
  icon: string;
  label: string;
  onActivate?: () => void;
}) {
  let body: ReactNode;
  let ring: ReactNode;
  if (shape === "circle") {
    body = <circle className="marker-body" r="16" />;
    ring = <circle className="marker-ring" r="21" />;
  } else if (shape === "diamond") {
    body = (
      <rect
        className="marker-body"
        x="-14"
        y="-14"
        width="28"
        height="28"
        rx="6"
        transform="rotate(45)"
      />
    );
    ring = (
      <rect
        className="marker-ring"
        x="-19"
        y="-19"
        width="38"
        height="38"
        rx="9"
        transform="rotate(45)"
      />
    );
  } else {
    body = <rect className="marker-body" x="-16" y="-16" width="32" height="32" rx="9" />;
    ring = <rect className="marker-ring" x="-21" y="-21" width="42" height="42" rx="13" />;
  }
  return (
    <g
      className={`svg-marker svg-marker-${kind}`}
      transform={`translate(${x} ${y})`}
      {...interactiveProps(label, onActivate)}
    >
      <circle className="marker-hit" r="24" />
      {ring}
      {body}
      <g className="marker-icon" transform="translate(-9 -9)">
        <Icon name={icon} size={18} stroke={2.2} />
      </g>
    </g>
  );
}

export default function MapArt({
  incident,
  variant = "compact",
  layers = allLayers,
  showAlt = false,
  onSelect,
  pin,
}: {
  incident: Incident;
  variant?: MapVariant;
  layers?: MapLayers;
  showAlt?: boolean;
  onSelect?: (feature: MapFeature) => void;
  /** Setup mode: light map centred on a selected area with an alert radius. */
  pin?: { x: number; y: number; label: string };
}) {
  const id = useId().replace(/:/g, "");
  const labels = variant !== "thumb";
  const active = incident !== "quiet";
  const closed = incident === "closed";
  const select = (feature: MapFeature) => (onSelect ? () => onSelect(feature) : undefined);
  const description = pin
    ? `Map centred on ${pin.label}, showing the area you will get updates for.`
    : active
      ? `Map of Batu Belah. Jalan Batu Belah is ${closed ? "closed, field confirmed" : "under review"}. A flood area covers the road near Sungai Batu Belah.`
      : "Map of Batu Belah. No active flood areas or road closures.";

  return (
    <div className={`map-art map-${variant} ${pin ? "map-light" : ""}`}>
      <svg
        viewBox={pin ? `0 ${pin.y - 160} 390 320` : viewBoxes[variant]}
        preserveAspectRatio="xMidYMid slice"
        role="group"
        aria-label={description}
      >
        <defs>
          <pattern id={`grid-${id}`} width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M26 0H0v26" fill="none" stroke="currentColor" strokeOpacity="0.06" />
          </pattern>
          <pattern
            id={`hatch-${id}`}
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(40)"
          >
            <line x1="0" y1="0" x2="0" y2="9" className="hatch-line" />
          </pattern>
        </defs>

        <rect x="-40" y="-40" width="470" height="924" className="map-base" />
        <rect
          x="-40"
          y="-40"
          width="470"
          height="924"
          fill={`url(#grid-${id})`}
          className="map-grid"
        />

        <path d={RIVER} className="river" />
        <path d={RIVER} className="river-glow" />

        {ROADS.map((d) => (
          <path key={`c${d}`} d={d} className={d === LANE ? "road-casing lane" : "road-casing"} />
        ))}
        {ROADS.map((d) => (
          <path key={`r${d}`} d={d} className={d === LANE ? "road lane" : "road"} />
        ))}

        {active && layers.flood && (
          <g aria-hidden="true">
            <path d={FLOOD} className="flood-fill" />
            <path d={FLOOD} fill={`url(#hatch-${id})`} />
            <path d={FLOOD} className="flood-edge" />
          </g>
        )}

        {showAlt && <path d={ALT_ROUTE} className="alt-route" aria-hidden="true" />}

        {active && layers.roads && (
          <g
            className="closure-group"
            {...interactiveProps("Jalan Batu Belah road status", select("road"))}
          >
            <path d={CLOSURE} className="closure-target" />
            <path d={CLOSURE} className={`closure closure-${incident}`} />
          </g>
        )}

        <g className="drain" aria-hidden="true">
          {[
            [184, 448],
            [300, 488],
          ].map(([x, y]) => (
            <g key={x} transform={`translate(${x - 6} ${y - 6})`}>
              <rect width="12" height="12" rx="2.5" />
              <path d="M3 4h6M3 6h6M3 8h6" />
            </g>
          ))}
        </g>

        {labels && (
          <g aria-hidden="true">
            {variant !== "hero" && variant !== "detail" && (
              <>
                <text x="150" y="203" className="map-label">
                  Persiaran Batu Belah
                </text>
                <text x="96" y="262" className="map-label" transform="rotate(-84 96 262)">
                  Jalan Sungai
                </text>
              </>
            )}
            {variant !== "detail" && !pin && (
              <text x="268" y="236" className="map-label" transform="rotate(84 268 236)">
                Jalan Sentosa
              </text>
            )}
            <text x="236" y="590" className="map-label river-label">
              Sungai Batu Belah
            </text>
            {variant !== "detail" && !pin && (
              <g className="landmark" transform="translate(286 282)">
                <rect width="78" height="38" rx="9" />
                <text x="9" y="16">
                  Klinik
                </text>
                <text x="9" y="30">
                  Batu Belah
                </text>
              </g>
            )}
            <text x="64" y="472" className="map-label landmark-name" textAnchor="middle">
              Community Hall
            </text>
          </g>
        )}

        {layers.shelters && (
          <Marker
            x={64}
            y={432}
            kind="shelter"
            shape="square"
            icon="shelter"
            label="Sample shelter: Batu Belah Community Hall"
            onActivate={select("shelter")}
          />
        )}
        {active && layers.reports && (
          <Marker
            x={165}
            y={432}
            kind="report"
            shape="diamond"
            icon="report"
            label="Community report: water across one lane"
            onActivate={select("report")}
          />
        )}
        {layers.sensors && (
          <g>
            <Marker
              x={128}
              y={505}
              kind="sensor"
              shape="circle"
              icon="sensor"
              label={`Water sensor S-04: ${active ? "0.84 metres and rising" : "0.31 metres, steady"}`}
              onActivate={select("sensor")}
            />
            {labels && (
              <g transform="translate(150 494)" aria-hidden="true">
                <rect width="104" height="22" rx="7" className="reading-pill" />
                <text x="8" y="15" className="reading-text">
                  {active ? "S-04 · 0.84 m ↑" : "S-04 · 0.31 m"}
                </text>
              </g>
            )}
          </g>
        )}

        {active && layers.roads && labels && (
          <g
            className={`callout callout-${incident}`}
            transform="translate(214 334)"
            {...interactiveProps(
              `Jalan Batu Belah: ${closed ? "road closed, field confirmed" : "under review"}`,
              select("road"),
            )}
          >
            <line className="callout-leader" x1="16" y1="46" x2="8" y2="97" />
            <circle className="callout-dot" cx="8" cy="97" r="5" />
            <rect className="marker-ring" x="-4" y="-4" width="164" height="54" rx="15" />
            <rect className="callout-body" width="156" height="46" rx="12" />
            <g className="marker-icon" transform="translate(11 11)">
              <Icon name={closed ? "barrier" : "alert"} size={24} stroke={2} />
            </g>
            <text className="callout-title" x="44" y="20">
              Jalan Batu Belah
            </text>
            <text className="callout-status" x="44" y="36">
              {closed ? "Road closed" : "Under review"}
            </text>
          </g>
        )}
        {pin && (
          <g className="area-pin" aria-hidden="true">
            <circle cx={pin.x} cy={pin.y} r="92" className="area-radius" />
            <circle cx={pin.x} cy={pin.y} r="6" className="area-centre" />
            <g transform={`translate(${pin.x} ${pin.y})`}>
              <path
                className="area-marker"
                d="M0 -6 C-4 -14 -16 -22 -16 -36 A16 16 0 1 1 16 -36 C16 -22 4 -14 0 -6 Z"
              />
              <circle cx="0" cy="-36" r="6" className="area-marker-dot" />
            </g>
            <g transform={`translate(${pin.x} ${pin.y + 22})`}>
              <rect x="-62" y="0" width="124" height="26" rx="13" className="area-label-bg" />
              <text x="0" y="17" textAnchor="middle" className="area-label">
                {pin.label}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
