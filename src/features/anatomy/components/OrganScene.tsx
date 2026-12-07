import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Box3, Mesh, MeshStandardMaterial, Vector3, type Object3D } from "three";
import { useSceneColors, type SceneColors } from "../hooks/useSceneColors";
import { BODY_PARTS, type BodyPart } from "../model/bodyParts";
import type { Organ } from "../model/organs";
import styles from "./Anatomy.module.css";

// The organ explanation view (3D phase): a see-through body with the
// organ inside, the camera close to it, turning slowly unless the user
// prefers less motion. Loaded on demand like the body map.

export interface OrganSceneProps {
  organ: Organ;
  autoRotate: boolean;
  ariaLabel: string;
}

export default function OrganScene({ organ, autoRotate, ariaLabel }: OrganSceneProps) {
  const colors = useSceneColors();
  return (
    <Canvas
      className={styles.canvas}
      frameloop={autoRotate ? "always" : "demand"}
      // measured during the modal's zoom-in: ignore the transform
      resize={{ offsetSize: true }}
      dpr={[1, 1.75]}
      camera={{ position: [0.35, organ.focus[1] + 0.1, 1.6], fov: 32, near: 0.05, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-label={ariaLabel}
      role="img"
    >
      <hemisphereLight args={["#ffffff", colors.dark ? "#0b1416" : "#c9d6d8", colors.dark ? 0.75 : 0.95]} />
      <directionalLight position={[1.5, 2.5, 3]} intensity={1.4} />
      <directionalLight position={[-2, 1, -2.5]} intensity={0.6} color={colors.primary} />
      <GhostBody organ={organ} colors={colors} />
      {organ.model && <OrganModel model={organ.model} colors={colors} />}
      <Rig organ={organ} autoRotate={autoRotate} />
      <ContactShadows position={[0, -0.875, 0]} opacity={0.3} scale={2.2} blur={2.4} far={1.2} frames={1} />
    </Canvas>
  );
}

// Aim at the organ: the model's bounding box when there is one
function Rig({ organ, autoRotate }: { organ: Organ; autoRotate: boolean }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as {
    target: Vector3;
    update: () => void;
  } | null;
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const found = organ.model ? scene.getObjectByName(`organ:${organ.model}`) : undefined;
    const center = new Vector3(...organ.focus);
    let size = 0.25;
    if (found) {
      const box = new Box3().setFromObject(found);
      box.getCenter(center);
      size = Math.max(0.12, box.getSize(new Vector3()).length());
    }
    // far enough to see the organ inside the body around it
    const distance = Math.min(2.6, Math.max(1.05, size * 4));
    camera.position.set(center.x + distance * 0.35, center.y + distance * 0.12, center.z + distance);
    if (controls) {
      controls.target.copy(center);
      controls.update();
    }
    invalidate();
  }, [organ, camera, controls, scene, invalidate]);
  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      minDistance={0.35}
      maxDistance={4}
      autoRotate={autoRotate}
      autoRotateSpeed={0.8}
    />
  );
}

function GhostBody({ organ, colors }: { organ: Organ; colors: SceneColors }) {
  const tinted = new Set(organ.parts);
  return (
    <group>
      {BODY_PARTS.map((part) => (
        <GhostPart key={part.id} part={part} tint={tinted.has(part.id) && !organ.model} colors={colors} />
      ))}
    </group>
  );
}

function GhostPart({ part, tint, colors }: { part: BodyPart; tint: boolean; colors: SceneColors }) {
  return (
    <mesh position={part.position} rotation={[part.rotationX, 0, part.rotationZ]} scale={part.scale} renderOrder={2}>
      {part.shape === "capsule" ? (
        <capsuleGeometry args={[part.radius, part.length, 10, 24]} />
      ) : (
        <sphereGeometry args={[part.radius, 32, 24]} />
      )}
      <meshStandardMaterial
        color={tint ? colors.finding.PAIN : colors.skin}
        transparent
        opacity={tint ? 0.55 : 0.2}
        depthWrite={false}
        roughness={0.4}
      />
    </mesh>
  );
}

function OrganModel({ model, colors }: { model: string; colors: SceneColors }) {
  const gltf = useGLTF(`/models/organs/${model}.glb`);
  // one shared material in the theme's accent, never the file's own
  const scene = useMemo(() => {
    const copy: Object3D = gltf.scene.clone(true);
    const material = new MeshStandardMaterial({
      color: colors.finding.PAIN,
      emissive: colors.finding.PAIN,
      emissiveIntensity: 0.18,
      roughness: 0.45,
      metalness: 0.05,
    });
    copy.traverse((o) => {
      if (o instanceof Mesh) o.material = material;
    });
    copy.name = `organ:${model}`;
    return copy;
  }, [gltf.scene, colors.finding.PAIN, model]);
  return <primitive object={scene} />;
}
