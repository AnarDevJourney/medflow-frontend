import { ReloadOutlined } from "@ant-design/icons";
import { Button, Segmented, Skeleton, Tooltip } from "antd";
import { lazy, Suspense, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { anchorFor, partIdFor } from "../model/bodyParts";
import { placeLabel } from "../model/labels";
import type { BodyPlace, BodyPoint } from "../model/regions";
import { hasWebGL } from "../utils/webgl";
import { BodyDiagram2D } from "./BodyDiagram2D";
import { SceneBoundary } from "./SceneBoundary";
import type { BodyPin, BodyView } from "./types";
import styles from "./Anatomy.module.css";

const BodyScene = lazy(() => import("./BodyScene"));

type Mode = "3d" | "2d";
const MODE_KEY = "medflow-body-map-mode";

function initialMode(): Mode {
  if (!hasWebGL()) return "2d";
  return localStorage.getItem(MODE_KEY) === "2d" ? "2d" : "3d";
}

export interface BodyMapViewProps {
  pins: BodyPin[];
  pending?: { place: BodyPlace; point: BodyPoint | null } | null;
  interactive?: boolean;
  onPick?: (place: BodyPlace, point: BodyPoint | null) => void;
  onPinClick?: (id: string) => void;
  // more parts to tint (e.g. the place chosen in a list)
  extraMarked?: string[];
  hint?: ReactNode;
  height?: number;
}

// The body map viewer: 3D (lazy, WebGL) or the 2D diagram, with front /
// back, reset and a 3D / 2D switch remembered on this browser
export function BodyMapView({
  pins,
  pending = null,
  interactive = false,
  onPick,
  onPinClick,
  extraMarked = [],
  hint,
  height = 440,
}: BodyMapViewProps) {
  const { t } = useTranslation();
  const webgl = hasWebGL();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [view, setView] = useState<BodyView>("front");
  const [nonce, setNonce] = useState(0);
  const labelFor = (place: BodyPlace) => placeLabel(t, place);

  const marked = useMemo(
    () =>
      new Set([
        ...pins.map((p) => partIdFor(p.place)),
        ...(pending ? [partIdFor(pending.place)] : []),
        ...extraMarked,
      ]),
    [pins, pending, extraMarked],
  );

  const changeMode = (next: Mode) => {
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
  };

  const diagram = (
    <BodyDiagram2D
      pins={pins}
      markedPartIds={marked}
      pending={pending}
      interactive={interactive}
      labelFor={labelFor}
      onPick={onPick}
      onPinClick={onPinClick}
    />
  );

  return (
    <div className={styles.viewer} style={{ height }}>
      <div className={styles.toolbar}>
        {mode === "3d" ? (
          <div className={styles.toolbarGroup}>
            <Segmented<BodyView>
              size="small"
              value={view}
              onChange={(v) => {
                setView(v);
                setNonce((n) => n + 1);
              }}
              options={[
                { value: "front", label: t("anatomy.views.front") },
                { value: "back", label: t("anatomy.views.back") },
              ]}
            />
            <Tooltip title={t("anatomy.reset")}>
              <Button
                size="small"
                type="text"
                icon={<ReloadOutlined />}
                aria-label={t("anatomy.reset")}
                onClick={() => setNonce((n) => n + 1)}
              />
            </Tooltip>
          </div>
        ) : (
          <span />
        )}
        {webgl && (
          <Segmented<Mode>
            size="small"
            value={mode}
            onChange={changeMode}
            options={[
              { value: "3d", label: "3D" },
              { value: "2d", label: "2D" },
            ]}
            aria-label={t("anatomy.mode")}
          />
        )}
      </div>

      <div className={styles.stage}>
        {mode === "3d" ? (
          <SceneBoundary fallback={diagram} onError={() => setMode("2d")}>
            <Suspense fallback={<Skeleton.Node active className={styles.loading} />}>
              <BodyScene
                pins={pins}
                markedPartIds={marked}
                pending={pending ? (pending.point ?? anchorFor(pending.place)) : null}
                view={view}
                viewNonce={nonce}
                interactive={interactive}
                labelFor={labelFor}
                onPick={onPick}
                onPinClick={onPinClick}
                ariaLabel={t("anatomy.ariaLabel", { count: pins.length })}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          diagram
        )}
      </div>

      {hint && <div className={styles.hint}>{hint}</div>}
    </div>
  );
}
