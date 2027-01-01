import { radToRa, radToDec } from "./celestial-functions";

test("export formatting keeps fractional seconds and normalizes carries", () => {
  const hours = (h) => h * Math.PI / 12;
  const phi = (degrees) => Math.PI / 2 - degrees * Math.PI / 180;
  expect(radToRa(hours(13 + 24 / 60 + 13.749 / 3600), 3)).toBe("13h24m13.749s");
  expect(radToDec(phi(-13 - 49 / 60 - 29.562 / 3600), 3)).toBe("-13°49'29.562\"");
  expect(radToRa(hours(23 + 59 / 60 + 59.9999 / 3600), 3)).toBe("00h00m00.000s");
  expect(radToDec(phi(10 + 59 / 60 + 59.9999 / 3600), 3)).toBe("11°00'00.000\"");
});
