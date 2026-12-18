import type {
  Point,
  Profile,
  Visit,
  Status,
  Match,
  Service,
  Shift,
  Payload,
} from "./model";
export const cities: Record<"Salem" | "Chennai", Point>;
export const SEARCH_RADIUS_KM: number;
export function inRange(p: Point): boolean;
export function km(a: Point, b: Point): number;
export function day(n?: number, t?: number): string;
export function time(
  t: number,
  options?: Intl.DateTimeFormatOptions,
  locale?: string,
): string;
export function money(p: number): string;
export function visitState(v: Visit, now?: number): Status;
export function choices(v: Visit, role: string, now?: number): Status[];
export function sortProfiles(matches: Match[], sort: string): Match[];
export function requestData(
  p: Profile,
  s: Service,
  start: number,
  m: number,
  id: string,
  replaces?: string,
  point?: Point,
  address?: string,
): Payload;
export function windowsValid(w: Shift[]): boolean;
