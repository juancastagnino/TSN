import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Quaternion, Vector3 } from "three";
import { usePlotStore, useSettingsStore, useStore } from "../store";
import { findCelestialSetting } from "../utils/celestialSettingsSchema";
import { lunarModulationEnabled } from "../utils/lunarModulationControls";
import { localLunar2016Orientation } from "../utils/localLunarExperiment2016";
import { localLunar2026Orientation } from "../utils/localLunarExperiment2026";

const D2R = Math.PI / 180;
const DISPLAY_MOON_SCALE = 39.2078;
// Experimental 2D-M centre displacement: fitted against 1882–1997,
// then checked in residual space against 1997–2112. Units: 100 per AU.
// The phase fit used approximate ecliptic coordinates; a full export is required.
export const LUNAR_EVECTION_DISTANCE_TRIAL_ENABLED = true;
export const LUNAR_EVECTION_RADIAL_COS_SIN = [-0.0027889669, -0.0000011366];
export const LUNAR_EVECTION_TANGENT_COS_SIN = [0.0000039961, -0.0000029135];
// Periodic orientation trials remain experimental and may be disabled for comparisons.
export const LUNAR_ORIENTATION_TRIALS_ENABLED = true;
// Exploratory second rotation: components in equatorial Cartesian axes.
// Refined against the seven-trial residuals, not a physical derivation.
export const LUNAR_PERIODIC_ORIENTATION_COS_DEG = [0.00098274, -0.00094780, -0.00222276];
export const LUNAR_PERIODIC_ORIENTATION_SIN_DEG = [-0.00000864, 0.03014245, -0.06964793];
// Third trial: solar/apsidal phase, empirically fitted over 1800–1900.
export const LUNAR_SOLAR_APSIDAL_TRIAL_ENABLED = true;
export const LUNAR_SOLAR_APSIDAL_COS_DEG = [0.000229512743, 0.000139467032, -0.000433139797];
export const LUNAR_SOLAR_APSIDAL_SIN_DEG = [-0.000736933464, -0.0676003399, 0.154729018];
// Fourth trial: solar direction and lunar node, empirically refined with
// six subsequent rotations active. Fitted over 1800–1900.
export const LUNAR_SOLAR_NODE_TRIAL_ENABLED = true;
export const LUNAR_SOLAR_NODE_COS_DEG = [0.14796290, -0.00275084, 0.00235066];
export const LUNAR_SOLAR_NODE_SIN_DEG = [0.00462293, 0.13605795, 0.05849028];
// Fifth trial: one annual solar phase. Empirical equatorial rotation vector,
// fitted to 1800–1900 residuals; no physical mechanism is assumed.
export const LUNAR_SOLAR_ANNUAL_TRIAL_ENABLED = true;
export const LUNAR_SOLAR_ANNUAL_COS_DEG = [0.00087613, 0.01276137, -0.03254214];
export const LUNAR_SOLAR_ANNUAL_SIN_DEG = [0.00010536, -0.07355674, 0.16682033];
// Sixth trial: the second harmonic of lunar anomalistic phase M.
export const LUNAR_ANOMALISTIC_HARMONIC_TRIAL_ENABLED = true;
export const LUNAR_ANOMALISTIC_HARMONIC_COS_DEG = [-0.00056071, 0.00121469, 0.00098376];
export const LUNAR_ANOMALISTIC_HARMONIC_SIN_DEG = [-0.00110433, 0.05165714, -0.11943443];
// Seventh trial: empirical solar–apsidal–nodal phase, fitted over 1800–1900.
export const LUNAR_EVECTION_NODE_TRIAL_ENABLED = true;
export const LUNAR_EVECTION_NODE_COS_DEG = [0.11480751, -0.0013528, -0.00042135];
export const LUNAR_EVECTION_NODE_SIN_DEG = [-0.00145783, -0.10536463, -0.04576402];
// Eighth trial: empirical twice-elongation / lunar-node orientation.
export const LUNAR_VARIATION_NODE_TRIAL_ENABLED = true;
export const LUNAR_VARIATION_NODE_COS_DEG = [-0.04763513, 0.00004061, 0.00016806];
export const LUNAR_VARIATION_NODE_SIN_DEG = [0.00022444, 0.04399403, 0.01897409];
// Ninth trial: empirical Earth–Sun–Moon elongation orientation.
export const LUNAR_ELONGATION_TRIAL_ENABLED = true;
export const LUNAR_ELONGATION_COS_DEG = [-0.00005966, 0.00005681, -0.00007066];
export const LUNAR_ELONGATION_SIN_DEG = [0.00002594, 0.01312985, -0.03000592];
// Approximate common-axis consolidation of the adjacent D and 2D+M rotations.
// Disable to recover the individually parameterized rotations exactly.
export const LUNAR_SHARED_LONGITUDE_AXIS_TRIAL_ENABLED = true;
export const LUNAR_SHARED_LONGITUDE_AXIS = [0, -0.3977772982704228, 0.9174820003578725];
export const LUNAR_SHARED_D_COEFFICIENTS_DEG = [-0.00008742700646003, -0.0327526477638742];
export const LUNAR_SHARED_2D_PLUS_M_COEFFICIENTS_DEG = [-0.0000250093662457498, 0.0333033216096773];
// Tenth trial: empirical 2D+M orientation.
export const LUNAR_SOLAR_ANOMALISTIC_TRIAL_ENABLED = true;
export const LUNAR_SOLAR_ANOMALISTIC_COS_DEG = [0.00002427, -0.00003926, -0.00004428];
export const LUNAR_SOLAR_ANOMALISTIC_SIN_DEG = [0.00003790, -0.01327348, 0.03054385];
// Eleventh trial: empirical anomalistic phase minus solar longitude.
export const LUNAR_ANOMALISTIC_SOLAR_TRIAL_ENABLED = true;
export const LUNAR_ANOMALISTIC_SOLAR_COS_DEG = [-0.00012299, -0.00302022, 0.00709879];
export const LUNAR_ANOMALISTIC_SOLAR_SIN_DEG = [-0.00011395, -0.01628725, 0.03697929];
// Twelfth trial: empirical elongation plus inferred apsidal direction.
export const LUNAR_ELONGATION_APSIDAL_TRIAL_ENABLED = true;
export const LUNAR_ELONGATION_APSIDAL_COS_DEG = [0.00004585, 0.00296992, -0.00667339];
export const LUNAR_ELONGATION_APSIDAL_SIN_DEG = [-0.00010872, -0.01424612, 0.03239113];
// Thirteenth trial: empirical anomalistic phase plus solar longitude.
export const LUNAR_ANOMALISTIC_PLUS_SOLAR_TRIAL_ENABLED = true;
export const LUNAR_ANOMALISTIC_PLUS_SOLAR_COS_DEG = [-0.00002099, -0.00220301, 0.00499859];
export const LUNAR_ANOMALISTIC_PLUS_SOLAR_SIN_DEG = [0.00010042, 0.01208717, -0.02766478];
// Fourteenth trial: recent-epoch nodal orientation fit. Disabled after the
// 1800–2026 export showed that it worsened the historical/global comparison.
export const LUNAR_RECENT_NODE_TRIAL_ENABLED = false;
export const LUNAR_RECENT_NODE_COS_DEG = [0.039935254, -0.058343620, -0.029098066];
export const LUNAR_RECENT_NODE_SIN_DEG = [0.102432314, 0.041180018, 0.020892587];
// Alternative fourteenth trial, fit to the complete 1800–2026 interval.
// The recent-only and global alternatives should be tested separately.
export const LUNAR_GLOBAL_NODE_TRIAL_ENABLED = true;
export const LUNAR_GLOBAL_NODE_COS_DEG = [0.05172545, 0.01113669, 0.00353134];
export const LUNAR_GLOBAL_NODE_SIN_DEG = [-0.01015903, 0.04819089, 0.02160694];
// Incremental empirical nodal refinement, fit only to 1882–2000. Disable to
// restore the 1882–2112 baseline. The 2026–2112 forecast still needs a model export.
export const LUNAR_NODE_REFINEMENT_TRIAL_ENABLED = true;
export const LUNAR_NODE_REFINEMENT_COS_DEG = [-0.001018409, -0.033707825, -0.016690422];
export const LUNAR_NODE_REFINEMENT_SIN_DEG = [0.032371817, 0.000300624, 0.002133262];
// Exploratory PVP–node amplitude modulation, fitted in 1882–1970. Its PVP
// phase is referenced to the model epoch; disable to restore the prior model.
// 2026–2112 was inspected during selection and is not an independent holdout.
export const LUNAR_PVP_NODE_TRIAL_ENABLED = true;
export const LUNAR_PVP_NODE_COS_DEG = [0.09435066, 1.31429537, 0.47646831];
export const LUNAR_PVP_NODE_SIN_DEG = [-1.42484445, 0.09831148, 0.09853085];
// Experimental consolidation: three consecutive node-phase rotations become
// one small rotation. This is approximate because 3D rotations do not commute.
// Disable to recover the original sequential rotations exactly.
export const LUNAR_MERGED_NODAL_TRIAL_ENABLED = true;
export const LUNAR_MERGED_NODAL_COS_DEG = [0.050707041, -0.022571135, -0.013159082];
export const LUNAR_MERGED_NODAL_SIN_DEG = [0.022212787, 0.048491514, 0.023740202];
export const MOON_SOLAR_ECCENTRIC_UPDATER =
  "Moon Solar-Coupled Eccentric Updater";

