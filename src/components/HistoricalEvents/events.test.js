import { historicalEvents } from "./events";
import { applyHistoricalEvent } from "./applyEvent";
import { useStore, useSettingsStore } from "../../store";
import { useObserverStore } from "../Observer/observerStore";
import { usePlanetCameraStore } from "../PlanetCamera/planetCameraStore";
import { useHistoricalEventsStore } from "./eventStore";
import { posToDate, posToTime } from "../../utils/time-date-functions";

test("catalogue contains NASA's eclipses for 2027–2030 with sourced, finite locations", () => {
  const dates = {
    2027: ["2027-02-06", "2027-02-20", "2027-07-18", "2027-08-02", "2027-08-17"],
    2028: ["2028-01-12", "2028-01-26", "2028-07-06", "2028-07-22", "2028-12-31"],
    2029: ["2029-01-14", "2029-06-12", "2029-06-26", "2029-07-11", "2029-12-05", "2029-12-20"],
    2030: ["2030-06-01", "2030-06-15", "2030-11-25", "2030-12-09"],
  };
  for (const [year, expected] of Object.entries(dates)) {
    const eclipses = historicalEvents.filter((event) => event.group === `${year} eclipses`);
    expect(eclipses.map((e) => e.date)).toEqual(expected);
    eclipses.forEach((event) => expect(event.sources[0].url).toContain(`OH${year}.html`));
  }
  expect(new Set(historicalEvents.map((event) => event.id)).size).toBe(historicalEvents.length);
  historicalEvents.forEach((event) => {
    expect(Math.abs(event.latitude)).toBeLessThanOrEqual(90);
    expect(Math.abs(event.longitude)).toBeLessThanOrEqual(180);
    expect(event.sources.length).toBeGreaterThan(0);
    expect(event.timeNote).toBeTruthy();
  });
});

test("new total solar eclipse selects the published 2028 observing coordinates", () => {
  const event = historicalEvents.find((e) => e.date === "2028-07-22");
  useStore.getState().posRef.current = 0;
  applyHistoricalEvent(event);
  expect(posToDate(useStore.getState().posRef.current)).toBe("2028-07-22");
  expect(posToTime(useStore.getState().posRef.current)).toBe("02:55:00");
  expect(useObserverStore.getState().latitude).toBeCloseTo(-15.6);
  expect(useObserverStore.getState().longitude).toBeCloseTo(126.7);
  expect(usePlanetCameraStore.getState().planCamLat).toBeCloseTo(-15.6);
  expect(usePlanetCameraStore.getState().planCamLong).toBeCloseTo(126.7);
  expect(useHistoricalEventsStore.getState().pendingFocus.target).toBe("Sun");
});

test.each([
  ["kirch-1680", "1680-11-14", "04:30:00", 50.259, 10.964, "Eros"],
  ["great-comet-1680-december", "1680-12-29", "17:00:00", 51.9244, 4.4777, "Halleys"],
])("1680 event %s uses the intended comparison body and observer", (id, date, time, lat, lon, target) => {
  const originalSettings = useSettingsStore.getState().settings;
  const event = historicalEvents.find((item) => item.id === id);
  expect(event).toBeDefined();
  useStore.getState().posRef.current = 0;
  applyHistoricalEvent(event);
  expect(posToDate(useStore.getState().posRef.current)).toBe(date);
  expect(posToTime(useStore.getState().posRef.current)).toBe(time);
  expect(useObserverStore.getState().latitude).toBeCloseTo(lat);
  expect(useObserverStore.getState().longitude).toBeCloseTo(lon);
  expect(usePlanetCameraStore.getState().planCamLat).toBeCloseTo(lat);
  expect(usePlanetCameraStore.getState().planCamLong).toBeCloseTo(lon);
  expect(useHistoricalEventsStore.getState().pendingFocus.target).toBe(target);
  useSettingsStore.setState({ settings: originalSettings });
});

test("selecting an event synchronizes the time, observer, camera and focus", () => {
  const originalSettings = useSettingsStore.getState().settings;
  const event = historicalEvents.find((e) => e.id === "machholz-1985");
  useStore.getState().posRef.current = 0;
  applyHistoricalEvent(event);
  expect(posToDate(useStore.getState().posRef.current)).toBe(event.date);
  expect(posToTime(useStore.getState().posRef.current)).toBe(event.time);
  expect(useStore.getState().planetCamera).toBe(true);
  expect(usePlanetCameraStore.getState().planetCameraTarget).toBe("Earth");
  expect(usePlanetCameraStore.getState().planCamLat).toBeCloseTo(event.latitude);
  expect(usePlanetCameraStore.getState().planCamLong).toBeCloseTo(event.longitude);
  expect(useObserverStore.getState().latitude).toBeCloseTo(event.latitude);
  expect(useObserverStore.getState().longitude).toBeCloseTo(event.longitude);
  expect(useHistoricalEventsStore.getState().pendingFocus.target).toBe("Halleys");
  expect(useSettingsStore.getState().getSetting("Halleys").visible).toBe(true);
  useSettingsStore.setState({ settings: originalSettings });
});
