import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import { useStore } from "../../store";
import { usePlanetCameraStore } from "../PlanetCamera/planetCameraStore";
import { useHistoricalEventsStore } from "./eventStore";

// Wait until the surface camera is mounted and the normal transition is over.
export default function EventFocus() {
  const { scene } = useThree();
  const progress = useRef({ id: null, frames: 0 });
  useFrame(() => {
    const pending = useHistoricalEventsStore.getState().pendingFocus;
    if (!pending) return;
    const state = useStore.getState();
    if (!state.planetCamera || state.cameraTransitioning) return;
    const camera = scene.getObjectByName("PlanetCamera");
    const target = scene.getObjectByName(pending.target);
    if (!camera?.parent || !target) return;
    if (progress.current.id !== pending.id) progress.current = { id: pending.id, frames: 0 };
    if (++progress.current.frames < 3) return;
    scene.updateMatrixWorld(true);
    const direction = camera.parent.worldToLocal(target.getWorldPosition(new Vector3())).normalize();
    if (direction.lengthSq() === 0) { useHistoricalEventsStore.getState().clearFocus(); return; }
    const altitude = MathUtils.radToDeg(Math.asin(MathUtils.clamp(direction.y, -1, 1)));
    const azimuth = (MathUtils.radToDeg(Math.atan2(-direction.x, direction.z)) + 360) % 360;
    const controls = usePlanetCameraStore.getState();
    controls.setPlanCamAngle(altitude);
    controls.setPlanCamDirection(azimuth);
    useHistoricalEventsStore.getState().clearFocus();
  });
  return null;
}
