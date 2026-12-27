// Research-only fit to a four-day 2026 geocentric JPL interval. Disabled by
// default; this is neither a general lunar model nor a physical derivation.
export const LOCAL_LUNAR_2026_EPOCH_MODEL_YEARS = 26.485143432103328;
export const LOCAL_LUNAR_2026_AXES = [
  [0.3292706272269439, 0.9442355924479732, 0],
  [0.10517816105441086, -0.03667737092093422, 0.9937767983302592],
];
export const LOCAL_LUNAR_2026_COEFFICIENTS_DEG = [
  [0.04384505014685892, 0.024792051952877807],
  [-0.031220990430553063, -0.08425574916859627],
  [-0.05500294029796332, -0.017379410539342267],
  [0.10317882052199306, -0.13893957208591995],
  [0.0515559180838998, -0.06158122069502723],
];

export function localLunar2026Orientation(modelPosition, moonSpeed) {
  const phase = moonSpeed * (modelPosition - LOCAL_LUNAR_2026_EPOCH_MODEL_YEARS);
  const basis = [1, Math.sin(phase), 1 - Math.cos(phase),
    (Math.sin(2 * phase) - 2 * Math.sin(phase)) / 2,
    (1 - Math.cos(2 * phase) - 4 * (1 - Math.cos(phase))) / 4];
  const weights = [0, 0];
  basis.forEach((value, i) => {
    weights[0] += value * LOCAL_LUNAR_2026_COEFFICIENTS_DEG[i][0];
    weights[1] += value * LOCAL_LUNAR_2026_COEFFICIENTS_DEG[i][1];
  });
  return [0, 1, 2].map(i => weights[0] * LOCAL_LUNAR_2026_AXES[0][i] + weights[1] * LOCAL_LUNAR_2026_AXES[1][i]);
}
