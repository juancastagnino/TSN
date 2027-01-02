import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import EditSettings from "./EditSettings";
import { useStore, useSettingsStore } from "../../store";
import { LUNAR_MODULATION_CONTROLS } from "../../utils/lunarModulationControls";
import {
  applyCelestialSettingsDocument,
  getCurrentCelestialSettingsDocument,
} from "../../utils/saveAndLoadSettings";

let mockLevaStore;

jest.mock("leva", () => {
  const leva = jest.requireActual("leva");
  return {
    ...leva,
    useCreateStore: () => {
      mockLevaStore = leva.useCreateStore();
      return mockLevaStore;
    },
    // Exercise the real control schema, setters and effects without the UI layout.
    Leva: () => null,
  };
});

const initialSettings = JSON.parse(
  JSON.stringify(useSettingsStore.getState().settings)
);
const initialMoonNode = initialSettings.find((s) => s.id === "moon-node");
const initialMoonPlane = initialSettings.find((s) => s.id === "moon-plane");
const initialMercury = initialSettings.find((s) => s.name === "Mercury");
const initialMercuryPlane = initialSettings.find(
  (s) => s.name === "Mercury Plane"
);
const initialVenus = initialSettings.find((s) => s.name === "Venus");
const initialVenusPlane = initialSettings.find((s) => s.name === "Venus Plane");
let root;
let container;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  useSettingsStore.setState({
    settings: JSON.parse(JSON.stringify(initialSettings)),
  });
  useStore.setState({ editSettings: true });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test("opens with lunar geometry controls and only meaningful visibility toggles", () => {
  act(() => root.render(<EditSettings />));

  const data = mockLevaStore.getData();
  expect(
    data[
      "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Nodal Deferent.Lunar Nodal Deferentspeed"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Plane Deferent.Lunar Plane DeferentorbitTilta"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Earth.Moon.Lunar Apsidal Frame.Lunar Apsidal Geometry.Lunar Apsidal GeometryorbitRadius"
    ]
  ).toBeDefined();
  expect(Object.keys(data).some((path) => path.includes("Lunar Apsidal Equant"))).toBe(false);
  expect(
    data[
      "Settings.Earth.Moon.Lunar Modulation Frame.Earth–Sun–Moon Modulations.Earth–Sun–Moon ModulationssolarVariationRadius"
    ]
  ).toBeDefined();
  expect(
    Object.keys(data).some((path) =>
      path.includes("Lunar Apsidal Tangential Action")
    )
  ).toBe(false);
  expect(data["Show / Hide settings.Moonvisible"].value).toBe(true);
  expect(data["Show / Hide settings.Lunar Nodal Deferentvisible"]).toBeUndefined();
  expect(data["Show / Hide settings.Lunar Plane Deferentvisible"]).toBeUndefined();
  expect(
    Object.keys(data).some((path) => path.includes("Moon deferent B"))
  ).toBe(false);
});

test("lunar modulation switches update, serialize, reload and reset", () => {
  act(() => root.render(<EditSettings />));
  const prefix = "Settings.Earth.Moon.Lunar Modulation Frame";
  const displacement = `${prefix}.Displacements.lunarToggle_lunarEvectionDistanceEnabled`;
  const orientation = `${prefix}.Periodic orientations.lunarToggle_lunarSolarNodeEnabled`;
  expect(mockLevaStore.get(displacement)).toBe(true);
  expect(mockLevaStore.get(orientation)).toBe(true);
  act(() => mockLevaStore.set({ [displacement]: false, [orientation]: false }, true));
  const setting = useSettingsStore.getState().getSetting("moon-solar-eccentric");
  expect(setting.lunarEvectionDistanceEnabled).toBe(false);
  expect(setting.lunarSolarNodeEnabled).toBe(false);
  const document = getCurrentCelestialSettingsDocument();
  const saved = document.bodies.find((body) => body.id === "moon").motion.solarCoupledEccentric;
  expect(saved.lunarEvectionDistanceEnabled).toBe(false);
  expect(saved.lunarSolarNodeEnabled).toBe(false);
  act(() => useSettingsStore.getState().resetSettings());
  expect(mockLevaStore.get(displacement)).toBe(true);
  expect(mockLevaStore.get(orientation)).toBe(true);
  act(() => applyCelestialSettingsDocument(JSON.parse(JSON.stringify(document))));
  expect(useSettingsStore.getState().getSetting("moon-solar-eccentric").lunarEvectionDistanceEnabled).toBe(false);
  expect(mockLevaStore.get(displacement)).toBe(false);
  expect(mockLevaStore.get(orientation)).toBe(false);
});

