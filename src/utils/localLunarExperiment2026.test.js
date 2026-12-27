import { Quaternion, Vector3 } from "three";
import { localLunar2026Orientation, LOCAL_LUNAR_2026_EPOCH_MODEL_YEARS as epoch } from "./localLunarExperiment2026";
import { rotateLunarVectorInEquatorialFrame } from "../components/MoonSolarCoupledEccentric";

test("local 2026 fit is bounded in its four days and preserves geocentric distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  for (const days of [-2, -1, 0, 1, 2]) {
    const rotation = localLunar2026Orientation(epoch + days / 365.2425, 83.28521004);
    expect(Math.hypot(...rotation)).toBeLessThan(0.08);
    expect(rotateLunarVectorInEquatorialFrame(moon, new Quaternion(), rotation).length()).toBeCloseTo(moon.length(), 14);
  }
});
