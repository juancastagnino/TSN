# Shared-axis lunar orientation trial

The D and 2D+M orientation terms have nearly parallel fitted axes. This trial projects both terms onto a fixed axis `[0, -0.3977772982704228, 0.9174820003578725]` in the existing equatorial convention and combines their rotations. It retains the two independent phase harmonics, but reduces two rotation applications and 12 fitted scalar coefficients to one rotation and four. The fixed axis is a simplification, not a demonstrated physical mechanism or an exact algebraic identity.

The combined coefficients, in degrees, are D cosine/sine `-0.00008742700646003, -0.0327526477638742`, and 2D+M cosine/sine `-0.0000250093662457498, 0.0333033216096773`. Projection and the combination of sequential rotations are approximate. Sampling a 360 by 360 phase grid gave 0.3843 arcseconds RMS and 0.6363 arcseconds maximum rotation difference; this is not a proven global bound.

An actual geocentric simulator export at 97 hourly instants from 2026-12-14 through 2026-12-18 compared the preceding nodal-merge version with this trial. Moon direction changed by 0.4812 arcseconds RMS and 0.5553 arcseconds maximum. Angular separation RMS against the same JPL samples changed from 185.8927 to 186.3139 arcseconds. Maximum Earth–Moon range difference was approximately 0.000000006 km, and the Sun vector was unchanged at export precision. These samples do not validate long-term behaviour.

The preceding 1882–2112 daily run, with the node merge but before this trial, has Moon angular separation RMS 0.081596 degrees and distance RMS 3,102.6 km. Compare the current trial over the same interval and sampling; copies of the preceding Moon and Sun comparison CSVs were saved in the system temporary directory as `tychos_1882_2112_node_merge_moon.csv` and `tychos_1882_2112_node_merge_sun.csv`.

`LUNAR_SHARED_LONGITUDE_AXIS_TRIAL_ENABLED` controls the trial. Setting it to false restores the previous two sequential rotations. The existing nodal merge is controlled separately. Both original rotations also remain available when either individual component is disabled. The short-interval local fitting trials are not enabled by this change.
