import { expect, test } from "vitest";
import {
  districts,
  center,
  districtForPin,
  namedDistrict,
} from "../src/lib/district";

test("all district centres agree with the local boundaries", async () => {
  expect(districts.length).toBe(38);
  expect(new Set(districts.map((d) => d.ta)).size).toBe(38);
  for (const d of districts) {
    expect(namedDistrict(center(d))).toBe(d);
    expect(await districtForPin(center(d))).toBe(d);
  }
});
test("pins follow district borders without guessing a nearest district", async () => {
  expect((await districtForPin({ lat: 11.672, lng: 78.14 }))?.name).toBe(
    "Salem",
  );
  expect((await districtForPin({ lat: 12.1218, lng: 78.1554 }))?.name).toBe(
    "Dharmapuri",
  );
  expect(await districtForPin({ lat: 11.935, lng: 79.83 })).toBeUndefined();
  expect(await districtForPin({ lat: 12.97, lng: 77.59 })).toBeUndefined();
});