const finite = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const wrapRadians = (value) =>
  Math.atan2(Math.sin(value), Math.cos(value));

export const rotateLunarVectorInEquatorialFrame = (vector, frameQuaternion, rotationDegrees, target = new Vector3()) => {
  // Equatorial Cartesian (x,y,z) maps to Three.js (z,x,y).
  const axis = new Vector3(rotationDegrees[1], rotationDegrees[2], rotationDegrees[0]);
  const angle = axis.length() * D2R;
  if (angle === 0) return target.copy(vector);
  axis.normalize().applyQuaternion(frameQuaternion);
  return target.copy(vector).applyAxisAngle(axis, angle);
};

export const periodicLunarOrientation = (phase) =>
  LUNAR_PERIODIC_ORIENTATION_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_PERIODIC_ORIENTATION_SIN_DEG[index] * Math.sin(phase)
  );

export const solarApsidalLunarOrientation = (phase) =>
  LUNAR_SOLAR_APSIDAL_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_SOLAR_APSIDAL_SIN_DEG[index] * Math.sin(phase)
  );

export const solarNodeLunarOrientation = (phase) =>
  LUNAR_SOLAR_NODE_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_SOLAR_NODE_SIN_DEG[index] * Math.sin(phase)
  );

export const solarAnnualLunarOrientation = (phase) =>
  LUNAR_SOLAR_ANNUAL_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_SOLAR_ANNUAL_SIN_DEG[index] * Math.sin(phase)
  );

