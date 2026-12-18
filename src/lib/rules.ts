import { cities, day, inRange, km, sortProfiles, visitState } from "./core";
import type { Match, Search, Visit, Service, Booking } from "./model";
export const defaults = (): Search => ({
  query: "",
  mode: "",
  fee: "",
  language: "",
  available: false,
  rating: 0,
  sort: "nearest",
  point: cities.Salem,
  map: false,
});
export function eligible(list: Match[], s: Search) {
  if (!inRange(s.point)) return [];
  const terms: Record<string, string> = {
    முழங்கால்: "knee",
    முதுகு: "back",
    தோள்: "shoulder",
    விளையாட்டு: "sports",
    இயக்கம்: "mobility",
    "அறுவை சிகிச்சை": "post-operative",
  };
  const q = s.query.trim().toLowerCase();
  return sortProfiles(
    list
      .filter(
        (p) =>
          inRange(p) &&
          (!s.language || p.languages?.includes(s.language)) &&
          p.score >= s.rating,
      )
      .map((p) => {
        const distance = km(s.point, p);
        const services = p.services.filter(
          (v) =>
            (!s.mode || v.mode === s.mode) &&
            (s.fee === "" || v.price <= Math.round(Number(s.fee) * 100)) &&
            (v.mode !== "Home" || distance <= p.radius),
        );
        const matches = [
          p.fullName,
          p.clinicAddress,
          p.clinicName,
          p.specializations,
          ...services.map((v) => v.name),
        ].some(
          (x) =>
            x?.toLowerCase().includes(q) ||
            (terms[q] && x?.toLowerCase().includes(terms[q])),
        );
        return {
          ...p,
          km: distance,
          services: matches ? services : [],
          fromPrice: Math.min(...services.map((v) => v.price)),
        };
      })
      .filter((p) => p.services.length && (!s.available || p.next)),
    s.sort,
  );
}
export function choose(list: Service[], b: Booking) {
  const explicit = list.find((s) => s.id === b.serviceId);
  const matches = list.filter((s) => !b.mode || s.mode === b.mode);
  return explicit ?? (matches.length === 1 ? matches[0] : undefined);
}
export function groups(visits: Visit[], now: number) {
  const vs = visits
    .map((a) => ({ ...a, status: visitState(a, now) }))
    .sort((a, b) => a.start - b.start);
  const confirmed = vs.filter((v) => v.status === "CONFIRMED");
  return {
    upcoming: confirmed.filter((v) => v.end > now),
    pending: vs
      .filter((v) => v.status === "REQUESTED")
      .sort((a, b) => a.expires - b.expires),
    history: vs
      .filter((v) => !["CONFIRMED", "REQUESTED"].includes(v.status))
      .reverse(),
    outcomes: confirmed.filter((v) => v.end <= now),
    today: confirmed.filter((v) => day(0, v.start) === day(0, now)),
    completed: vs.filter((v) => v.status === "COMPLETED").reverse(),
  };
}
export const nextDate = (d: string, offset: number) =>
  day(offset, Date.parse(d + "T00:00:00+05:30"));
