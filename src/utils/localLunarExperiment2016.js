// Research-only fit to one geocentric four-day JPL interval; disabled unless
// REACT_APP_LUNAR_LOCAL_2016_TRIAL=true at build/start time. Not validated as
// a physical mechanism or for dates outside that interval.
export const LOCAL_LUNAR_2016_EPOCH_MODEL_YEARS = 16.4863070425813;
export const LOCAL_LUNAR_2016_AXES = [
  [-0.9187583867748769, -0.3948202461004574, 0],
  [0.12364732615442889, -0.28773098398243085, 0.9496958563621105],
];
export const LOCAL_LUNAR_2016_COEFFICIENTS_DEG = [
  [0.08504539648412467, 0.0009918944222600432],
  [0.13209315672755506, 0.14520054070868485],
  [-0.04725570640040306, 0.04205762674919428],
  [-0.10426753380735562, 0.26810104283867386],
  [0.07859973192020005, 0.3072077149067394],
];

export function localLunar2016Orientation(modelPosition, moonSpeed) {
  const phase = moonSpeed * (modelPosition - LOCAL_LUNAR_2016_EPOCH_MODEL_YEARS);
  const basis = [1, Math.sin(phase), 1 - Math.cos(phase),
    (Math.sin(2 * phase) - 2 * Math.sin(phase)) / 2,
    (1 - Math.cos(2 * phase) - 4 * (1 - Math.cos(phase))) / 4];
  const weights = [0, 0];
  basis.forEach((value, i) => {
    weights[0] += value * LOCAL_LUNAR_2016_COEFFICIENTS_DEG[i][0];
    weights[1] += value * LOCAL_LUNAR_2016_COEFFICIENTS_DEG[i][1];
  });
  return [0, 1, 2].map(i => weights[0] * LOCAL_LUNAR_2016_AXES[0][i] + weights[1] * LOCAL_LUNAR_2016_AXES[1][i]);
}
