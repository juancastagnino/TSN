// Dates are represented in model years. Allow sub-millisecond rounding noise,
// while never adding a whole sample beyond the requested endpoint.
export function withinEphemerisEnd(currentPos, endPos, increment) {
  const tolerance = 1e-11;
  return increment < 0
    ? currentPos >= endPos - tolerance
    : currentPos <= endPos + tolerance;
}
