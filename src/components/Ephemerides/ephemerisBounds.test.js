import { dateTimeToPos, sDay } from "../../utils/time-date-functions";
import { withinEphemerisEnd } from "./ephemerisBounds";

test("stops at the requested end when a 10-day step would overshoot", () => {
  const start = dateTimeToPos("1600-06-21", "00:00:00");
  const end = dateTimeToPos("1800-06-21", "00:00:00");
  expect(withinEphemerisEnd(start + 7304 * 10 * sDay, end, 10 * sDay)).toBe(true);
  expect(withinEphemerisEnd(start + 7305 * 10 * sDay, end, 10 * sDay)).toBe(false);
});

test("includes exact endpoints and respects reverse exports", () => {
  expect(withinEphemerisEnd(1 + 1e-12, 1, 0.1)).toBe(true);
  expect(withinEphemerisEnd(1 - 1e-12, 1, -0.1)).toBe(true);
  expect(withinEphemerisEnd(0.9, 1, -0.1)).toBe(false);
});
