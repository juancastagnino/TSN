import { Quaternion, Vector3 } from "three";
import {
  composeSolarCoupledLunarOffset,
  composeEvectionDistanceTrial,
  composePairedRadialOffset,
  composeLunarPlanePairedOffset,
  deriveSolarCoupledLunarAngles,
  scaleRadialProjection,
  signedAngleInEclipticXZ,
  wrapRadians,
  rotateLunarVectorInEquatorialFrame,
  periodicLunarOrientation,
  solarApsidalLunarOrientation,
  solarNodeLunarOrientation,
  solarAnnualLunarOrientation,
  anomalisticHarmonicLunarOrientation,
  evectionNodeLunarOrientation,
  variationNodeLunarOrientation,
  elongationLunarOrientation,
  solarAnomalisticLunarOrientation,
  anomalisticSolarLunarOrientation,
  elongationApsidalLunarOrientation,
  anomalisticPlusSolarLunarOrientation,
  recentNodeLunarOrientation,
  globalNodeLunarOrientation,
  nodeRefinementLunarOrientation,
  pvpNodeLunarOrientation,
  mergedNodalLunarOrientation,
  sharedLongitudeLunarOrientation,
} from "./MoonSolarCoupledEccentric";

const vectorAt = (angle) =>
  new Vector3(Math.cos(angle), 0, -Math.sin(angle));

test("evection distance displacement handles an in-place target and scales the physical geometry", () => {
  const direction = new Vector3(0.2, 0.02, -0.15);
  const result = composeEvectionDistanceTrial(direction, 0.8, 1);
  const inPlace = composeEvectionDistanceTrial(direction.clone(), 0.8, 1, direction.clone());
  expect(inPlace.distanceTo(result)).toBeLessThan(1e-14);
  const alias = direction.clone();
  composeEvectionDistanceTrial(alias, 0.8, 1, alias);
  expect(alias.distanceTo(result)).toBeLessThan(1e-14);
  const display = composeEvectionDistanceTrial(direction, 0.8, 39.2078);
  expect(display.distanceTo(result.clone().multiplyScalar(39.2078))).toBeLessThan(1e-12);
  expect(composeEvectionDistanceTrial(new Vector3(), 0, 1).length()).toBe(0);
});

test("shared longitude axis approximates both rotations and preserves distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (let d = 0; d < 360; d += 12) {
    for (let m = 0; m < 360; m += 12) {
      const D = d * Math.PI / 180, M = m * Math.PI / 180;
      const sequential = rotateLunarVectorInEquatorialFrame(moon, frame, elongationLunarOrientation(D));
      rotateLunarVectorInEquatorialFrame(sequential, frame, solarAnomalisticLunarOrientation(2 * D + M), sequential);
      const merged = rotateLunarVectorInEquatorialFrame(moon, frame, sharedLongitudeLunarOrientation(D, M));
      expect(merged.length()).toBeCloseTo(moon.length(), 14);
      expect(merged.distanceTo(sequential) / moon.length() * 180 / Math.PI * 3600).toBeLessThan(0.64);
    }
  }
});

test("merged nodal geometry approximates sequential rotations over 1600–2200 and preserves distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (let year = 1600; year <= 2200; year += 2) {
    const t = year - 2000;
    const node = -0.33780566 * t - (-296) * Math.PI / 180;
    const pvp = -0.0002479160869310127 * t;
    const sequential = rotateLunarVectorInEquatorialFrame(moon, frame, globalNodeLunarOrientation(node));
    rotateLunarVectorInEquatorialFrame(sequential, frame, nodeRefinementLunarOrientation(node), sequential);
    rotateLunarVectorInEquatorialFrame(sequential, frame, pvpNodeLunarOrientation(node, pvp), sequential);
    const merged = rotateLunarVectorInEquatorialFrame(moon, frame, mergedNodalLunarOrientation(node, pvp));
    expect(merged.length()).toBeCloseTo(moon.length(), 14);
    expect(merged.distanceTo(sequential) / moon.length() * 180 / Math.PI * 3600).toBeLessThan(0.2);
  }
});

test("PVP–node trial vanishes at the reference phase, is bounded, and preserves distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  expect(Math.hypot(...pvpNodeLunarOrientation(0.7, 0))).toBe(0);
  for (const pvp of [-0.04, 0.03, Math.PI / 2]) {
    for (const node of [0, 0.7, Math.PI]) {
      const rotation = pvpNodeLunarOrientation(node, pvp);
      expect(Math.hypot(...rotation)).toBeLessThan(1.7);
      expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
    }
  }
  expect(pvpNodeLunarOrientation(0.7, 0.03)[0]).toBeCloseTo(pvpNodeLunarOrientation(0.7 + 2 * Math.PI, 0.03)[0], 12);
});

test("incremental nodal refinement is periodic and preserves geocentric lunar distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = nodeRefinementLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.04);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(nodeRefinementLunarOrientation(0)[1]).toBeCloseTo(nodeRefinementLunarOrientation(2 * Math.PI)[1], 12);
});