test("each active lunar modulation has an independently editable switch", () => {
  act(() => root.render(<EditSettings />));
  const prefix = "Settings.Earth.Moon.Lunar Modulation Frame";
  for (const { key, group } of LUNAR_MODULATION_CONTROLS) {
    const path = `${prefix}.${group}.lunarToggle_${key}`;
    expect(mockLevaStore.get(path)).toBe(true);
    act(() => mockLevaStore.set({ [path]: false }, true));
    expect(useSettingsStore.getState().getSetting("moon-solar-eccentric")[key]).toBe(false);
    act(() => mockLevaStore.set({ [path]: true }, true));
    expect(useSettingsStore.getState().getSetting("moon-solar-eccentric")[key]).toBe(true);
  }
});

test("groups Mars and Eros stages beneath their bodies and exposes one visibility toggle each", () => {
  act(() => root.render(<EditSettings />));

  const data = mockLevaStore.getData();
  expect(
    data[
      "Settings.Mars.Mars Binary Geometry.Mars Binary Annual Frame.Mars Binary Annual Framespeed"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Small Bodies.Eros.Eros Sun-Relative Geometry.Eros Annual Centre Oscillation.Eros Annual Centre Oscillationamplitude"
    ]
  ).toBeDefined();
  expect(data["Show / Hide settings.Marsvisible"]).toBeDefined();
  expect(data["Show / Hide settings.Erosvisible"]).toBeDefined();
  expect(data["Show / Hide settings.Mars Binary Annual Framevisible"]).toBeUndefined();
  expect(data["Show / Hide settings.Eros Local Deferentvisible"]).toBeUndefined();
});

test("hides zero-valued parameters by default and reveals them on request", () => {
  act(() => root.render(<EditSettings />));

  const zeroPath =
    "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Nodal Deferent.Lunar Nodal DeferentorbitRadius";
  const nonZeroPath =
    "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Nodal Deferent.Lunar Nodal Deferentspeed";

  expect(mockLevaStore.get("Show zero values")).toBe(false);
  expect(mockLevaStore.getData()[zeroPath]).toBeDefined();
  expect(mockLevaStore.getVisiblePaths()).not.toContain(zeroPath);
  expect(mockLevaStore.getVisiblePaths()).toContain(nonZeroPath);

  act(() =>
    mockLevaStore.set({ "Show zero values": true }, true)
  );
  expect(mockLevaStore.getVisiblePaths()).toContain(zeroPath);

  act(() =>
    mockLevaStore.set({ "Show zero values": false }, true)
  );
  expect(mockLevaStore.getVisiblePaths()).not.toContain(zeroPath);
});

test("edits, resets and reopens lunar controls without losing synchronization", () => {
  act(() => root.render(<EditSettings />));
  const nodePath =
    "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Nodal Deferent.Lunar Nodal Deferentspeed";
  const planePath =
    "Settings.Earth.Moon.Lunar Nodal / Plane Frame.Lunar Plane Deferent.Lunar Plane DeferentorbitTilta";

  act(() =>
    mockLevaStore.set(
      {
        [nodePath]: "\u200B-0.4",
        [planePath]: "\u200B6",
      },
      true
    )
  );
  expect(
    Number(useSettingsStore.getState().getSetting("moon-node").speed)
  ).toBe(-0.4);
  expect(
    Number(useSettingsStore.getState().getSetting("moon-plane").orbitTilta)
  ).toBe(6);

  act(() => useSettingsStore.getState().resetSettings());
  expect(Number(mockLevaStore.get(nodePath).replace(/\u200B/g, ""))).toBe(
    Number(initialMoonNode.speed)
  );
  expect(Number(mockLevaStore.get(planePath).replace(/\u200B/g, ""))).toBe(
    Number(initialMoonPlane.orbitTilta)
  );

  act(() => useStore.setState({ editSettings: false }));
  act(() => useStore.setState({ editSettings: true }));
  expect(Number(mockLevaStore.get(planePath).replace(/\u200B/g, ""))).toBe(
    Number(initialMoonPlane.orbitTilta)
  );
});

test("serializes the latest edited value rather than the menu's initial snapshot", () => {
  act(() => root.render(<EditSettings />));
  const speedPath =
    "Settings.Earth.Moon.Moon Orbit.Moon.Moonspeed";

  act(() =>
    mockLevaStore.set({ [speedPath]: "\u200B83.2851946888" }, true)
  );

  const document = getCurrentCelestialSettingsDocument();
  const moon = document.bodies.find((body) => body.id === "moon");
  expect(Number(moon.motion.orbit.speed)).toBe(83.2851946888);
});

