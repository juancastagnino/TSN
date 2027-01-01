import { useRef, useEffect } from "react";
import { useControls, useCreateStore, Leva, folder } from "leva";
import { useStore } from "../store";
import {
  posToDate,
  posToTime,
  speedFactOpts,
} from "../utils/time-date-functions";
import { useObserverStore } from "./Observer/observerStore";
import { formatGlobalPosition } from "./Observer/observerPosition";
import { useHistoricalEventsStore } from "./HistoricalEvents/eventStore";
import {
  useMainControlsConfig,
  useTraceConfig,
  usePlanetOrbitsConfig,
  useStarsHelpersConfig,
} from "./Menus/menuConfigs";

const LevaUI = () => {
  const levaStore = useCreateStore();
  const {
    showLevaMenu,
    speedMultiplier,
    setSpeedMultiplier,
    speedFact,
    setSpeedFact,
    actualPlanetSizes,
    orbits,
    ephimerides,
    showPositions,
    searchStars,
    planetCamera,
    cameraTransitioning,
    setOrbits,
    setActualPlanetSizes,
  } = useStore();

  // Load extracted configurations
  const mainControls = useMainControlsConfig();
  const traceControls = useTraceConfig();
  const planetOrbitsControls = usePlanetOrbitsConfig();
  const starsHelpersControls = useStarsHelpersConfig();
  const currentGlobalPosition = useObserverStore(
    (state) => state.currentGlobalPosition
  );
  const referenceGlobalPosition = useObserverStore(
    (state) => state.referenceGlobalPosition
  );
  const referenceTime = useObserverStore((state) => state.referenceTime);
  const displacementKm = useObserverStore((state) => state.displacementKm);
  const observerLatitude = useObserverStore((state) => state.latitude);
  const observerLongitude = useObserverStore((state) => state.longitude);
  const showEvents = useHistoricalEventsStore((state) => state.open);

  const [, set1] = useControls(
    () => ({
      "1 step equals": {
        value: speedMultiplier,
        step: 1,
        onChange: setSpeedMultiplier,
      },
      "\u{000D}": {
        value: speedFact,
        options: speedFactOpts,
        onChange: setSpeedFact,
      },
    }),
    { store: levaStore }
  );

  const [, set2] = useControls(() => ({
    Controls: folder(mainControls, { collapsed: false }),
    Trace: folder(traceControls, { collapsed: true }),
    "Planets & Orbits": folder(planetOrbitsControls, { collapsed: true }),
    "Stars & Helpers": folder(starsHelpersControls, { collapsed: true }),
    Settings: folder({}, { collapsed: true }),
  }));

  // Sync state changes triggered outside of Leva back into the UI
  useEffect(() => {
    set2({
      "Actual planet sizes": actualPlanetSizes,
      // Orbits: orbits,
      Ephemerides: ephimerides,
      "Historical events": showEvents,
      "Planet camera": planetCamera,
      Positions: showPositions,
      Search: searchStars,
    });
  }, [
    actualPlanetSizes,
    orbits,
    ephimerides,
    showEvents,
    planetCamera,
    showPositions,
    searchStars,
    set2,
  ]);

  // These fields sit inside the nested Trace / Observer Leva folder. They
  // must be refreshed explicitly: Leva otherwise retains the values that
  // existed when its schema was first created.
  useEffect(() => {
    if (!set2) return;
    set2({
      "PVP XYZ (km)": formatGlobalPosition(currentGlobalPosition),
      Latitude: observerLatitude,
      Longitude: observerLongitude,
      "Reference date":
        referenceGlobalPosition && referenceTime !== null
          ? `${posToDate(referenceTime)} ${posToTime(referenceTime)}`
          : "not set",
      "Displacement (km)": Number(displacementKm.toFixed(2)),
    });
  }, [
    currentGlobalPosition,
    observerLatitude,
    observerLongitude,
    referenceGlobalPosition,
    referenceTime,
    displacementKm,
    set2,
  ]);

  const prevTransitioningRef = useRef(false);
  useEffect(() => {
    setActualPlanetSizes(planetCamera ? true : false);
  }, [planetCamera, setActualPlanetSizes]);

  useEffect(() => {
    if (
      prevTransitioningRef.current === true &&
      cameraTransitioning === false &&
      planetCamera
    ) {
      setOrbits(false);
    }

    if (!planetCamera) {
      setOrbits(true);
    }

    prevTransitioningRef.current = cameraTransitioning;
  }, [planetCamera, cameraTransitioning, setOrbits]);

  return (
    <>
      <Leva
        store={levaStore}
        fill
        titleBar={false}
        hideCopyButton
        theme={{
          sizes: { controlWidth: "40%" },
          fontSizes: { root: "12px" },
          fonts: { mono: "" },
          colors: { highlight1: "#FFFFFF", highlight2: "#FFFFFF" },
        }}
      />
      <div
        hidden={!showLevaMenu}
        style={{ maxHeight: "80vh", overflow: "auto" }}
      >
        <Leva
          fill
          titleBar={false}
          hideCopyButton
          theme={{
            sizes: { controlWidth: "40%" },
            fontSizes: { root: "12px" },
            fonts: { mono: "" },
            colors: { highlight1: "#FFFFFF", highlight2: "#FFFFFF" },
          }}
        />
      </div>
    </>
  );
};

export default LevaUI;
