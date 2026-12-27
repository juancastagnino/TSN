import { Group, Quaternion, Vector3 } from "three";
import { dateTimeToPos } from "./time-date-functions";
import { AU_KM, formatLunarFrameCsv, getLunarFrameDiagnosticRow, getModelEquatorialQuaternion, LUNAR_FRAME_CSV_FIELDS } from "./lunarFrameDiagnostics";

function fixture() {
  const root = new Group();
  const earth = new Group();
  const sun = new Group();
  const moon = new Group();
  const equatorial = new Group();
  earth.position.set(10, 1, 2);
  sun.position.set(110, 1, 2);
  moon.position.set(10.25, 1, 2);
  equatorial.rotation.set(0.2, 0.3, -0.4);
  root.add(earth, sun, moon);
  earth.add(equatorial);
  root.updateMatrixWorld(true);
  return [
    { name: "SystemCenter", pivotRef: { current: root } },
    { name: "Earth", pivotRef: { current: earth }, cSphereRef: { current: equatorial } },
    { name: "Sun", pivotRef: { current: sun } },
    { name: "Moon", pivotRef: { current: moon } },
  ];
}

test("exports physical geocentric vectors and axes consistent with the model equatorial frame", () => {
  const objects = fixture();
  const reference = new Quaternion();
  const row = getLunarFrameDiagnosticRow(objects, "2000-01-01", "12:00:00", dateTimeToPos("2000-01-01", "12:00:00"), reference);
  expect(row.julian_day_ut_like).toBeCloseTo(2451545, 6);
  expect(row.earth_to_sun_distance_au).toBeCloseTo(1, 10);
  expect(row.earth_to_moon_distance_km).toBeCloseTo(0.25 * AU_KM / 100, 6);
  expect(row.earth_to_sun_model_j2000_y).toBeCloseTo(100, 8);
  const equatorial = new Vector3(row.earth_to_sun_equatorial_y, row.earth_to_sun_equatorial_z, row.earth_to_sun_equatorial_x);
  equatorial.applyQuaternion(getModelEquatorialQuaternion(objects));
  expect(equatorial.distanceTo(new Vector3(100, 0, 0))).toBeLessThan(1e-9);
  const axis0 = new Vector3(row.equatorial_ra0_axis_world_x, row.equatorial_ra0_axis_world_y, row.equatorial_ra0_axis_world_z);
  const axis6 = new Vector3(row.equatorial_ra6_axis_world_x, row.equatorial_ra6_axis_world_y, row.equatorial_ra6_axis_world_z);
  const north = new Vector3(row.equatorial_north_axis_world_x, row.equatorial_north_axis_world_y, row.equatorial_north_axis_world_z);
  expect(axis0.cross(axis6).distanceTo(north)).toBeLessThan(1e-9);
  const csv = formatLunarFrameCsv([row]).trim().split("\n");
  expect(csv[0].split(",")).toEqual(LUNAR_FRAME_CSV_FIELDS);
  expect(csv[1].split(",")).toHaveLength(LUNAR_FRAME_CSV_FIELDS.length);
});

test("refuses incomplete geometry and quotes CSV values", () => {
  const objects = fixture();
  expect(getLunarFrameDiagnosticRow(objects.filter((o) => o.name !== "Sun"), "x", "x", 0, new Quaternion())).toBeNull();
  expect(getLunarFrameDiagnosticRow(objects, "x", "x", 0, null)).toBeNull();
  expect(formatLunarFrameCsv([{ date: 'one,"two"' }])).toContain('"one,""two"""');
});
