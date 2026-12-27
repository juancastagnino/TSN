import { Quaternion, Vector3 } from "three";
import { localLunar2016Orientation, LOCAL_LUNAR_2016_EPOCH_MODEL_YEARS as epoch } from "./localLunarExperiment2016";
import { rotateLunarVectorInEquatorialFrame } from "../components/MoonSolarCoupledEccentric";

test("the experimental geometry stays bounded over the four days and preserves distance", () => {
  const moon = new Vector3(0.1, -0.2, 0.3);
  for (const days of [-2, -1, 0, 1, 2]) {
    const rotation = localLunar2016Orientation(epoch + days / 365.2425, 83.28521004);
    expect(Math.hypot(...rotation)).toBeLessThan(0.16);
    expect(rotateLunarVectorInEquatorialFrame(moon, new Quaternion(), rotation).length()).toBeCloseTo(moon.length(), 14);
  }
});
