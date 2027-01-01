import { useSettingsStore, useStore } from "../../store";
import { useObserverStore } from "../Observer/observerStore";
import { usePlanetCameraStore } from "../PlanetCamera/planetCameraStore";
import { dateTimeToPos } from "../../utils/time-date-functions";
import { unitsToKm } from "../../utils/celestial-functions";
import { useHistoricalEventsStore } from "./eventStore";

export function applyHistoricalEvent(event) {
  const model = useStore.getState();
  const camera = usePlanetCameraStore.getState();
  const observer = useObserverStore.getState();
  const settings = useSettingsStore.getState();
  if (model.run) model.toggleRun();
  model.posRef.current = dateTimeToPos(event.date, event.time);
  model.updateAC();
  camera.setPlanetCameraTarget("Earth");
  camera.setFollowPlanetRotation(true);
  camera.setPlanCamLat(event.latitude);
  camera.setPlanCamLong(event.longitude);
  camera.setPlanCamHeight(unitsToKm(Number(settings.getSetting("earth")?.actualSize || 0.00426)));
  observer.setLatitude(event.latitude);
  observer.setLongitude(event.longitude);
  const target = settings.getSetting(event.target);
  if (target && target.visible === false) settings.updateSetting({ id: target.id, visible: true });
  model.setPlanetCamera(true);
  useHistoricalEventsStore.getState().requestFocus(event.target);
}
