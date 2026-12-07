import { ContactShadows, Html, OrbitControls, useCursor } from "@react-three/drei";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Vector3 } from "three";
import { useSceneColors, type SceneColors } from "../hooks/useSceneColors";
import {
  anchorFor,
  BODY_CENTER,
  BODY_PARTS,
  resolvePlace,
  type BodyPart,
} from "../model/bodyParts";
import type { BodyPlace, BodyPoint } from "../model/regions";
import type { BodyPin, BodyView } from "./types";
import styles from "./Anatomy.module.css";

// The 3D body (loaded on demand: three.js never enters the main bundle).
// frameloop="demand": a frame is drawn only when something changes, so a
// weak clinic PC is not kept busy. The patient faces +z.

const CAMERA_DISTANCE = 4.1;
const SIZE = { MILD: 1, MODERATE: 1.25, SEVERE: 1.55 } as const;

export interface BodySceneProps {
  pins: BodyPin[];
  // highlighted parts (regions with marks)
  markedPartIds: Set<string>;
  pending: BodyPoint | null;
  view: BodyView;
  // changes → the camera goes back to the chosen view
  viewNonce: number;
  interactive: boolean;
  labelFor: (place: BodyPlace) => string;
  onPick?: (place: BodyPlace, point: BodyPoint) => void;
  onPinClick?: (id: string) => void;
  // extra 3D content (organs)
  children?: ReactNode;
  ariaLabel: string;
}

export default function BodyScene(props: BodySceneProps) {
  const colors = useSceneColors();
  return (
    <Canvas
      className={styles.canvas}
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.12, CAMERA_DISTANCE], fov: 30, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-label={props.ariaLabel}
      role="img"
    >
      <Lights colors={colors} />
      <CameraRig view={props.view} nonce={props.viewNonce} />
      <Body {...props} colors={colors} />
      {props.children}
      <ContactShadows
        position={[0, -0.875, 0]}
        opacity={colors.dark ? 0.55 : 0.35}
        scale={2.2}
        blur={2.4}
        far={1.2}
        frames={1}
      />
    </Canvas>
  );
}

function Lights({ colors }: { colors: SceneColors }) {
  return (
    <>
      <hemisphereLight args={["#ffffff", colors.dark ? "#0b1416" : "#c9d6d8", colors.dark ? 0.7 : 0.9]} />
      <directionalLight position={[1.6, 2.6, 3]} intensity={colors.dark ? 1.5 : 1.25} />
      <directionalLight position={[-2.2, 1.4, -2.6]} intensity={colors.dark ? 0.9 : 0.55} color={colors.primary} />
    </>
  );
}

// Front / back buttons and "reset": put the camera in front of or behind
// the body, the orbit target back in the middle
function CameraRig({ view, nonce }: { view: BodyView; nonce: number }) {
  const camera = useThree((s) => s.camera);
  // the default controls (OrbitControls makeDefault)
  const controls = useThree((s) => s.controls) as unknown as {
    target: Vector3;
    update: () => void;
  } | null;
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const z = view === "front" ? CAMERA_DISTANCE : -CAMERA_DISTANCE;
    camera.position.set(0, 0.12, z);
    if (controls) {
      controls.target.set(...BODY_CENTER);
      controls.update();
    } else {
      camera.lookAt(...BODY_CENTER);
    }
    invalidate();
  }, [camera, controls, invalidate, view, nonce]);
  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      minDistance={1.5}
      maxDistance={5.5}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI - 0.35}
      target={BODY_CENTER}
    />
  );
}

interface Hover {
  part: BodyPart;
  place: BodyPlace;
  point: BodyPoint;
}

function Body({
  pins,
  markedPartIds,
  pending,
  interactive,
  labelFor,
  onPick,
  onPinClick,
  colors,
}: BodySceneProps & { colors: SceneColors }) {
  const [hover, setHover] = useState<Hover | null>(null);
  useCursor(Boolean(hover && interactive), "crosshair", "auto");

  const hit = (e: ThreeEvent<PointerEvent | MouseEvent>, part: BodyPart): Hover => {
    const point = { x: e.point.x, y: e.point.y, z: e.point.z };
    return { part, place: resolvePlace(part, point), point };
  };

  return (
    <group>
      {BODY_PARTS.map((part) => (
        <PartMesh
          key={part.id}
          part={part}
          color={markedPartIds.has(part.id) ? colors.skinMarked : colors.skin}
          hovered={hover?.part.id === part.id}
          primary={colors.primary}
          onPointerMove={(e) => {
            e.stopPropagation();
            setHover(hit(e, part));
          }}
          onPointerOut={() => setHover((h) => (h?.part.id === part.id ? null : h))}
          onClick={(e) => {
            e.stopPropagation();
            // a drag to turn the body is not a click
            if (!interactive || !onPick || e.delta > 4) return;
            const h = hit(e, part);
            onPick(h.place, h.point);
          }}
        />
      ))}

      {pins.map((pin) => (
        <Pin
          key={pin.id}
          point={pin.point ?? anchorFor(pin.place)}
          color={colors.finding[pin.type]}
          ring={colors.card}
          size={SIZE[pin.severity]}
          selected={pin.selected}
          onClick={
            onPinClick
              ? (e) => {
                  e.stopPropagation();
                  if (e.delta <= 4) onPinClick(pin.id);
                }
              : undefined
          }
        />
      ))}

      {pending && (
        <Pin point={pending} color={colors.primary} ring={colors.card} size={1.4} selected />
      )}

      {hover && (
        <Html
          position={[hover.point.x, hover.point.y, hover.point.z]}
          className={styles.tip}
          style={{ pointerEvents: "none" }}
          zIndexRange={[20, 0]}
        >
          {labelFor(hover.place)}
        </Html>
      )}
    </group>
  );
}

function PartMesh({
  part,
  color,
  hovered,
  primary,
  ...handlers
}: {
  part: BodyPart;
  color: string;
  hovered: boolean;
  primary: string;
  onPointerMove: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  return (
    <mesh
      position={part.position}
      rotation={[part.rotationX, 0, part.rotationZ]}
      scale={part.scale}
      {...handlers}
    >
      {part.shape === "capsule" ? (
        <capsuleGeometry args={[part.radius, part.length, 10, 24]} />
      ) : (
        <sphereGeometry args={[part.radius, 32, 24]} />
      )}
      <meshStandardMaterial
        color={color}
        roughness={0.55}
        metalness={0.05}
        emissive={primary}
        emissiveIntensity={hovered ? 0.22 : 0}
      />
    </mesh>
  );
}

function Pin({
  point,
  color,
  ring,
  size,
  selected,
  onClick,
}: {
  point: BodyPoint;
  color: string;
  ring: string;
  size: number;
  selected: boolean;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const r = 0.016 * size * (selected ? 1.25 : 1);
  const position = useMemo(
    () => [point.x, point.y, point.z] as [number, number, number],
    [point.x, point.y, point.z],
  );
  return (
    <group position={position}>
      <mesh onClick={onClick} renderOrder={2}>
        <sphereGeometry args={[r, 20, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      {/* a halo that stays visible through the body edge */}
      <mesh renderOrder={1}>
        <sphereGeometry args={[r * (selected ? 2.1 : 1.7), 20, 16]} />
        <meshBasicMaterial color={selected ? color : ring} transparent opacity={selected ? 0.35 : 0.55} depthWrite={false} />
      </mesh>
    </group>
  );
}
