# January 2027 existing-geometry trial

**Historical experiment:** the January local-fit coefficients have been removed from the model. The wide-interval coefficients are active again; the experimental results below are preserved for reference.

## Ten-second precision refinement

The current iteration fits incremental changes to the same existing `2D-M` and `2M` rotations using the higher-precision ten-second output for January 1–5 00:00, 2027. A regularized approximate phase model predicted separation RMS 4.806 to 0.059 arcseconds and Dec RMS 0.539 to 0.014 arcseconds on the fitted interval. These are in-sample estimates, not verified simulator results. A three-day diagnostic predicted 0.630 arcsecond RMS on day four, but the four-day coefficients were fitted to that day too; no independent holdout remains. Geometric phase, reference conventions, and later rotations differ from the approximation. A simulator export is required. Settings affect all dates.

The preceding four-day trial can be restored with:

```
LUNAR_PERIODIC_ORIENTATION_COS_DEG = [0.00670052, -0.01089441, -0.01890430]
LUNAR_PERIODIC_ORIENTATION_SIN_DEG = [0.02039899, 0.06893497, -0.08250560]
LUNAR_ANOMALISTIC_HARMONIC_COS_DEG = [0.07132676, 0.00652063, 0.01251310]
LUNAR_ANOMALISTIC_HARMONIC_SIN_DEG = [-0.00101245, 0.10249610, -0.03124141]
```

## Four-day refinement

The current coefficients further refine the existing `2D-M` and `2M` terms for January 1–4, using every tenth minute of the January-wide trial. The model changes globally; this is not an automatic four-day window. The residual-space fit with regularization 0.001 predicts separation RMS 39.1 to 4.1 arcseconds for January 1–4 and 36.4 to 6.1 arcseconds January 5–6. Both intervals were inspected when choosing the regularization; neither is independent validation. This is an approximate phase reconstruction, using quantized RA/Dec, not a simulator result. Values below a few arcseconds cannot be established from the ordinary text export. The earlier January-wide trial can be restored with:

```
LUNAR_PERIODIC_ORIENTATION_COS_DEG = [0.00182144, -0.01739674, 0.00619524]
LUNAR_PERIODIC_ORIENTATION_SIN_DEG = [0.01597979, 0.05059386, -0.03598980]
LUNAR_ANOMALISTIC_HARMONIC_COS_DEG = [0.07199308, 0.01099989, -0.00034142]
LUNAR_ANOMALISTIC_HARMONIC_SIN_DEG = [-0.00182711, 0.11287550, -0.05343080]
```

## Earlier month-wide trial

This trial changes only coefficients of the existing `2D-M` and `2M` lunar orientation rotations. It adds no geometric element. It alters the model globally, even though the coefficients are fitted locally: do not treat it as valid outside January. The fixed orientation remains disabled and the recent nodal-frame and distance trials remain as they were.

Rollback, in `src/components/MoonSolarCoupledEccentric.jsx`:

```
LUNAR_PERIODIC_ORIENTATION_COS_DEG = [0.00098274, -0.00094780, -0.00222276]
LUNAR_PERIODIC_ORIENTATION_SIN_DEG = [-0.00000864, 0.03014245, -0.06964793]
LUNAR_ANOMALISTIC_HARMONIC_COS_DEG = [-0.00056071, 0.00121469, 0.00098376]
LUNAR_ANOMALISTIC_HARMONIC_SIN_DEG = [-0.00110433, 0.05165714, -0.11943443]
```

The inputs are the user's geocentric Moon and Sun exports, 2027-01-01 00:00 to 2027-02-01 00:00 inclusive at one-minute cadence. All 44,641 timestamps match JPL Horizons DE441. Simulator RA is rounded to a whole second of time and Dec to an arcsecond, so its text export cannot establish sub-arcsecond accuracy.

Fit uses hourly samples January 1–23; January 24–31 is reserved for temporal evaluation. The least-squares diagnostic regularizes four coefficient vectors and uses approximate phases reconstructed from apparent coordinates. It predicts tangent-plane separation RMS 246.8 to 39.5 arcseconds in the fit and 212.1 to 150.7 arcseconds in the reserved period; these are approximations, not measured simulator results, and earlier global development used portions of this period. A real export, distance audit and separate-period check are required.