export const anomalisticHarmonicLunarOrientation = (phase) =>
  LUNAR_ANOMALISTIC_HARMONIC_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_ANOMALISTIC_HARMONIC_SIN_DEG[index] * Math.sin(phase)
  );

export const evectionNodeLunarOrientation = (phase) =>
  LUNAR_EVECTION_NODE_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_EVECTION_NODE_SIN_DEG[index] * Math.sin(phase)
  );

export const variationNodeLunarOrientation = (phase) =>
  LUNAR_VARIATION_NODE_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_VARIATION_NODE_SIN_DEG[index] * Math.sin(phase)
  );

export const elongationLunarOrientation = (phase) =>
  LUNAR_ELONGATION_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_ELONGATION_SIN_DEG[index] * Math.sin(phase)
  );

export const solarAnomalisticLunarOrientation = (phase) =>
  LUNAR_SOLAR_ANOMALISTIC_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_SOLAR_ANOMALISTIC_SIN_DEG[index] * Math.sin(phase)
  );

export const sharedLongitudeLunarOrientation = (elongation, anomalisticPhase) => {
  const phase = 2 * elongation + anomalisticPhase;
  const angle = LUNAR_SHARED_D_COEFFICIENTS_DEG[0] * Math.cos(elongation) +
    LUNAR_SHARED_D_COEFFICIENTS_DEG[1] * Math.sin(elongation) +
    LUNAR_SHARED_2D_PLUS_M_COEFFICIENTS_DEG[0] * Math.cos(phase) +
    LUNAR_SHARED_2D_PLUS_M_COEFFICIENTS_DEG[1] * Math.sin(phase);
  return LUNAR_SHARED_LONGITUDE_AXIS.map(component => component * angle);
};

export const anomalisticSolarLunarOrientation = (phase) =>
  LUNAR_ANOMALISTIC_SOLAR_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_ANOMALISTIC_SOLAR_SIN_DEG[index] * Math.sin(phase)
  );

