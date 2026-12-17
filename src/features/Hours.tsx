import { useState } from "react";
import { CopyPlus, Plus, Trash2 } from "lucide-react";
import { useApp } from "../app/context";
import { Button, Field, ErrorText } from "../components/ui";
import { api, useTask } from "../lib/api";
import { day, visitState, windowsValid } from "../lib/core";
import type { Schedule, Shift } from "../lib/model";
const minute = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
const format = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
const weekday = (s: string) => new Date(s).getUTCDay() || 7;
export function preview(shifts: Shift[], duration: number) {
  const times: string[] = [];
  if (windowsValid(shifts) && duration > 0)
    for (const shift of shifts)
      for (
        let n = minute(shift.start);
        n + duration <= minute(shift.end);
        n += 15
      )
        times.push(format(n));
  return times;
}
export function Hours() {
  const { t, date, now, session, reload, notice, visits, go } = useApp(),
    p = session!.profile!,
    task = useTask();
  const [s, set] = useState<Schedule>(p.schedule),
    [active, choose] = useState(weekday(day(0, now))),
    [exception, select] = useState(""),
    [copy, to] = useState<number[]>([]),
    [show, see] = useState(day(0, now)),
    [index, pick] = useState(0);
  const names = Array.from({ length: 7 }, (_, i) =>
    date(Date.UTC(2024, 0, i + 1), { weekday: "short" }),
  );
  const shifts = (d: string) => s.exceptions[d] ?? s.weekly[weekday(d)] ?? [];
  const hours = exception ? shifts(exception) : s.weekly[active] || [];
  const change = (w: Shift[]) =>
    set(
      exception
        ? { ...s, exceptions: { ...s.exceptions, [exception]: w } }
        : { ...s, weekly: { ...s.weekly, [active]: w } },
    );
  const valid = [
    ...Object.values(s.weekly),
    ...Object.values(s.exceptions),
  ].every((w) => windowsValid(w) && w.length <= 4);
  const booked = visits.filter(
    (v) =>
      v.start > now && ["REQUESTED", "CONFIRMED"].includes(visitState(v, now)),
  );
  const affected = booked.filter(
    (v) =>
      !preview(shifts(v.date), v.service.duration).some(
        (x) => Date.parse(v.date + "T" + x + ":00+05:30") === v.start,
      ),
  );
  const service = p.services[index];
  const openings = service
    ? preview(shifts(show), service.duration).filter((time) => {
        const start = Date.parse(show + "T" + time + ":00+05:30");
        return (
          start > now &&
          !booked.some(
            (v) => v.start < start + service.duration * 60000 && v.end > start,
          )
        );
      })
    : [];
  return (
    <div className="stack">
      <h1>{t("Calendar", "நாட்காட்டி")}</h1>
      <div className="columns">
        <section className="stack card">
          <h2>{t("Weekly hours", "வார நேரங்கள்")} · IST</h2>
          <div className="week">
            {names.map((n, i) => (
              <button
                key={i}
                aria-pressed={!exception && i + 1 === active}
                onClick={() => {
                  choose(i + 1);
                  select("");
                  to([]);
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <Field
            label={t(
              "Override one date or add leave",
              "ஒரு நாளை மாற்று அல்லது விடுப்பு சேர்",
            )}
          >
            <input
              type="date"
              value={exception}
              onChange={(e) => select(e.target.value)}
            />
          </Field>
          <h3>{exception || names[active - 1]}</h3>
          <p>
            {t(
              "Add up to four shifts. Leave gaps for breaks and travel. Empty days are closed.",
              "நான்கு நேரப் பகுதிகள் வரை சேர்க்கலாம். பயணம், ஓய்வுக்கான இடைவெளி விடவும். நேரம் இல்லாத நாளில் சேவை இல்லை.",
            )}
          </p>
          {hours.map((w, i) => (
            <div className="row shift" key={i}>
              {(["start", "end"] as const).map((k) => (
                <Field
                  key={k}
                  label={
                    k === "start" ? t("Start", "தொடக்கம்") : t("End", "முடிவு")
                  }
                >
                  <input
                    type="time"
                    step={900}
                    value={w[k]}
                    onChange={(e) =>
                      change(
                        hours.map((v, j) =>
                          j === i ? { ...v, [k]: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </Field>
              ))}
              <Button
                tone="outline"
                aria-label={t("Remove shift", "நேரத்தை நீக்கு")}
                onClick={() => change(hours.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <div className="row">
            <Button
              tone="soft"
              disabled={hours.length >= 4}
              onClick={() =>
                change([
                  ...hours,
                  hours.length
                    ? { start: "14:00", end: "18:00" }
                    : { start: "09:00", end: "12:00" },
                ])
              }
            >
              <Plus />
              {t("Add shift", "நேரம் சேர்")}
            </Button>
            <Button tone="quiet" onClick={() => change([])}>
              {t("Close all day", "முழுநாள் விடுப்பு")}
            </Button>
          </div>
          {!valid && (
            <p className="error" role="alert">
              {t(
                "Use ordered shifts without overlap, in 15-minute steps.",
                "15 நிமிட இடைவெளிகளில் வரிசையாக, ஒன்றுடன் ஒன்று பொருந்தாமல் அமைக்கவும்.",
              )}
            </p>
          )}
          {!exception && (
            <details>
              <summary>
                {t("Copy to other days", "மற்ற நாட்களுக்கு நகலெடு")}
              </summary>
              <div className="row py-3">
                {names.map(
                  (n, i) =>
                    i + 1 !== active && (
                      <label key={i} className="check">
                        <input
                          type="checkbox"
                          checked={copy.includes(i + 1)}
                          onChange={(e) =>
                            to(
                              e.target.checked
                                ? [...copy, i + 1]
                                : copy.filter((x) => x !== i + 1),
                            )
                          }
                        />
                        {n}
                      </label>
                    ),
                )}
              </div>
              <Button
                tone="outline"
                disabled={!copy.length || !valid}
                onClick={() => {
                  set({
                    ...s,
                    weekly: {
                      ...s.weekly,
                      ...Object.fromEntries(copy.map((n) => [n, hours])),
                    },
                  });
                  to([]);
                }}
              >
                <CopyPlus />
                {t("Copy shifts", "நகலெடு")}
              </Button>
            </details>
          )}
          {Object.keys(s.exceptions)
            .sort()
            .map((d) => (
              <div className="row" key={d}>
                <Button tone="quiet" onClick={() => select(d)}>
                  {d} ·{" "}
                  {s.exceptions[d].length
                    ? t("Custom hours", "மாற்றிய நேரம்")
                    : t("Closed", "விடுப்பு")}
                </Button>
                <Button
                  tone="outline"
                  onClick={() => {
                    const exceptions = { ...s.exceptions };
                    delete exceptions[d];
                    set({ ...s, exceptions });
                    select("");
                  }}
                >
                  {t("Restore weekly hours", "வார நேரத்தை மீட்டமை")}
                </Button>
              </div>
            ))}
          {!!affected.length && (
            <div className="hint">
              {t(
                "These visits fall outside the new hours. They won’t be cancelled automatically.",
                "இந்தச் சந்திப்புகள் புதிய நேரத்திற்கு வெளியே உள்ளன. தானாக ரத்தாகாது.",
              )}
              {affected.map((v) => (
                <p key={v.id}>{date(v.start)}</p>
              ))}
            </div>
          )}
          <ErrorText error={task.error} />
          <Button
            disabled={task.busy || !valid}
            onClick={() =>
              task.run(async () => {
                await api("schedule", { revision: p.revision, schedule: s });
                await reload();
                notice(t("Hours saved", "நேரம் சேமிக்கப்பட்டது"));
                go("today");
              })
            }
          >
            {t("Save hours", "நேரத்தைச் சேமி")}
          </Button>
        </section>
        <aside className="card stack">
          <h2>{t("Patient preview", "நோயாளி முன்னோட்டம்")}</h2>
          <small>
            {t(
              "Estimated openings. The service checks availability when patients book.",
              "தோராயமான நேரங்கள். பதிவு செய்யும்போது மீண்டும் சரிபார்க்கப்படும்.",
            )}
          </small>
          <Field label={t("Service", "சேவை")}>
            <select value={index} onChange={(e) => pick(+e.target.value)}>
              {p.services.map((v, i) => (
                <option key={v.id} value={i}>
                  {v.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Date", "தேதி")}>
            <input
              type="date"
              min={day()}
              max={day(30)}
              value={show}
              onChange={(e) => see(e.target.value)}
            />
          </Field>
          <div className="row">
            {openings.length
              ? openings.map((x) => (
                  <span className="tag" key={x}>
                    {x}
                  </span>
                ))
              : t("No openings", "நேரம் இல்லை")}
          </div>
          <h3>{t("Agenda", "அட்டவணை")}</h3>
          {booked
            .filter((x) => x.date === show)
            .sort((a, b) => a.start - b.start)
            .map((v) => (
              <p key={v.id}>
                {date(v.start)} · {v.patientName}
              </p>
            ))}
        </aside>
      </div>
    </div>
  );
}