test("Earth-centred orientation trial preserves lunar distance and has the expected sign", () => {
  const moon = new Vector3(0, 0, 0.25);
  const result = rotateLunarVectorInEquatorialFrame(moon, new Quaternion(), [0, 1, 0]);
  expect(result.length()).toBeCloseTo(moon.length(), 14);
  expect(result.y).toBeLessThan(0);
  expect(rotateLunarVectorInEquatorialFrame(moon, new Quaternion(), [0, 0, 0]).distanceTo(moon)).toBe(0);
});

test("periodic orientation remains bounded and preserves distance at multiple phases", () => {
  const vector = new Vector3(0.1, -0.2, 0.3);
  for (const phase of [0, 0.7, Math.PI, Math.PI * 2]) {
    const rotation = periodicLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.11);
    expect(rotateLunarVectorInEquatorialFrame(vector, new Quaternion(), rotation).length()).toBeCloseTo(vector.length(), 14);
  }
  expect(periodicLunarOrientation(0)[0]).toBeCloseTo(periodicLunarOrientation(Math.PI * 2)[0], 12);
});

test("solar–apsidal orientation is periodic and preserves the Earth–Moon distance", () => {
  const vector = new Vector3(0.12, -0.17, 0.23);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.4);
  for (const phase of [0, 0.8, Math.PI, 2 * Math.PI]) {
    const rotation = solarApsidalLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.17);
    expect(rotateLunarVectorInEquatorialFrame(vector, frame, rotation).length()).toBeCloseTo(vector.length(), 14);
  }
  expect(solarApsidalLunarOrientation(0)[1]).toBeCloseTo(solarApsidalLunarOrientation(2 * Math.PI)[1], 12);
});

test("solar–node orientation is bounded, periodic and distance preserving", () => {
  const vector = new Vector3(0.12, -0.17, 0.23);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.3);
  for (const phase of [0, 0.7, Math.PI, Math.PI * 2]) {
    const rotation = solarNodeLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.17);
    expect(rotateLunarVectorInEquatorialFrame(vector, frame, rotation).length()).toBeCloseTo(vector.length(), 14);
  }
  expect(solarNodeLunarOrientation(0)[0]).toBeCloseTo(solarNodeLunarOrientation(2 * Math.PI)[0], 12);
});

test("annual solar orientation is bounded, periodic and preserves lunar distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = solarAnnualLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.19);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(solarAnnualLunarOrientation(0)[2]).toBeCloseTo(solarAnnualLunarOrientation(2 * Math.PI)[2], 12);
});

test("anomalistic harmonic orientation is periodic and preserves lunar distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = anomalisticHarmonicLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.14);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(anomalisticHarmonicLunarOrientation(0)[2]).toBeCloseTo(anomalisticHarmonicLunarOrientation(2 * Math.PI)[2], 12);
});

test("evection–node trial is bounded, periodic and distance preserving", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = evectionNodeLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.13);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(evectionNodeLunarOrientation(0)[0]).toBeCloseTo(evectionNodeLunarOrientation(2 * Math.PI)[0], 12);
});

test("variation–node trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = variationNodeLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.05);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(variationNodeLunarOrientation(0)[0]).toBeCloseTo(variationNodeLunarOrientation(2 * Math.PI)[0], 12);
});

test("elongation trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = elongationLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.034);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(elongationLunarOrientation(0)[0]).toBeCloseTo(elongationLunarOrientation(2 * Math.PI)[0], 12);
});

test("solar–anomalistic trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = solarAnomalisticLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.034);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(solarAnomalisticLunarOrientation(0)[0]).toBeCloseTo(solarAnomalisticLunarOrientation(2 * Math.PI)[0], 12);
});

test("anomalistic–solar trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = anomalisticSolarLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.042);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(anomalisticSolarLunarOrientation(0)[0]).toBeCloseTo(anomalisticSolarLunarOrientation(2 * Math.PI)[0], 12);
});

test("elongation–apsidal trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = elongationApsidalLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.038);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(elongationApsidalLunarOrientation(0)[0]).toBeCloseTo(elongationApsidalLunarOrientation(2 * Math.PI)[0], 12);
});

test("anomalistic plus solar trial is periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = anomalisticPlusSolarLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.032);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(anomalisticPlusSolarLunarOrientation(0)[0]).toBeCloseTo(anomalisticPlusSolarLunarOrientation(2 * Math.PI)[0], 12);
});

test("recent-node trial is bounded, periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = recentNodeLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.12);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(recentNodeLunarOrientation(0)[0]).toBeCloseTo(recentNodeLunarOrientation(2 * Math.PI)[0], 12);
});

test("global-node trial is bounded, periodic and preserves distance", () => {
  const moon = new Vector3(0.15, -0.12, 0.24);
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4);
  for (const phase of [0, 0.7, Math.PI, 2 * Math.PI]) {
    const rotation = globalNodeLunarOrientation(phase);
    expect(Math.hypot(...rotation)).toBeLessThan(0.06);
    expect(rotateLunarVectorInEquatorialFrame(moon, frame, rotation).length()).toBeCloseTo(moon.length(), 14);
  }
  expect(globalNodeLunarOrientation(0)[0]).toBeCloseTo(globalNodeLunarOrientation(2 * Math.PI)[0], 12);
});

