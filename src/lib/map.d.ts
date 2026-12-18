import type { Point, Match, Translate } from "./model";
export function mountMap(
  el: HTMLElement,
  o: {
    center: Point;
    pick: boolean;
    points: Match[];
    radiusKm?: number;
    translate: Translate;
    onMove: (p: Point) => void;
    onSelect: (id: string) => void;
  },
): {
  update: (p: Point, items: Match[], t: Translate) => void;
  destroy: () => void;
};
