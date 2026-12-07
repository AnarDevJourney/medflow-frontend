import { useTranslation } from "react-i18next";
import {
  anchorFor,
  BODY_PARTS,
  resolvePlace,
  type BodyPart,
} from "../model/bodyParts";
import { findingColor, type BodyPlace, type BodyPoint, type BodySurface } from "../model/regions";
import type { BodyPin } from "./types";
import styles from "./Anatomy.module.css";

// The 2D body diagram: front and back side by side, drawn from the same
// parts as the 3D model. Used without WebGL, on weak devices, or when the
// user prefers it. A click resolves the region the same way; the mark has
// no 3D point.

const S = 210; // px per model unit
const W = 180;
const H = 400;
const CX = W / 2;
const CY = 205; // model y = 0
const SIZE = { MILD: 5, MODERATE: 6.5, SEVERE: 8 } as const;

export interface BodyDiagram2DProps {
  pins: BodyPin[];
  markedPartIds: Set<string>;
  pending: { place: BodyPlace; point: BodyPoint | null } | null;
  interactive: boolean;
  labelFor: (place: BodyPlace) => string;
  onPick?: (place: BodyPlace, point: BodyPoint | null) => void;
  onPinClick?: (id: string) => void;
}

export function BodyDiagram2D(props: BodyDiagram2DProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.diagram}>
      {(["ANTERIOR", "POSTERIOR"] as BodySurface[]).map((surface) => (
        <figure key={surface} className={styles.diagramFigure}>
          <Figure surface={surface} {...props} />
          <figcaption className={styles.diagramCaption}>
            {t(`anatomy.views.${surface === "ANTERIOR" ? "front" : "back"}`)}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Figure({
  surface,
  pins,
  markedPartIds,
  pending,
  interactive,
  labelFor,
  onPick,
  onPinClick,
}: BodyDiagram2DProps & { surface: BodySurface }) {
  const { t } = useTranslation();
  // seen from behind, the patient's left is on the viewer's left
  const m = surface === "ANTERIOR" ? 1 : -1;
  const toX = (x: number) => CX + x * S * m;
  const toY = (y: number) => CY - y * S;

  const pick = (e: React.MouseEvent<SVGElement>, part: BodyPart) => {
    if (!interactive || !onPick) return;
    const svg = e.currentTarget.ownerSVGElement;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const depth = part.radius * part.scale[2];
    const point = {
      x: ((p.x - CX) / S) * m,
      y: (CY - p.y) / S,
      z: part.position[2] + (surface === "ANTERIOR" ? depth : -depth),
    };
    onPick(resolvePlace(part, point), null);
  };

  const shown = pins.filter((p) => p.place.surface === surface);
  const pendingHere = pending && pending.place.surface === surface ? pending : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={styles.diagramSvg}
      role="img"
      aria-label={t(`anatomy.views.${surface === "ANTERIOR" ? "front" : "back"}`)}
    >
      {BODY_PARTS.map((part) => {
        const cls = [
          styles.diagramPart,
          markedPartIds.has(part.id) ? styles.diagramPartMarked : "",
          interactive ? styles.diagramPartInteractive : "",
        ].join(" ");
        const center = part.position;
        const title = labelFor(
          resolvePlace(part, {
            x: center[0],
            y: center[1],
            z: center[2] + (surface === "ANTERIOR" ? 1 : -1),
          }),
        );
        const common = {
          className: cls,
          onClick: (e: React.MouseEvent<SVGElement>) => pick(e, part),
        };
        const x = toX(center[0]);
        const y = toY(center[1]);
        if (part.shape === "sphere" || part.rotationX !== 0) {
          // a foot lies along z: seen from the front it is a short oval
          const ry = part.rotationX !== 0 ? part.radius * 0.8 : part.radius * part.scale[1];
          return (
            <ellipse key={part.id} cx={x} cy={y} rx={part.radius * part.scale[0] * S} ry={ry * S} {...common}>
              <title>{title}</title>
            </ellipse>
          );
        }
        const w = part.radius * 2 * part.scale[0] * S;
        const h = (part.length + part.radius * 2) * part.scale[1] * S;
        const deg = (part.rotationZ * 180) / Math.PI;
        return (
          <rect
            key={part.id}
            x={x - w / 2}
            y={y - h / 2}
            width={w}
            height={h}
            rx={w / 2}
            transform={`rotate(${deg * m} ${x} ${y})`}
            {...common}
          >
            <title>{title}</title>
          </rect>
        );
      })}

      {shown.map((pin) => {
        const p = pin.point ?? anchorFor(pin.place);
        return (
          <circle
            key={pin.id}
            cx={toX(p.x)}
            cy={toY(p.y)}
            r={SIZE[pin.severity] * (pin.selected ? 1.3 : 1)}
            className={pin.selected ? styles.diagramPinSelected : styles.diagramPin}
            style={{ fill: findingColor(pin.type) }}
            onClick={onPinClick ? () => onPinClick(pin.id) : undefined}
          >
            <title>{labelFor(pin.place)}</title>
          </circle>
        );
      })}

      {pendingHere && (() => {
        const p = pendingHere.point ?? anchorFor(pendingHere.place);
        return <circle cx={toX(p.x)} cy={toY(p.y)} r={8} className={styles.diagramPending} />;
      })()}
    </svg>
  );
}
