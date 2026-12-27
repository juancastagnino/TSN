# Incremental nodal refinement, 1882–2112

Baseline: `tychos-research/TSN/new-baseline-1882-2112`, daily apparent-of-date geocentric Moon and Sun residuals, 84,007 samples. TYCHOS SHA-256 `2dcabb6d66e3f0ae19021065441b1d09f4a58b341efe12948f33fdf957c8a737`; JPL SHA-256 `3f6306abb428a966ae87002fb85405b5e057ae72358ba38ea3f6d13ef54ca556`. The export label is user-supplied and settings were not embedded. Baseline Moon separation mean/RMS 0.088562/0.105841 degrees. A separate distance audit of matching source hashes gave geocentric range mean/RMS -552.3/3102.6 km.

The candidate was selected without inspecting the 2026–2112 outcome: `lunar_residual_phase_map.py` fit 1882-06-21 to 2000-06-20 and compared the candidate family against 2000-06-21 to 2026-06-20. Both periods had already contributed to earlier model development, so neither is an independent holdout. The fixed candidate fit the first period better but worsened the second. A node-phase rotation improved both and was selected. Phases use a model node and approximate apparent-coordinate proxies; these are not a physical derivation. Full candidate diagnostics are in `baseline_1882_2026`.

After candidate selection, `evaluate_selected_node.py` evaluated its unchanged coefficients on future dates. Exact spherical separation is calculated from rotations applied to rounded exported RA/Dec; this is a residual-domain estimate, not a simulation export.

| Interval | RA RMS before → estimated after ° | Dec RMS before → estimated after ° | Angular separation RMS before → estimated after ° |
|---|---:|---:|---:|
| 1882–2000 fit | 0.047590 → 0.046184 | 0.047117 → 0.041465 | 0.065646 → 0.060690 |
| 2000–2026 previously inspected | 0.045758 → 0.041864 | 0.082877 → 0.062032 | 0.093794 → 0.073832 |
| 2026–2112 future check | 0.056374 → 0.050450 | 0.135686 → 0.113499 | 0.146243 → 0.123502 |
| 1882–2112 combined | 0.050862 → 0.047372 | 0.093806 → 0.078320 | 0.105841 → 0.090605 |

`LUNAR_NODE_REFINEMENT_TRIAL_ENABLED` adds the incremental rotation after the previous global nodal trial. Cosine coefficients in degrees: `[-0.001018409, -0.033707825, -0.016690422]`; sine coefficients `[0.032371817, 0.000300624, 0.002133262]`. Disable that flag to recover the unchanged baseline; leave the preceding global trial as it was. The extra operation uses the same node phase, and therefore tests a refinement of the existing representation, not an independent phase or established mechanism. The future interval is no longer blind after this check. Preserve both the baseline and settings for reproducibility.

The geocentric radius is preserved mathematically by the added rotation, but only the real model export and distance audit can verify the implementation. Use matching JPL conventions and sampling. The observed Sun residual and coordinate-frame uncertainty remain unresolved.

## Full simulator verification

The following export (`new tests v1 vs JPL`) confirmed 84,007 matching samples, exactly identical JPL RA/Dec and identical Sun TYCHOS RA/Dec against the saved baseline. TYCHOS SHA-256 `a1ac65d0ef0fff7397bb7d1ae827df72aebfd464816ecb4e172fba6a69aedd3d`; JPL SHA-256 unchanged. The user-declared label and settings remain unverified by metadata.

| Interval | RA RMS before → after ° | Dec RMS before → after ° | Separation RMS before → after ° |
|---|---:|---:|---:|
| 1882–2000 fit | 0.047590 → 0.046185 | 0.047117 → 0.041465 | 0.065646 → 0.060691 |
| 2000–2026 previously inspected | 0.045758 → 0.041862 | 0.082877 → 0.062032 | 0.093794 → 0.073831 |
| 2026–2112 future check | 0.056374 → 0.050443 | 0.135686 → 0.113499 | 0.146243 → 0.123499 |
| 1882–2112 overall | 0.050862 → 0.047370 | 0.093806 → 0.078319 | 0.105841 → 0.090603 |

The distance audit reports mean/RMS -552.3/3102.6 km in both runs to displayed precision. Moon mean separation decreased 0.088562 → 0.076531 degrees. The finite-window 27.213-day Dec FFT peak decreased 0.0961 → 0.0635 degrees; this does not identify a physical cause. The future period has now been examined and should not be called a blind holdout for later decisions.

## Next candidate explored and rejected

A further `node+apsis` proxy-phase rotation was fit on 1882–2000 and selected because it also improved 2000–2026 in the residual-domain map (`after_node_1882_2026`). Applied to the already-inspected future, its estimated 2026–2112 separation RMS worsened 0.123499 → 0.137479 degrees; overall worsened 0.090603 → 0.096159. Refitting all dates before 2026 worsened future to 0.138324 and overall to 0.096391. Both are approximate mathematical estimates using fixed-obliquity apparent-coordinate phase proxies, not simulator runs or physical conclusions. The future interval was already inspected during prior model evaluation, so it is not an independent holdout. This candidate was not implemented; the successful nodal refinement remains enabled.
