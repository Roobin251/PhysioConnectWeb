import { afterEach, describe, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { AppContext, type Context } from "../src/app/context";
import { Explore } from "../src/features/Explore";
import { Today } from "../src/features/Visits";
import { reduceBooking } from "../src/features/Booking";
import { preview } from "../src/features/Hours";
import { choose, defaults, eligible, groups } from "../src/lib/rules";
import { cities, day } from "../src/lib/core";
import { mapUrl } from "../src/components/ui";
it("rejects malformed map points and excludes extra details from directions", () => {
  expect(mapUrl({ lat: NaN, lng: 1 }, true)).toBeNull();
  expect(mapUrl({ lat: 1, lng: 181 }, false)).toBeNull();
  const point = { lat: 0, lng: -70, phone: "Private", fullName: "Private" };
  expect(mapUrl(point, true)).toBe(
    "https://www.google.com/maps/dir/?api=1&destination=0%2C-70",
  );
});
import type { Match, Service, Visit, Practice } from "../src/lib/model";
const now = Date.parse("2026-10-08T09:00:00+05:30");
const services: Service[] = (["Clinic", "Home", "Online"] as const).map(
  (mode, i) => ({
    mode,
    id: mode,
    price: [20000, 50000, 1000000][i],
    duration: 30,
    name: "Knee therapy",
    description: "",
  }),
);
const match: Match = {
  id: "test",
  ...cities.Salem,
  verified: true,
  active: true,
  specializations: "Knee",
  score: 0,
  services,
  clinicName: "Example",
  clinicAddress: "Salem",
  languages: ["Tamil"],
  radius: 10,
  km: 0,
  fromPrice: 20000,
  bio: "Example",
  experience: 4,
  fullName: "Example",
  qualifications: "BPT",
  reviews: 0,
};
const visit: Visit = {
  id: "v",
  therapistId: "test",
  patientName: "Patient",
  therapistName: "Example",
  status: "REQUESTED",
  start: now + 1800000,
  end: now + 3600000,
  expires: now + 60000,
  date: day(0, now),
  service: services[0],
  chatId: "chat",
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("filter and service fidelity", () => {
  it.each([
    ["9999", 0],
    ["10000", 1],
  ] as const)("₹10,000 at %s", (fee, n) =>
    expect(
      eligible([match], { ...defaults(), mode: "Online", fee }),
    ).toHaveLength(n),
  );
  it.each(["Home", "Online"] as const)(
    "correct mode with Clinic first, %s",
    (mode) => expect(choose(services, { id: "test", mode })?.mode).toBe(mode),
  );
  it("explicit choice wins", () =>
    expect(
      choose(services, { id: "test", mode: "Home", serviceId: "Online" }),
    ).toBe(services[2]));
  it("asks if ambiguous", () =>
    expect(choose(services, { id: "test" })).toBeUndefined());
  it("matches Tamil knee query and language", () =>
    expect(
      eligible([match], { ...defaults(), query: "முழங்கால்", language: "Tamil" }),
    ).toHaveLength(1));
  it("measures 30 km from the selected pin and respects shorter home coverage", () => {
    const point = cities.Chennai;
    const search = { ...defaults(), point };
    const north = (km: number) => ({
      ...match,
      ...point,
      lat: point.lat + (km * 180) / (Math.PI * 6371),
      id: String(km),
    });
    const profiles = [match, north(30.01), north(29.99), north(9)];
    const nearby = eligible(profiles, search);
    expect(nearby.map((p) => p.id)).toEqual(["9", "29.99"]);
    expect(nearby[1].km).toBeCloseTo(29.99);
    expect(
      eligible(profiles, { ...search, mode: "Home" }).map((p) => p.id),
    ).toEqual(["9"]);
    expect(eligible(profiles, defaults()).map((p) => p.id)).toEqual(["test"]);
  });
  it("changing dates never preselects a time or erases home input", () => {
    const d = reduceBooking(
      {
        serviceId: "Home",
        date: day(),
        start: now,
        point: cities.Salem,
        address: "Test",
        confirmed: true,
        step: 1,
        warning: false,
      },
      { type: "date", date: day(1) },
    );
    expect(d).toMatchObject({
      start: 0,
      serviceId: "Home",
      address: "Test",
      confirmed: true,
    });
  });
});
describe("status and shifts", () => {
  it("moves pending to expired at exact deadline", () => {
    const g = groups([visit], visit.expires);
    expect(g.pending).toHaveLength(0);
    expect(g.history[0].status).toBe("EXPIRED");
  });
  it("separates an ended visit from upcoming", () =>
    expect(
      groups([{ ...visit, status: "CONFIRMED" }], visit.end).outcomes,
    ).toHaveLength(1));
  it("does not include Friday in Thursday totals", () =>
    expect(
      groups([{ ...visit, status: "CONFIRMED", start: now + 86400000 }], now)
        .today,
    ).toHaveLength(0));
  it("respects breaks and full visit length", () =>
    expect(
      preview(
        [
          { start: "09:00", end: "09:45" },
          { start: "10:00", end: "10:30" },
        ],
        30,
      ),
    ).toEqual(["09:00", "09:15", "10:00"]));
  it("rejects overlap", () =>
    expect(
      preview(
        [
          { start: "09:00", end: "10:00" },
          { start: "09:30", end: "12:00" },
        ],
        30,
      ),
    ).toEqual([]));
});
const go = vi.fn(),
  auth = vi.fn();
function Demo({ doctor = false }) {
  const [search, setSearch] = useState(defaults());
  const ctx = {
    search,
    setSearch,
    t: (s: string) => s,
    mode: (s: string) => (s === "Home" ? "Home visit" : s),
    now,
    date: () => day(),
    auth,
    go,
    visits: [visit],
    session: doctor
      ? {
          me: { role: "therapist" },
          profile: {
            ...match,
            registration: "TEST",
            hasProof: true,
            revision: 1,
            schedule: { weekly: {}, exceptions: {}, timeZone: "Asia/Kolkata" },
          } satisfies Practice,
        }
      : undefined,
  } as unknown as Context;
  return (
    <StrictMode>
      <AppContext.Provider value={ctx}>
        {doctor ? <Today /> : <Explore />}
      </AppContext.Provider>
    </StrictMode>
  );
}
it("preserves search draft during unauthenticated route and mode changes", async () => {
  render(<Demo />);
  const user = userEvent.setup();
  const input = screen.getByRole("textbox", {
    name: "Search",
  }) as HTMLInputElement;
  await user.type(input, "knee");
  await user.click(screen.getByRole("button", { name: "Home visit" }));
  await user.click(screen.getByRole("button", { name: "Find care" }));
  expect(auth).toHaveBeenCalledTimes(1);
  expect(input.value).toBe("knee");
  expect(
    screen
      .getAllByRole("button", { name: "Home visit" })[0]
      .getAttribute("aria-pressed"),
  ).toBe("true");
});
it("dashboard zero and nonzero totals navigate to the exact subset under Strict Mode", async () => {
  render(<Demo doctor />);
  const user = userEvent.setup();
  for (const [name, route] of [
    [/Pending requests 1/, "pending"],
    [/Confirmed today 0/, "today"],
    [/Completed visits 0/, "completed"],
  ] as const) {
    await user.click(screen.getByRole("button", { name }));
    expect(go).toHaveBeenLastCalledWith("visits/" + route);
  }
});