test("loads a saved unified model back into the store and visible controls", () => {
  act(() => root.render(<EditSettings />));
  const speedPath =
    "Settings.Earth.Moon.Moon Orbit.Moon.Moonspeed";

  act(() =>
    mockLevaStore.set({ [speedPath]: "\u200B83.2851946888" }, true)
  );
  const savedDocument = getCurrentCelestialSettingsDocument();
  const parsedDownloadedFile = JSON.parse(JSON.stringify(savedDocument));

  act(() => useSettingsStore.getState().resetSettings());
  expect(Number(useSettingsStore.getState().getSetting("Moon").speed)).toBe(
    Number(initialSettings.find((setting) => setting.name === "Moon").speed)
  );

  act(() => applyCelestialSettingsDocument(parsedDownloadedFile));
  expect(Number(useSettingsStore.getState().getSetting("Moon").speed)).toBe(
    83.2851946888
  );
  expect(Number(mockLevaStore.get(speedPath).replace(/\u200B/g, ""))).toBe(
    83.2851946888
  );
});

test("editing Pluto does not restore a stale hidden state", () => {
  act(() => root.render(<EditSettings />));

  const data = mockLevaStore.getData();
  expect(
    data[
      "Settings.Outer Planets.Pluto.Pluto Deferent Frame.Pluto deferent.Pluto deferentspeed"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Outer Planets.Pluto.Pluto Eccentric Frame.Pluto Eccentric.Pluto EccentricorbitRadius"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Outer Planets.Pluto.Pluto Eccentric Frame.Pluto.Plutospeed"
    ]
  ).toBeDefined();

  const visibilityPath = "Show / Hide settings.Plutovisible";
  const speedPath = Object.keys(mockLevaStore.getData()).find((path) =>
    path.endsWith(".Plutospeed")
  );
  expect(speedPath).toBeDefined();

  // Pluto starts hidden. Reproduce the author's sequence: show it, then edit it.
  act(() => mockLevaStore.set({ [visibilityPath]: true }, true));
  expect(useSettingsStore.getState().getSetting("Pluto").visible).toBe(true);

  act(() => mockLevaStore.set({ [speedPath]: "\u200B0.123456" }, true));

  const pluto = useSettingsStore.getState().getSetting("Pluto");
  expect(pluto.visible).toBe(true);
  expect(Number(pluto.speed)).toBe(0.123456);
  expect(mockLevaStore.get(visibilityPath)).toBe(true);
});

test("exposes fixed solar-satellite planes without visibility toggles", () => {
  act(() => root.render(<EditSettings />));

  const data = mockLevaStore.getData();
  expect(
    data[
      "Settings.Sun.Mercury.Plane.Mercury PlaneorbitTilta"
    ]
  ).toBeDefined();
  expect(
    data[
      "Settings.Sun.Venus.Plane.Venus PlaneorbitTilta"
    ]
  ).toBeDefined();
  expect(data["Show / Hide settings.Mercury Planevisible"]).toBeUndefined();
  expect(data["Show / Hide settings.Venus Planevisible"]).toBeUndefined();
  expect(
    Object.keys(data).some((path) => path.includes("Mercury Eccentric"))
  ).toBe(false);
  expect(
    Object.keys(data).some((path) => path.includes("Mercury Synodic"))
  ).toBe(false);

  // Preserve the calibrated split between each fixed plane and its planet.
  expect(Number(initialMercuryPlane.orbitCentera)).toBe(10.8);
  expect(Number(initialMercuryPlane.orbitCenterb)).toBe(0.6);
  expect(Number(initialMercuryPlane.orbitCenterc)).toBe(-0.5);
  expect(Number(initialMercuryPlane.orbitTilta)).toBe(-4.5);
  expect(Number(initialMercuryPlane.orbitTiltb)).toBe(-2.5);
  expect(Number(initialMercury.orbitCentera)).toBe(-2);
  expect(Number(initialMercury.orbitCenterb)).toBe(-4.9);
  expect(Number(initialMercury.orbitCenterc)).toBe(0);
  expect(Number(initialMercury.orbitTilta)).toBe(0);
  expect(Number(initialMercury.orbitTiltb)).toBe(0.5);

  expect(Number(initialVenusPlane.orbitCentera)).toBe(-1.322868312130857);
  expect(Number(initialVenusPlane.orbitCenterb)).toBe(0.846478306956517);
  expect(Number(initialVenusPlane.orbitCenterc)).toBe(
    0.0028256060705597465
  );
  expect(Number(initialVenusPlane.orbitTilta)).toBe(3.4);
  expect(Number(initialVenusPlane.orbitTiltb)).toBe(0.2);
  expect(Number(initialVenus.orbitCenterb)).toBe(0);
  expect(Number(initialVenus.orbitTilta)).toBe(0);
  expect(Number(initialVenus.orbitTiltb)).toBe(0);
});