test("lunar-plane pair follows an inclined rotating frame and stays in its plane", () => {
  const frame = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.4)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7));
  const localMoon = vectorAt(0.8).multiplyScalar(0.25);
  const moon = localMoon.clone().applyQuaternion(frame);
  const expected = composePairedRadialOffset(localMoon, vectorAt(0), -0.007055).applyQuaternion(frame);
  const actual = composeLunarPlanePairedOffset(moon, frame, -0.007055);
  expect(actual.distanceTo(expected)).toBeLessThan(1e-12);
  expect(actual.dot(new Vector3(0, 1, 0).applyQuaternion(frame))).toBeCloseTo(0, 12);
  expect(actual.clone().cross(moon).length()).toBeLessThan(1e-12);
});

test("lunar-plane and world-XZ pairs agree for a flat Y-rotated plane", () => {
  const frame = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.1);
  const moon = vectorAt(0.8).applyQuaternion(frame);
  const apsis = vectorAt(0).applyQuaternion(frame);
  const a = composePairedRadialOffset(moon, apsis, -0.007055);
  const b = composeLunarPlanePairedOffset(moon, frame, -0.007055);
  expect(a.distanceTo(b)).toBeLessThan(1e-12);
});

test("paired displacement matches the projected Python construction", () => {
  const moon = vectorAt(0.7);
  const apsis = vectorAt(0.2);
  const radius = -0.007055;
  const offset = composePairedRadialOffset(moon, apsis, radius);
  expect(offset.x).toBeCloseTo(radius * (Math.cos(0.2) + Math.cos(1.2)), 12);
  expect(offset.z).toBeCloseTo(-radius * (Math.sin(0.2) + Math.sin(1.2)), 12);
  expect(offset.dot(new Vector3(-moon.z, 0, moon.x))).toBeCloseTo(0, 12);
  expect(composePairedRadialOffset(moon, apsis, 0).length()).toBe(0);
});

test("recovers signed ecliptic longitude using the Three.js Y-rotation convention", () => {
  expect(signedAngleInEclipticXZ(vectorAt(0.7))).toBeCloseTo(0.7, 12);
  expect(signedAngleInEclipticXZ(vectorAt(-1.1))).toBeCloseTo(-1.1, 12);
});

test("derives the 2D-M and pure 2D arguments from the same solar geometry", () => {
  const moonLongitude = 1.2;
  const sunLongitude = 0.25;
  const anomalisticPhase = 0.35;
  const result = deriveSolarCoupledLunarAngles(
    vectorAt(moonLongitude),
    vectorAt(sunLongitude),
    anomalisticPhase
  );
  const expectedElongation = wrapRadians(moonLongitude - sunLongitude);
  const expectedArgument = wrapRadians(
    2 * expectedElongation - anomalisticPhase
  );
  const expectedVariation = wrapRadians(2 * expectedElongation);
  expect(result.elongation).toBeCloseTo(expectedElongation, 12);
  expect(result.inequalityArgument).toBeCloseTo(expectedArgument, 12);
  expect(result.eccentricOrientation).toBeCloseTo(
    wrapRadians(moonLongitude + expectedArgument),
    12
  );
  expect(result.variationArgument).toBeCloseTo(expectedVariation, 12);
  expect(result.variationOrientation).toBeCloseTo(
    wrapRadians(moonLongitude + expectedVariation),
    12
  );
});

test("wraps the elongation continuously across the plus/minus pi boundary", () => {
  const result = deriveSolarCoupledLunarAngles(
    vectorAt(-Math.PI + 0.1),
    vectorAt(Math.PI - 0.1),
    0
  );
  expect(result.elongation).toBeCloseTo(0.2, 12);
});

test("reflects only the radial part of a solar variation displacement", () => {
  const radial = new Vector3(1, 0, 0);
  const displacement = new Vector3(2, 0, 3);
  const reflected = scaleRadialProjection(displacement, radial, -1);
  expect(reflected.x).toBeCloseTo(-2, 12);
  expect(reflected.y).toBeCloseTo(0, 12);
  expect(reflected.z).toBeCloseTo(3, 12);
});

test("combines 2D-M and 2D as translations of one lunar centre", () => {
  const moonLongitude = 0;
  const sunLongitude = -Math.PI / 4;
  const angles = deriveSolarCoupledLunarAngles(
    vectorAt(moonLongitude),
    vectorAt(sunLongitude),
    0
  );
  const offset = composeSolarCoupledLunarOffset(
    angles,
    vectorAt(moonLongitude),
    0,
    0.002168
  );

  // At D=45 degrees, 2D is 90 degrees and the variation is entirely
  // tangential. Positive amplitude advances lunar longitude in the model's
  // +Y rotation convention.
  expect(offset.x).toBeCloseTo(0, 12);
  expect(offset.y).toBeCloseTo(0, 12);
  expect(offset.z).toBeCloseTo(-0.002168, 12);
});