export const elongationApsidalLunarOrientation = (phase) =>
  LUNAR_ELONGATION_APSIDAL_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_ELONGATION_APSIDAL_SIN_DEG[index] * Math.sin(phase)
  );

export const anomalisticPlusSolarLunarOrientation = (phase) =>
  LUNAR_ANOMALISTIC_PLUS_SOLAR_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_ANOMALISTIC_PLUS_SOLAR_SIN_DEG[index] * Math.sin(phase)
  );

export const recentNodeLunarOrientation = (phase) =>
  LUNAR_RECENT_NODE_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_RECENT_NODE_SIN_DEG[index] * Math.sin(phase)
  );

export const globalNodeLunarOrientation = (phase) =>
  LUNAR_GLOBAL_NODE_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_GLOBAL_NODE_SIN_DEG[index] * Math.sin(phase)
  );

export const nodeRefinementLunarOrientation = (phase) =>
  LUNAR_NODE_REFINEMENT_COS_DEG.map((coefficient, index) =>
    coefficient * Math.cos(phase) + LUNAR_NODE_REFINEMENT_SIN_DEG[index] * Math.sin(phase)
  );

export const pvpNodeLunarOrientation = (nodePhase, pvpPhaseChange) =>
  LUNAR_PVP_NODE_COS_DEG.map((coefficient, index) =>
    Math.sin(pvpPhaseChange) * (coefficient * Math.cos(nodePhase) + LUNAR_PVP_NODE_SIN_DEG[index] * Math.sin(nodePhase))
  );

export const mergedNodalLunarOrientation = (nodePhase, pvpPhaseChange) =>
  LUNAR_MERGED_NODAL_COS_DEG.map((coefficient, index) =>
    (coefficient + Math.sin(pvpPhaseChange) * LUNAR_PVP_NODE_COS_DEG[index]) * Math.cos(nodePhase) +
    (LUNAR_MERGED_NODAL_SIN_DEG[index] + Math.sin(pvpPhaseChange) * LUNAR_PVP_NODE_SIN_DEG[index]) * Math.sin(nodePhase)
  );

// THREE.RotationY(angle) maps +X toward -Z, hence atan2(-z, x).
export const signedAngleInEclipticXZ = (vector) =>
  Math.atan2(-vector.z, vector.x);

export const composeEvectionDistanceTrial = (moonDirection, phase, scale, target = new Vector3()) => {
  const horizontalLength = Math.hypot(moonDirection.x, moonDirection.z);
  const length = moonDirection.length();
  if (!length || !horizontalLength) return target.set(0, 0, 0);
  const x = moonDirection.x / horizontalLength, z = moonDirection.z / horizontalLength;
  const c = Math.cos(phase), s = Math.sin(phase);
  const radial = scale * (LUNAR_EVECTION_RADIAL_COS_SIN[0] * c + LUNAR_EVECTION_RADIAL_COS_SIN[1] * s);
  const tangent = scale * (LUNAR_EVECTION_TANGENT_COS_SIN[0] * c + LUNAR_EVECTION_TANGENT_COS_SIN[1] * s);
  // Increasing model longitude rotates +X toward -Z.
  target.copy(moonDirection).multiplyScalar(radial / length);
  target.x += tangent * z;
  target.z -= tangent * x;
  return target;
};

export const deriveSolarCoupledLunarAngles = (
  earthToMoonEcliptic,
  earthToSunEcliptic,
  anomalisticPhase
) => {
  const moonLongitude = signedAngleInEclipticXZ(earthToMoonEcliptic);
  const sunLongitude = signedAngleInEclipticXZ(earthToSunEcliptic);
  const elongation = wrapRadians(moonLongitude - sunLongitude);
  const inequalityArgument = wrapRadians(2 * elongation - anomalisticPhase);
  const variationArgument = wrapRadians(2 * elongation);

  // 2D-M is the wanted longitude-correction argument, not the absolute
  // direction of the eccentric centre. A small centre displacement changes
  // observed lunar longitude according to its angle relative to the Moon.
  const eccentricOrientation = wrapRadians(
    moonLongitude + inequalityArgument
  );
  const variationOrientation = wrapRadians(
    moonLongitude + variationArgument
  );
  return {
    moonLongitude,
    sunLongitude,
    elongation,
    anomalisticPhase,
    inequalityArgument,
    eccentricOrientation,
    variationArgument,
    variationOrientation,
  };
};

