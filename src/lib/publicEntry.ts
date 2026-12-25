import { center, districts } from "./district";
import type { Search } from "./model";

/** Only named districts, supported visit types and language are accepted from public links. */
export function publicEntry(query: string): {
  language?: "en" | "ta";
  search: Partial<Search>;
} {
  const params = new URLSearchParams(query);
  const district = districts.find((d) => d.name === params.get("district"));
  const language = params.get("lang");
  const visit = params.get("visit");
  return {
    language: language === "en" || language === "ta" ? language : undefined,
    search: {
      ...(district ? { point: center(district), areaChosen: true } : {}),
      ...(visit === "Home" || visit === "Clinic" || visit === "Online"
        ? { mode: visit }
        : {}),
    },
  };
}
