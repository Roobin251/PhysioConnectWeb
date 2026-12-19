import { useEffect, useState } from "react";
import type { Point } from "./model";
import districts from "./districts.json";
export { districts };
export type District = (typeof districts)[number];
export const center = ({ lat, lng }: District): Point => ({ lat, lng });
export const namedDistrict = ({ lat, lng }: Point) =>
  districts.find((d) => d.lat === lat && d.lng === lng);

export function savedArea() {
  const value = localStorage.getItem("pc.city");
  const district = districts.find((d) => d.name === value);
  return district ? { point: center(district), areaChosen: true } : {};
}

type Boundary = { bounds: number[]; rings: number[][] };
function contains(
  { bounds: [left, bottom, right, top], rings }: Boundary,
  x: number,
  y: number,
) {
  if (x < left || y < bottom || x > right || y > top) return false;
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const a = ring[i + 1],
        b = ring[j + 1];
      if (
        a > y !== b > y &&
        x < ring[i] + ((ring[j] - ring[i]) * (y - a)) / (b - a)
      )
        inside = !inside;
    }
  }
  return inside;
}
// Only custom pins need the map data. Coordinates are stored in units of 0.0001°.
export async function districtForPin({ lat, lng }: Point) {
  const borders: Record<string, Boundary> = (await import("./tn-borders.json"))
    .default;
  return districts.find((d) =>
    contains(borders[d.name], lng * 10000, lat * 10000),
  );
}

export function useDistrict(point?: Point) {
  const [match, setMatch] = useState<{ point: Point; district?: District }>();
  const preset = point && namedDistrict(point);
  useEffect(() => {
    if (!point || preset) return;
    let active = true;
    districtForPin(point).then(
      (district) => {
        if (active) setMatch({ point, district });
      },
      () => {
        if (active) setMatch({ point });
      },
    );
    return () => {
      active = false;
    };
  }, [point, preset]);
  return preset ?? (match?.point === point ? match?.district : undefined);
}