export const scaleRadialProjection = (
  displacement,
  radialDirection,
  radialMultiplier,
  target = new Vector3()
) => {
  const radialLengthSq = radialDirection.lengthSq();
  if (radialLengthSq === 0) return target.copy(displacement);
  const radialScale = displacement.dot(radialDirection) / radialLengthSq;
  return target
    .copy(displacement)
    .addScaledVector(
      radialDirection,
      radialScale * (radialMultiplier - 1)
    );
};

export const composeSolarCoupledLunarOffset = (
  angles,
  radialDirection,
  inequalityAmplitude,
  variationAmplitude,
  target = new Vector3(),
  variation = new Vector3()
) => {
  target.set(
    Math.cos(angles.eccentricOrientation) * inequalityAmplitude,
    0,
    -Math.sin(angles.eccentricOrientation) * inequalityAmplitude
  );
  scaleRadialProjection(target, radialDirection, -1, target);

  variation.set(
    Math.cos(angles.variationOrientation) * variationAmplitude,
    0,
    -Math.sin(angles.variationOrientation) * variationAmplitude
  );
  scaleRadialProjection(variation, radialDirection, -1, variation);
  return target.add(variation);
};

// Python experiment: two equal world-XZ vectors at apsis and 2*Moon-apsis.
// Their sum is radial only in the XZ projection, not necessarily in 3D.
export const composePairedRadialOffset = (moonDirection, apsidalAxis, radius, target = new Vector3()) => {
  const moonAngle = signedAngleInEclipticXZ(moonDirection);
  const apsidalAngle = signedAngleInEclipticXZ(apsidalAxis);
  const secondAngle = 2 * moonAngle - apsidalAngle;
  return target.set(
    radius * (Math.cos(apsidalAngle) + Math.cos(secondAngle)),
    0,
    -radius * (Math.sin(apsidalAngle) + Math.sin(secondAngle))
  );
};

// Construct the same pair in the apsidal parent's local XZ orbital plane.
// The parent quaternion carries that plane through nodal and apsidal motion.
export const composeLunarPlanePairedOffset = (moonDirection, parentQuaternion, radius, target = new Vector3()) => {
  const inverse = parentQuaternion.clone().invert();
  const localMoon = moonDirection.clone().applyQuaternion(inverse);
  if (localMoon.x * localMoon.x + localMoon.z * localMoon.z < 1e-24) {
    return target.set(0, 0, 0);
  }
  composePairedRadialOffset(localMoon, new Vector3(1, 0, 0), radius, target);
  return target.applyQuaternion(parentQuaternion);
};

