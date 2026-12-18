import test from "node:test";
import assert from "node:assert/strict";
import { isolatedCare } from "./care.mjs";
import { day, cities } from "../../src/lib/core.js";
test("Only the assigned practitioner gets home coordinates during a confirmed visit", async () => {
  const { call, patient, therapist, second } = await isolatedCare();
  const slots = await call(
    "slots",
    { therapistId: therapist.id, serviceId: "service1", date: day(1) },
    patient.token,
  );
  const start = slots.slots[0].start;
  const booking = await call(
    "request",
    {
      therapistId: therapist.id,
      serviceId: "service1",
      quotedDuration: 30,
      quotedPrice: 45000,
      responseMinutes: 120,
      mode: "Home",
      requestId: crypto.randomUUID(),
      start,
      address: "Synthetic home",
      ...cities.Salem,
    },
    patient.token,
  );
  const list = async (who) =>
    (await call("appointments", {}, who.token)).appointments;
  const first = async () => (await list(therapist))[0];
  const pending = await first();
  assert.equal(pending.lat, undefined);
  assert.equal(pending.lng, undefined);
  assert.equal(pending.address, undefined);
  assert.ok(pending.travelKm > 0);
  assert.equal((await list(patient))[0].address, "Synthetic home");
  await call(
    "decision",
    { id: booking.id, status: "CONFIRMED" },
    therapist.token,
  );
  assert.equal((await first()).lat, cities.Salem.lat);
  assert.equal((await list(second)).length, 0);
  const clock = Date.now;
  try {
    Date.now = () => start + 31 * 60000;
    assert.equal((await first()).lat, undefined);
  } finally {
    Date.now = clock;
  }
  await call(
    "decision",
    { id: booking.id, status: "CANCELLED_BY_PATIENT" },
    patient.token,
  );
  assert.equal((await first()).address, undefined);
  assert.equal((await first()).lng, undefined);
});
async function setup() {
  const { call, patient, therapist, sql } = await isolatedCare();
  const forPatient = (action, data) => call(action, data, patient.token);
  const date = day(1);
  const slots = async () =>
    (
      await forPatient("slots", {
        date,
        therapistId: therapist.id,
        serviceId: "service0",
      })
    ).slots;
  const times = await slots();
  const payload = (idx, original) => ({
    therapistId: therapist.id,
    mode: "Clinic",
    serviceId: "service0",
    quotedPrice: 30000,
    quotedDuration: 30,
    requestId: crypto.randomUUID(),
    start: times[idx].start,
    responseMinutes: 120,
    replaces: original,
    protectOriginal: true,
  });
  const request = (data) => forPatient("request", data);
  const decide = (id, status = "CONFIRMED") =>
    call(
      "decision",
      { id, status },
      status === "CANCELLED_BY_PATIENT" ? patient.token : therapist.token,
    );
  const status = async (id) =>
    (await forPatient("appointments")).appointments.find((x) => x.id === id)
      ?.status;
  const original = (await request(payload(0))).id;
  await decide(original);
  return {
    request,
    payload,
    decide,
    status,
    slots,
    times,
    original,
    sql,
    forPatient,
  };
}
for (const status of ["DECLINED", "CANCELLED_BY_PATIENT", "EXPIRED"])
  test("Original and locks survive " + status, async () => {
    const s = await setup(),
      change = await s.request(s.payload(4, s.original));
    const now = Date.now;
    try {
      if (status === "EXPIRED") Date.now = () => change.expires + 1;
      else await s.decide(change.id, status);
      assert.equal(await s.status(change.id), status);
      assert.equal(await s.status(s.original), "CONFIRMED");
      const free = await s.slots();
      assert(!free.some((x) => x.start === s.times[0].start));
      assert(free.some((x) => x.start === s.times[4].start));
    } finally {
      Date.now = now;
    }
  });
test("Concurrent changes, retry and acceptance move both locks once", async () => {
  const s = await setup(),
    a = s.payload(4, s.original),
    b = s.payload(8, s.original);
  const results = await Promise.allSettled([s.request(a), s.request(b)]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  const choice = results[0].status === "fulfilled" ? a : b;
  const change = await s.request(choice);
  assert.equal(await s.status(s.original), "CONFIRMED");
  await Promise.all([s.decide(change.id), s.decide(change.id)]);
  assert.equal(await s.status(change.id), "CONFIRMED");
  assert.equal(await s.status(s.original), "CANCELLED_BY_PATIENT");
  const free = await s.slots();
  assert(free.some((x) => x.start === s.times[0].start));
  assert(!free.some((x) => x.start === choice.start));
});
test("Concurrent requests cannot occupy overlapping 30-minute intervals", async () => {
  const s = await setup();
  const rows = await Promise.allSettled([
    s.request(s.payload(4)),
    s.request(s.payload(5)),
  ]);
  assert.equal(rows.filter((x) => x.status === "fulfilled").length, 1);
  assert(
    !s.times.some((x) =>
      ["11:45", "12:00", "18:45", "19:00"].includes(x.label),
    ),
  );
  assert((await s.forPatient("nearby", cities.Salem)).profiles.length === 2);
});
test("Discovery follows the patient pin outside Salem and checks home coverage separately", async () => {
  const { call, patient, distant } = await isolatedCare();
  const nearby = async (offset, mode = "Clinic") => {
    const point = {
      lat: cities.Salem.lat + 0.468 + (offset * 180) / (6371 * Math.PI),
      lng: cities.Salem.lng,
    };
    return (
      await call("nearby", { ...point, mode }, patient.token)
    ).profiles.map((p) => p.id);
  };
  assert.deepEqual(await nearby(29.99), [distant.id]);
  assert.deepEqual(await nearby(30.01), []);
  assert.deepEqual(await nearby(9, "Home"), [distant.id]);
  assert.deepEqual(await nearby(11, "Home"), []);
});
test("Private fields are absent from discovery, shared per visit only with permission", async () => {
  const { forPatient, payload, request } = await setup();
  const result = await forPatient("nearby", cities.Salem);
  for (const p of result.profiles)
    for (const name of [
      "authority",
      "institution",
      "jurisdiction",
      "registration",
      "decisions",
      "proof",
    ])
      assert(!Object.hasOwn(p, name));
  await forPatient("patient", {
    fullName: "Example",
    phone: "0000000000",
    contact: "Phone",
    accessNeeds: "Step-free",
    address: "Synthetic",
  });
  const a = await request({ ...payload(4), lat: 1, lng: 1, address: "ignore" });
  const b = await request({
    ...payload(8),
    includeAccess: true,
    sharePhone: true,
  });
  const { appointments } = await forPatient("appointments");
  const privateVisit = appointments.find((x) => x.id === a.id),
    optIn = appointments.find((x) => x.id === b.id);
  for (const name of ["lat", "lng", "address", "accessNeeds", "contactPhone"])
    assert(!Object.hasOwn(privateVisit, name));
  assert.equal(optIn.accessNeeds, "Step-free");
  assert.equal(optIn.contactPhone, "0000000000");
});
test("Cancelling an original blocks acceptance of the linked request", async () => {
  const s = await setup(),
    change = await s.request(s.payload(4, s.original));
  await s.decide(s.original, "CANCELLED_BY_PATIENT");
  await assert.rejects(s.decide(change.id));
  assert.equal(await s.status(change.id), "CANCELLED_BY_PATIENT");
});
