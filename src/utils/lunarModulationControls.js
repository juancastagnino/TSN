// These switches control the geometry itself, including the hidden plot model.
// Missing properties in older settings documents retain the current defaults.
export const LUNAR_MODULATION_CONTROLS = [
  { key: 'lunarSolarEvectionEnabled', label: '2D−M solar displacement', group: 'Displacements' },
  { key: 'lunarSolarVariationEnabled', label: '2D solar displacement', group: 'Displacements' },
  { key: 'lunarPairedRadialEnabled', label: 'Earth–Moon paired displacement', group: 'Displacements' },
  { key: 'lunarEvectionDistanceEnabled', label: '2D−M distance displacement', group: 'Displacements' },
  { key: 'lunarPeriodicEvectionEnabled', label: '2D−M orientation', group: 'Periodic orientations' },
  { key: 'lunarSolarApsidalEnabled', label: 'Solar–apsidal orientation', group: 'Periodic orientations' },
  { key: 'lunarSolarNodeEnabled', label: 'Solar–node orientation', group: 'Periodic orientations' },
  { key: 'lunarSolarAnnualEnabled', label: 'Annual solar orientation', group: 'Periodic orientations' },
  { key: 'lunarAnomalisticHarmonicEnabled', label: '2M orientation', group: 'Periodic orientations' },
  { key: 'lunarEvectionNodeEnabled', label: '2D−M and node orientation', group: 'Periodic orientations' },
  { key: 'lunarVariationNodeEnabled', label: '2D and node orientation', group: 'Periodic orientations' },
  { key: 'lunarSharedLongitudeEnabled', label: 'D and 2D+M orientation (combined)', group: 'Periodic orientations' },
  { key: 'lunarAnomalisticSolarEnabled', label: 'M minus Sun orientation', group: 'Periodic orientations' },
  { key: 'lunarElongationApsidalEnabled', label: 'D and apsidal orientation', group: 'Periodic orientations' },
  { key: 'lunarAnomalisticPlusSolarEnabled', label: 'M plus Sun orientation', group: 'Periodic orientations' },
  { key: 'lunarMergedNodalEnabled', label: 'Node and PVP orientation (combined)', group: 'Periodic orientations' },
];

export const lunarModulationEnabled = (setting, key) => setting?.[key] !== false;