const MoonSolarCoupledEccentric = ({
  children,
  targetName = "Moon",
  plotMode = false,
}) => {
  const { scene } = useThree();
  const setting = useSettingsStore(
    useCallback(
      (state) =>
        findCelestialSetting(state.settings, "moon-solar-eccentric"),
      []
    )
  );
  const moon = useSettingsStore(
    useCallback(
      (state) => findCelestialSetting(state.settings, "moon"),
      []
    )
  );
  const pairedRadial = useSettingsStore(
    useCallback((state) => findCelestialSetting(state.settings, "moon-paired-radial"), [])
  );
  const lunarNode = useSettingsStore(
    useCallback((state) => findCelestialSetting(state.settings, "moon-node"), [])
  );
  const earth = useSettingsStore(
    useCallback((state) => findCelestialSetting(state.settings, "earth"), [])
  );
  const actualPlanetSizes = useStore((state) => state.actualPlanetSizes);
  const posRef = useStore((state) => state.posRef);
  const addPlotObj = usePlotStore((state) => state.addPlotObj);
  const removePlotObj = usePlotStore((state) => state.removePlotObj);

  const offsetRef = useRef();
  const earthWorld = useMemo(() => new Vector3(), []);
  const sunWorld = useMemo(() => new Vector3(), []);
  const moonWorld = useMemo(() => new Vector3(), []);
  const earthToMoonEcliptic = useMemo(() => new Vector3(), []);
  const earthToSunEcliptic = useMemo(() => new Vector3(), []);
  const parentQuaternionInverse = useMemo(() => new Quaternion(), []);
  const localOffset = useMemo(() => new Vector3(), []);
  const eccentricWorld = useMemo(() => new Vector3(), []);
  const variationWorld = useMemo(() => new Vector3(), []);
  const pairedWorld = useMemo(() => new Vector3(), []);
  const evectionTrialWorld = useMemo(() => new Vector3(), []);
  const parentQuaternion = useMemo(() => new Quaternion(), []);
  const equatorialQuaternion = useMemo(() => new Quaternion(), []);
  const originalLunarVector = useMemo(() => new Vector3(), []);
  const rotatedLunarVector = useMemo(() => new Vector3(), []);

  const physicalCoordinates = targetName.startsWith("Actual ");
  const distanceScale =
    actualPlanetSizes || physicalCoordinates ? 1 : DISPLAY_MOON_SCALE;
  const inequalityAmplitude = lunarModulationEnabled(setting, 'lunarSolarEvectionEnabled') ? finite(setting?.orbitRadius) * distanceScale : 0;
  const variationAmplitude =
    lunarModulationEnabled(setting, 'lunarSolarVariationEnabled') ? finite(setting?.solarVariationRadius) * distanceScale : 0;
  const pairedRadius = lunarModulationEnabled(setting, 'lunarPairedRadialEnabled') ? finite(pairedRadial?.orbitRadius) * distanceScale : 0;
  const updaterName = `${MOON_SOLAR_ECCENTRIC_UPDATER}:${targetName}`;

  const update = useCallback(
    (position) => {
      const offset = offsetRef.current;
      const parent = offset?.parent;
      if (!offset || !parent || !moon) return false;

      const plotObjects = usePlotStore.getState().plotObjects;
      const earthObject = plotMode
        ? plotObjects.find((item) => item.name === "Earth")?.pivotRef?.current
        : scene.getObjectByName("Earth");
      const sunObject = plotMode
        ? plotObjects.find((item) => item.name === "Sun")?.pivotRef?.current
        : scene.getObjectByName("Sun");
      const moonObject = plotMode
        ? plotObjects.find((item) => item.name === targetName)?.pivotRef?.current
        : scene.getObjectByName(targetName);
      if (!earthObject || !sunObject || !moonObject) return false;

      const modelPosition = Number.isFinite(position) ? position : 0;
      const anomalisticPhase =
        finite(moon.speed) * modelPosition - finite(moon.startPos) * D2R;

      // Sample the accepted geometry without feeding the experimental offset
      // back into its own angle calculation.
      offset.position.set(0, 0, 0);
      parent.updateWorldMatrix(true, true);
      earthObject.getWorldPosition(earthWorld);
      sunObject.getWorldPosition(sunWorld);
      moonObject.getWorldPosition(moonWorld);

      // World XZ is the model's fixed ecliptic reference. Both directions are
      // measured here before the centre vector is converted into the moving
      // Moon-stage parent's local coordinates.
      earthToMoonEcliptic.subVectors(moonWorld, earthWorld);
      earthToSunEcliptic.subVectors(sunWorld, earthWorld);
      if (
        earthToMoonEcliptic.lengthSq() === 0 ||
        earthToSunEcliptic.lengthSq() === 0
      ) {
        return false;
      }

      const angles = deriveSolarCoupledLunarAngles(
        earthToMoonEcliptic,
        earthToSunEcliptic,
        anomalisticPhase
      );
      parent.getWorldQuaternion(parentQuaternion);
      parentQuaternionInverse.copy(parentQuaternion).invert();
      // Both contributions remain translations of one solar-coupled lunar
      // centre. The first follows 2D-M; the second follows the independently
      // identified 2D geometry. Reflecting their radial projections preserves
      // the tested angular sense without introducing a post-export correction.
      composeSolarCoupledLunarOffset(
        angles,
        earthToMoonEcliptic,
        inequalityAmplitude,
        variationAmplitude,
        eccentricWorld,
        variationWorld
      );
      composeLunarPlanePairedOffset(earthToMoonEcliptic, parentQuaternion, pairedRadius, pairedWorld);
      eccentricWorld.add(pairedWorld);
      localOffset
        .copy(eccentricWorld)
        .applyQuaternion(parentQuaternionInverse);
      offset.position.copy(localOffset);
      offset.updateWorldMatrix(true, true);
      if (LUNAR_EVECTION_DISTANCE_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarEvectionDistanceEnabled')) {
        moonObject.getWorldPosition(moonWorld);
        evectionTrialWorld.subVectors(moonWorld, earthWorld);
        composeEvectionDistanceTrial(evectionTrialWorld, angles.inequalityArgument, distanceScale, evectionTrialWorld);
        offset.position.add(evectionTrialWorld.applyQuaternion(parentQuaternionInverse));
        offset.updateWorldMatrix(true, true);
      }
      if (!LUNAR_ORIENTATION_TRIALS_ENABLED) return true;
      const equatorialFrame = plotMode
        ? plotObjects.find((item) => item.name === "Earth")?.cSphereRef?.current
        : scene.getObjectByName("CelestialSphere");
      if (!equatorialFrame) return false;
      moonObject.getWorldPosition(moonWorld);
      equatorialFrame.getWorldQuaternion(equatorialQuaternion);
      originalLunarVector.subVectors(moonWorld, earthWorld);
      rotatedLunarVector.copy(originalLunarVector);
      if (lunarModulationEnabled(setting, 'lunarPeriodicEvectionEnabled')) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          periodicLunarOrientation(angles.inequalityArgument), rotatedLunarVector
        );
      }
      if (LUNAR_SOLAR_APSIDAL_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarSolarApsidalEnabled')) {
        // 2(D-M): approximately twice the solar–apsidal angular relation.
        const solarApsidalPhase = 2 * (angles.elongation - anomalisticPhase);
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          solarApsidalLunarOrientation(solarApsidalPhase), rotatedLunarVector
        );
      }
      if (LUNAR_SOLAR_NODE_TRIAL_ENABLED && lunarNode && lunarModulationEnabled(setting, 'lunarSolarNodeEnabled')) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        const solarNodePhase = 2 * angles.sunLongitude - nodeAngle;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          solarNodeLunarOrientation(solarNodePhase), rotatedLunarVector
        );
      }
      if (LUNAR_SOLAR_ANNUAL_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarSolarAnnualEnabled')) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          solarAnnualLunarOrientation(angles.sunLongitude), rotatedLunarVector
        );
      }
      if (LUNAR_ANOMALISTIC_HARMONIC_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarAnomalisticHarmonicEnabled')) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          anomalisticHarmonicLunarOrientation(2 * anomalisticPhase), rotatedLunarVector
        );
      }
      if (LUNAR_EVECTION_NODE_TRIAL_ENABLED && lunarNode && lunarModulationEnabled(setting, 'lunarEvectionNodeEnabled')) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          evectionNodeLunarOrientation(angles.inequalityArgument - nodeAngle), rotatedLunarVector
        );
      }
      if (LUNAR_VARIATION_NODE_TRIAL_ENABLED && lunarNode && lunarModulationEnabled(setting, 'lunarVariationNodeEnabled')) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          variationNodeLunarOrientation(angles.variationArgument - nodeAngle), rotatedLunarVector
        );
      }
      const mergeLongitude = LUNAR_SHARED_LONGITUDE_AXIS_TRIAL_ENABLED &&
        LUNAR_ELONGATION_TRIAL_ENABLED && LUNAR_SOLAR_ANOMALISTIC_TRIAL_ENABLED;
      const sharedLongitudeEnabled = lunarModulationEnabled(setting, 'lunarSharedLongitudeEnabled');
      if (mergeLongitude && sharedLongitudeEnabled) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          sharedLongitudeLunarOrientation(angles.elongation, anomalisticPhase), rotatedLunarVector
        );
      }
      if (!mergeLongitude && sharedLongitudeEnabled && LUNAR_ELONGATION_TRIAL_ENABLED) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          elongationLunarOrientation(angles.elongation), rotatedLunarVector
        );
      }
      if (!mergeLongitude && sharedLongitudeEnabled && LUNAR_SOLAR_ANOMALISTIC_TRIAL_ENABLED) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          solarAnomalisticLunarOrientation(angles.variationArgument + anomalisticPhase), rotatedLunarVector
        );
      }
      if (LUNAR_ANOMALISTIC_SOLAR_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarAnomalisticSolarEnabled')) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          anomalisticSolarLunarOrientation(anomalisticPhase - angles.sunLongitude), rotatedLunarVector
        );
      }
      if (LUNAR_ELONGATION_APSIDAL_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarElongationApsidalEnabled')) {
        const apsidalDirection = angles.moonLongitude - anomalisticPhase;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          elongationApsidalLunarOrientation(angles.elongation + apsidalDirection), rotatedLunarVector
        );
      }
      if (LUNAR_ANOMALISTIC_PLUS_SOLAR_TRIAL_ENABLED && lunarModulationEnabled(setting, 'lunarAnomalisticPlusSolarEnabled')) {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          anomalisticPlusSolarLunarOrientation(anomalisticPhase + angles.sunLongitude), rotatedLunarVector
        );
      }
      if (LUNAR_RECENT_NODE_TRIAL_ENABLED && lunarNode) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          recentNodeLunarOrientation(nodeAngle), rotatedLunarVector
        );
      }
      const mergeNodal = LUNAR_MERGED_NODAL_TRIAL_ENABLED && lunarNode && earth &&
        LUNAR_GLOBAL_NODE_TRIAL_ENABLED && LUNAR_NODE_REFINEMENT_TRIAL_ENABLED && LUNAR_PVP_NODE_TRIAL_ENABLED;
      const mergedNodalEnabled = lunarModulationEnabled(setting, 'lunarMergedNodalEnabled');
      if (mergeNodal && mergedNodalEnabled) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        const pvpPhaseChange = finite(earth.speed) * modelPosition;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          mergedNodalLunarOrientation(nodeAngle, pvpPhaseChange), rotatedLunarVector
        );
      }
      if (!mergeNodal && mergedNodalEnabled && LUNAR_GLOBAL_NODE_TRIAL_ENABLED && lunarNode) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          globalNodeLunarOrientation(nodeAngle), rotatedLunarVector
        );
      }
      if (!mergeNodal && mergedNodalEnabled && LUNAR_NODE_REFINEMENT_TRIAL_ENABLED && lunarNode) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          nodeRefinementLunarOrientation(nodeAngle), rotatedLunarVector
        );
      }
      if (!mergeNodal && mergedNodalEnabled && LUNAR_PVP_NODE_TRIAL_ENABLED && lunarNode && earth) {
        const nodeAngle = finite(lunarNode.speed) * modelPosition - finite(lunarNode.startPos) * D2R;
        const pvpPhaseChange = finite(earth.speed) * modelPosition;
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          pvpNodeLunarOrientation(nodeAngle, pvpPhaseChange), rotatedLunarVector
        );
      }
      if (process.env.REACT_APP_LUNAR_LOCAL_2026_TRIAL === "true") {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          localLunar2026Orientation(modelPosition, finite(moon.speed)), rotatedLunarVector
        );
      } else if (process.env.REACT_APP_LUNAR_LOCAL_2016_TRIAL === "true") {
        rotateLunarVectorInEquatorialFrame(
          rotatedLunarVector, equatorialQuaternion,
          localLunar2016Orientation(modelPosition, finite(moon.speed)), rotatedLunarVector
        );
      }
      rotatedLunarVector.sub(originalLunarVector).applyQuaternion(parentQuaternionInverse);
      offset.position.add(rotatedLunarVector);
      offset.updateWorldMatrix(true, true);
      return true;
    },
    [
      eccentricWorld,
      equatorialQuaternion,
      earthToMoonEcliptic,
      earthToSunEcliptic,
      earthWorld,
      evectionTrialWorld,
      earth,
      inequalityAmplitude,
      localOffset,
      moon,
      lunarNode,
      moonWorld,
      originalLunarVector,
      parentQuaternionInverse,
      parentQuaternion,
      pairedRadius,
      pairedWorld,
      rotatedLunarVector,
      plotMode,
      scene,
      setting,
      sunWorld,
      targetName,
      variationAmplitude,
      variationWorld,
    ]
  );

  useFrame(() => update(posRef.current));

  useEffect(() => {
    if (!plotMode) return undefined;
    addPlotObj({ name: updaterName, updateAfterMotion: update });
    return () => removePlotObj(updaterName);
  }, [addPlotObj, plotMode, removePlotObj, update, updaterName]);

  if (
    !setting ||
    !moon
  ) {
    return null;
  }

  return (
    <group ref={offsetRef} name={`${targetName} Solar-Coupled Eccentric Offset`}>
      {children}
    </group>
  );
};

export default MoonSolarCoupledEccentric;
