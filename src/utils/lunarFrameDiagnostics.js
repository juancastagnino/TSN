import { Quaternion, Vector3 } from "three";
import { posToJulianDay } from "./time-date-functions";

// The simulator uses 100 scene units per AU in its distance conversion.
export const MODEL_UNITS_PER_AU = 100;
export const AU_KM = 149597870.7;
export const MODEL_FRAME_REFERENCE_DATE = "2000-01-01";
export const MODEL_FRAME_REFERENCE_TIME = "12:00:00";

const names = ["earth_world", "sun_world", "moon_world", "system_center_world",
  "earth_to_sun_world", "earth_to_moon_world",
  "earth_to_sun_equatorial", "earth_to_moon_equatorial",
  "earth_to_sun_model_j2000", "earth_to_moon_model_j2000",
  "equatorial_ra0_axis_world", "equatorial_ra6_axis_world", "equatorial_north_axis_world",
  "reference_ra0_axis_world", "reference_ra6_axis_world", "reference_north_axis_world"];
const quaternionFields = ["earth_equatorial_quaternion_world", "reference_equatorial_quaternion_world"];
export const LUNAR_FRAME_CSV_FIELDS = [
  "date", "time", "julian_day_ut_like", "model_time_years", "origin", "length_unit",
  "units_per_au", "km_per_unit", "moon_pivot", "reference_epoch", "reference_frame_note",
  ...names.flatMap((name) => ["x", "y", "z"].map((axis) => `${name}_${axis}`)),
  ...quaternionFields.flatMap((name) => ["x", "y", "z", "w"].map((axis) => `${name}_${axis}`)),
  "earth_to_sun_distance_au", "earth_to_moon_distance_km",
];

const objectRef = (objects, name, ref = "pivotRef") =>
  objects.find((item) => item.name === name)?.[ref]?.current;

export function getModelEquatorialQuaternion(plotObjects) {
  const frame = objectRef(plotObjects, "Earth", "cSphereRef");
  if (!frame) return null;
  frame.updateWorldMatrix(true, false);
  return frame.getWorldQuaternion(new Quaternion());
}

const addVector = (row, name, v) => {
  row[`${name}_x`] = v.x;
  row[`${name}_y`] = v.y;
  row[`${name}_z`] = v.z;
};
const addQuaternion = (row, name, q) => {
  addVector(row, name, q);
  row[`${name}_w`] = q.w;
};

// Spherical theta used by the existing exporter is atan2(local x, local z):
// conventional Cartesian RA=0, RA=6h, north correspond to local z,x,y.
export const toConventionalEquatorial = (v) => new Vector3(v.z, v.x, v.y);

export function getLunarFrameDiagnosticRow(plotObjects, date, time, modelPos, referenceQuaternion) {
  const earth = objectRef(plotObjects, "Earth");
  const sun = objectRef(plotObjects, "Sun");
  const actualMoon = objectRef(plotObjects, "Actual Moon");
  const moon = actualMoon || objectRef(plotObjects, "Moon");
  const center = objectRef(plotObjects, "SystemCenter");
  const equatorial = getModelEquatorialQuaternion(plotObjects);
  if (!earth || !sun || !moon || !center || !equatorial || !referenceQuaternion || !Number.isFinite(modelPos)) return null;

  const earthWorld = earth.getWorldPosition(new Vector3());
  const sunWorld = sun.getWorldPosition(new Vector3());
  const moonWorld = moon.getWorldPosition(new Vector3());
  const centerWorld = center.getWorldPosition(new Vector3());
  const sunFromEarth = sunWorld.clone().sub(earthWorld);
  const moonFromEarth = moonWorld.clone().sub(earthWorld);
  const eqInverse = equatorial.clone().invert();
  const refInverse = referenceQuaternion.clone().invert();
  const row = {
    date, time, julian_day_ut_like: posToJulianDay(modelPos), model_time_years: modelPos,
    origin: "Earth_center", length_unit: "model_unit", units_per_au: MODEL_UNITS_PER_AU,
    km_per_unit: AU_KM / MODEL_UNITS_PER_AU, moon_pivot: actualMoon ? "Actual Moon" : "Moon",
    reference_epoch: `${MODEL_FRAME_REFERENCE_DATE}T${MODEL_FRAME_REFERENCE_TIME}`,
    reference_frame_note: "model_Earth_equatorial_axes_at_reference_epoch_not_verified_ICRF",
    earth_to_sun_distance_au: sunFromEarth.length() / MODEL_UNITS_PER_AU,
    earth_to_moon_distance_km: moonFromEarth.length() * AU_KM / MODEL_UNITS_PER_AU,
  };
  addVector(row, "earth_world", earthWorld);
  addVector(row, "sun_world", sunWorld);
  addVector(row, "moon_world", moonWorld);
  addVector(row, "system_center_world", centerWorld);
  addVector(row, "earth_to_sun_world", sunFromEarth);
  addVector(row, "earth_to_moon_world", moonFromEarth);
  addVector(row, "earth_to_sun_equatorial", toConventionalEquatorial(sunFromEarth.clone().applyQuaternion(eqInverse)));
  addVector(row, "earth_to_moon_equatorial", toConventionalEquatorial(moonFromEarth.clone().applyQuaternion(eqInverse)));
  addVector(row, "earth_to_sun_model_j2000", toConventionalEquatorial(sunFromEarth.clone().applyQuaternion(refInverse)));
  addVector(row, "earth_to_moon_model_j2000", toConventionalEquatorial(moonFromEarth.clone().applyQuaternion(refInverse)));
  for (const [prefix, q] of [["equatorial", equatorial], ["reference", referenceQuaternion]]) {
    addVector(row, `${prefix}_ra0_axis_world`, new Vector3(0, 0, 1).applyQuaternion(q));
    addVector(row, `${prefix}_ra6_axis_world`, new Vector3(1, 0, 0).applyQuaternion(q));
    addVector(row, `${prefix}_north_axis_world`, new Vector3(0, 1, 0).applyQuaternion(q));
  }
  addQuaternion(row, "earth_equatorial_quaternion_world", equatorial);
  addQuaternion(row, "reference_equatorial_quaternion_world", referenceQuaternion);
  return row;
}

const csvCell = (value) => {
  const s = String(value ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function formatLunarFrameCsv(rows) {
  const lines = rows.map((row) =>
    LUNAR_FRAME_CSV_FIELDS.map((field) => csvCell(row[field])).join(",")
  );
  return `${[LUNAR_FRAME_CSV_FIELDS.join(","), ...lines].join("\n")}\n`;
}
