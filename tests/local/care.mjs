// Local, in-memory integration service. No credentials, production database or mail.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import care from "../../../PhysioConnectWorker/dist/server/index.js";
import { day, cities } from "../../src/lib/core.js";
export async function isolatedCare() {
  const sql = new DatabaseSync(":memory:");
  const dir = new URL("../../../PhysioConnectWorker/drizzle/", import.meta.url);
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort())
    sql.exec(readFileSync(new URL(f, dir), "utf8"));
  class Statement {
    args = [];
    constructor(query) {
      this.query = query;
    }
    bind(...args) {
      this.args = args;
      return this;
    }
    async first() {
      return sql.prepare(this.query).get(...this.args);
    }
    async all() {
      return { results: sql.prepare(this.query).all(...this.args) };
    }
    async run() {
      return sql.prepare(this.query).run(...this.args);
    }
  }
  const env = {
    DB: {
      prepare: (q) => new Statement(q),
      async batch(list) {
        sql.exec("BEGIN IMMEDIATE");
        try {
          for (const item of list) sql.prepare(item.query).run(...item.args);
          sql.exec("COMMIT");
        } catch (e) {
          sql.exec("ROLLBACK");
          throw e;
        }
      },
    },
  };
  const fetch = (req) => care.fetch(req, env, { waitUntil() {} });
  const call = async (action, fields = {}, token = "") => {
    const r = await fetch(
      new Request("https://test.invalid/v1", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Physio-Session": token,
        },
        body: JSON.stringify({ ...fields, action }),
      }),
    );
    const data = await r.json();
    if (!r.ok) throw Error(data.error);
    return data;
  };
  async function account(key, fullName, role = "therapist") {
    const { token } = await call("register", {
      email: key + "@example.invalid",
      password: "ExampleOnly123",
      fullName,
    });
    await call("role", { role }, token);
    if (role === "patient") await call("patient", { fullName }, token);
    const { me } = await call("me", {}, token);
    return { token, id: me.id, fullName };
  }
  const patient = await account("patient", "Kavya M.", "patient");
  const therapist = await account("practice", "Anitha R.");
  const second = await account("second", "Dinesh V.");
  const distant = await account("outside", "Malar S.");
  const weekly = Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [
      i + 1,
      [
        { start: "09:00", end: "12:00" },
        { start: "14:00", end: "19:00" },
      ],
    ]),
  );
  for (const [i, p] of [therapist, second, distant].entries()) {
    const profile = {
      fullName: p.fullName,
      qualifications: "BPT",
      specializations: "Knee, Shoulder, Sports, Mobility",
      languages: ["Tamil", "English"],
      experience: 7,
      registration: "EXAMPLE",
      institution: "Sample college",
      authority: "Training council",
      jurisdiction: "Tamil Nadu",
      proof: btoa("%PDF-1.4 simulated"),
      bio: "Rehabilitation for everyday movement and sport.",
      clinicName: i ? "Greenfield Physio" : "Movement Studio",
      clinicAddress: i ? "Hasthampatti, Salem" : "Fairlands, Salem",
      radius: 10,
      lat: cities.Salem.lat + [0.012, 0.034, 0.468][i],
      lng: cities.Salem.lng,
      services: ["Clinic", "Home", "Online"].map((mode, j) => ({
        id: "service" + j,
        mode,
        duration: 30,
        name: ["Initial assessment", "Knee rehabilitation", "Follow-up"][j],
        description: "",
        price: [30000, 45000 + i * 5000, 1000000][j],
      })),
    };
    await call("profile", profile, p.token);
    await call(
      "schedule",
      {
        revision: 1,
        schedule: {
          timeZone: "Asia/Kolkata",
          weekly,
          exceptions: { [day()]: [] },
        },
      },
      p.token,
    );
    sql
      .prepare(
        "UPDATE records SET body=json_set(body,'$.verified',json('true')) WHERE scope='therapists' AND id=?",
      )
      .run(p.id);
  }
  return { sql, fetch, call, patient, therapist, second, distant, env };
}
