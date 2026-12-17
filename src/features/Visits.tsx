import { useState } from "react";
import {
  CalendarDays,
  Clock3,
  ArrowUpRight,
  MessageCircle,
  ShieldCheck,
  Timer,
  CalendarCheck,
  Navigation,
} from "lucide-react";
import { useApp } from "../app/context";
import { api, useRead, useTask } from "../lib/api";
import { choices, day, km, money, salemArea } from "../lib/core";
import { groups } from "../lib/rules";
import type { Visit, Status, Translate, Practice } from "../lib/model";
import {
  Button,
  Modal,
  Field,
  Empty,
  Loading,
  ErrorText,
  Directions,
  mapUrl,
  Avatar,
} from "../components/ui";
type Tab = keyof ReturnType<typeof groups>;
export function labels(t: Translate) {
  return {
    pending: t("Pending requests", "பதில் தேவை"),
    today: t("Confirmed today", "இன்று உறுதி"),
    completed: t("Completed visits", "முடிந்தவை"),
    upcoming: t("Upcoming", "வரவிருப்பவை"),
    history: t("History", "வரலாறு"),
    outcomes: t("Awaiting outcome", "முடிவைப் பதிவு செய்க"),
  };
}
export function Visibility({ p }: { p: Practice }) {
  const { t, go } = useApp();
  const outside = !salemArea(p),
    hasHours = [
      ...Object.values(p.schedule?.weekly || {}),
      ...Object.values(p.schedule?.exceptions || {}),
    ].some((shifts) => shifts.length);
  const rows = [
    [
      t("Credentials", "சான்றுகள்"),
      p.verified
        ? t("Verified", "சரிபார்க்கப்பட்டது")
        : p.feedback
          ? t("Changes needed", "மாற்றம் தேவை")
          : p.hasProof
            ? t("Under review", "ஆய்வில் உள்ளது")
            : t("Incomplete", "முழுமையில்லை"),
      "profile",
    ],
    [
      t("Directory", "பட்டியல்"),
      !p.active
        ? t("Inactive", "செயலற்றது")
        : outside
          ? t("Outside Salem", "சேலத்திற்கு வெளியே")
          : p.salemListed
            ? t("Listed in Salem", "சேலம் பட்டியலில் உள்ளது")
            : t("Listing unavailable", "பட்டியல் கிடைக்கவில்லை"),
      "profile",
    ],
    [
      t("Availability", "நேரம்"),
      !p.services.length
        ? t("Add services", "சேவை சேர்")
        : !hasHours
          ? t("Hours needed", "நேரம் தேவை")
          : p.next
            ? t("Bookable", "முன்பதிவு உண்டு")
            : p.salemListed
              ? t("No openings in 30 days", "30 நாட்களுக்கு நேரம் இல்லை")
              : t("Check hours", "நேரத்தைப் பார்க்கவும்"),
      p.services.length ? "hours" : "profile",
    ],
  ];
  return (
    <section className="card stack">
      <h2>{t("Practice status", "மையத்தின் நிலை")}</h2>
      {rows.map(([label, value, route]) => (
        <button key={label} className="statusRow" onClick={() => go(route)}>
          <span>{label}</span>
          <strong>{value}</strong>
          <ArrowUpRight />
        </button>
      ))}
      {p.feedback && <p className="hint">{p.feedback}</p>}
      {outside && (
        <div className="hint">
          {p.verified &&
            t("Your practice is verified. ", "உங்கள் சான்றுகள் சரிபார்க்கப்பட்டன. ")}
          {t(
            "This clinic is outside the 30 km Salem pilot and won’t appear in Salem search.",
            "சேலத்தின் 30 கி.மீ. எல்லைக்கு வெளியே உள்ளதால் இந்த மையம் சேலம் தேடலில் தோன்றாது.",
          )}
          <Button tone="quiet" onClick={() => go("profile/clinic")}>
            {t("Review clinic pin", "மையத்தின் இடத்தைச் சரிபார்")}
          </Button>
        </div>
      )}
    </section>
  );
}
function VisitCard({ v }: { v: Visit }) {
  const { session, t, date, mode, go, refresh, now, notice, book } = useApp();
  const doctor = session?.me.role === "therapist",
    name = doctor ? v.patientName : v.therapistName;
  const [action, set] = useState<
      Status | "review" | "report" | "where" | "navigate"
    >(),
    task = useTask();
  const avail = choices(v, session!.me.role, now);
  const canNavigate =
    doctor &&
    v.status === "CONFIRMED" &&
    v.service.mode === "Home" &&
    v.end > now &&
    v.lat != null &&
    v.lng != null &&
    !!mapUrl({ lat: v.lat, lng: v.lng }, true);
  const current = useRead(
    "appointments",
    {},
    action === "navigate" && !!canNavigate,
    15000,
  );
  const confirmed = current.data?.appointments.find(
    (a) =>
      a.id === v.id &&
      a.status === "CONFIRMED" &&
      a.service.mode === "Home" &&
      a.end > Math.max(now, current.data?.now || 0),
  );
  const destination =
    confirmed?.lat != null && confirmed.lng != null
      ? mapUrl({ lat: confirmed.lat, lng: confirmed.lng }, true)
      : null;
  const details = useRead(
    "slots",
    { therapistId: v.therapistId, serviceId: v.service.id },
    action === "where",
  );
  const status: Record<Status, string> = {
    REQUESTED: t("Pending", "காத்திருப்பு"),
    CONFIRMED: t("Confirmed", "உறுதியானது"),
    EXPIRED: t("Expired", "காலாவதியானது"),
    CANCELLED_BY_PATIENT: t("Cancelled by patient", "நோயாளி ரத்து செய்தார்"),
    CANCELLED_BY_THERAPIST: t(
      "Cancelled by practitioner",
      "நிபுணர் ரத்து செய்தார்",
    ),
    DECLINED: t("Declined", "மறுக்கப்பட்டது"),
    NO_SHOW: t("No-show", "வரவில்லை"),
    COMPLETED: t("Completed", "முடிந்தது"),
  };
  const verbs: Partial<Record<Status, string>> = {
    CONFIRMED: t("Confirm", "உறுதி செய்"),
    DECLINED: t("Decline", "மறுக்கவும்"),
    NO_SHOW: t("Mark no-show", "வரவில்லை"),
    COMPLETED: t("Complete", "முடி"),
  };
  const text = (k: Status | "report" | "review" | "where") =>
    k === "review"
      ? t("Leave a review", "மதிப்பிடுக")
      : k === "report"
        ? t("Report a concern", "புகாரளி")
        : k === "where"
          ? t("Clinic directions", "மையத்திற்கு வழி")
          : verbs[k] || t("Cancel visit", "சந்திப்பை ரத்து செய்");
  const summary = (
    <>
      <strong>{date(v.start)}</strong>
      <p>
        {v.service.name} · {mode(v.service.mode)} · {v.service.duration}{" "}
        {t("min", "நிமி")} · {money(v.service.price)}
      </p>
      {v.accessNeeds && <p>{v.accessNeeds}</p>}
      {v.contactPhone && <p>{v.contactPhone}</p>}
      {doctor &&
        v.status === "REQUESTED" &&
        v.service.mode === "Home" &&
        v.travelKm != null && (
          <p>
            {t("Approximate travel distance", "தோராயமான பயண தூரம்")} ·{" "}
            {v.travelKm} km
          </p>
        )}
      {v.address && (!doctor || canNavigate) && (
        <p>
          {v.address}{" "}
          {doctor && session.profile && v.lat != null && v.lng != null
            ? " · " +
              km(session.profile, { lat: v.lat, lng: v.lng }).toFixed(1) +
              " km"
            : ""}
        </p>
      )}
    </>
  );
  function show(a: typeof action) {
    task.setError(undefined);
    set(a);
  }
  return (
    <article className="card stack visit">
      <div className="row">
        <Avatar name={name} />
        <h3>{name}</h3>
        <span className={"badge " + v.status}>{status[v.status]}</span>
      </div>
      {summary}
      {v.status === "REQUESTED" && (
        <div className="row deadline">
          <Clock3 />
          {t("Reply by", "பதில் காலக்கெடு")} {date(v.expires)}
        </div>
      )}
      {v.protectedChange && v.status === "REQUESTED" && (
        <p className="hint">
          {t(
            "Time change. Confirming replaces the original visit.",
            "மாற்றத்தை ஏற்றால் பழைய சந்திப்பு மாற்றப்படும்.",
          )}
        </p>
      )}
      {v.service.mode === "Online" && v.status === "CONFIRMED" && (
        <p>
          {t(
            "Use Messages to arrange your external call link.",
            "காணொலி அழைப்பு இணைப்பைச் செய்தியில் பகிரவும்.",
          )}
        </p>
      )}
      <div className="row">
        {avail.map((k) => (
          <Button
            key={k}
            tone={
              k === "CONFIRMED" || k === "COMPLETED" ? "primary" : "outline"
            }
            onClick={() => show(k)}
          >
            {text(k)}
          </Button>
        ))}
        {!doctor && v.status === "CONFIRMED" && v.start > now && (
          <Button
            tone="soft"
            onClick={() =>
              book({
                id: v.therapistId,
                replaces: v.id,
                serviceId: v.service.id,
                originalStart: v.start,
              })
            }
          >
            {t("Change time", "நேரத்தை மாற்று")}
          </Button>
        )}
        {!doctor && v.status === "COMPLETED" && !v.reviewed && (
          <Button tone="soft" onClick={() => show("review")}>
            {text("review")}
          </Button>
        )}
        {canNavigate && (
          <Button tone="soft" onClick={() => show("navigate")}>
            <Navigation />
            {t("Navigate to patient", "நோயாளியின் வீட்டிற்கு வழி")}
          </Button>
        )}
        {v.chatId && (
          <Button tone="quiet" onClick={() => go("messages/" + v.chatId)}>
            <MessageCircle />
            {t("Message", "செய்தி")}
          </Button>
        )}
        {!doctor && v.service.mode === "Clinic" && v.status === "CONFIRMED" && (
          <Button tone="quiet" onClick={() => show("where")}>
            {text("where")}
          </Button>
        )}
        <Button tone="quiet" onClick={() => show("report")}>
          {text("report")}
        </Button>
      </div>
      {action && (
        <Modal
          title={
            action === "navigate"
              ? t("Navigate to patient", "நோயாளியின் வீட்டிற்கு வழி")
              : text(action)
          }
          close={() => show(undefined)}
          locked={task.busy}
        >
          <h3>{name}</h3>
          {summary}
          {action === "navigate" ? (
            current.error ? (
              <ErrorText error={current.error} retry={current.refresh} />
            ) : !current.data && current.loading ? (
              <Loading />
            ) : destination ? (
              <>
                <p>
                  {t(
                    "Opening Google Maps shares the visit pin with Google. The link excludes names, phone numbers and the written address.",
                    "Google Maps உடன் இருப்பிடக் குறி மட்டும் பகிரப்படும். பெயர், எண், முகவரி இணைப்பில் சேர்க்கப்படாது.",
                  )}
                </p>
                <a
                  href={destination}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn primary"
                >
                  <Navigation />
                  {t("Get directions", "வழியைப் பார்க்கவும்")}
                </a>
              </>
            ) : (
              <p role="status">
                {t(
                  "Directions are unavailable. Check that this visit is still confirmed.",
                  "வழி கிடைக்கவில்லை. சந்திப்பு உறுதியாக உள்ளதா என்று பார்க்கவும்.",
                )}
              </p>
            )
          ) : action === "where" ? (
            <>
              {details.loading && <Loading />}
              <ErrorText error={details.error} retry={details.refresh} />
              {details.data?.profile.services.some(
                (s) => s.mode === "Clinic",
              ) ? (
                <>
                  <p>{details.data.profile.clinicAddress}</p>
                  <Directions point={details.data.profile} />
                </>
              ) : (
                details.data && (
                  <p>
                    {t(
                      "Message the practice for directions.",
                      "வழிக்கு மையத்திற்கு செய்தி அனுப்பவும்.",
                    )}
                  </p>
                )
              )}
            </>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget),
                  note = form.get("text");
                void task.run(async () => {
                  if (action === "review")
                    await api("review", {
                      id: v.id,
                      rating: Number(form.get("rating")),
                      comment: note,
                    });
                  else if (action === "report")
                    await api("report", { id: v.id, text: note });
                  else await api("decision", { id: v.id, status: action });
                  show(undefined);
                  refresh();
                  notice(t("Update saved", "மாற்றம் சேமிக்கப்பட்டது"));
                });
              }}
            >
              {action === "review" && (
                <Field label={t("Rating out of five", "ஐந்தில் மதிப்பெண்")}>
                  <select required name="rating" defaultValue="">
                    <option value="" disabled>
                      —
                    </option>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </Field>
              )}
              {(action === "review" || action === "report") && (
                <Field
                  label={
                    action === "review"
                      ? t(
                          "Public review. Omit personal details.",
                          "பொது மதிப்புரை. தனிப்பட்ட விவரங்களை தவிர்க்கவும்.",
                        )
                      : t(
                          "Private report for staff",
                          "குழுவிற்கான தனிப்பட்ட புகார்",
                        )
                  }
                >
                  <textarea
                    name="text"
                    maxLength={500}
                    required={action === "report"}
                  />
                </Field>
              )}
              {action === "CONFIRMED" && v.protectedChange && (
                <p className="hint">
                  {t(
                    "Accepting will replace the original visit.",
                    "ஏற்றால் பழைய சந்திப்பு மாற்றப்படும்.",
                  )}
                </p>
              )}
              <ErrorText error={task.error} />
              <Button
                type="submit"
                tone={
                  action.startsWith("CANCELLED") || action === "DECLINED"
                    ? "danger"
                    : "primary"
                }
                disabled={task.busy}
              >
                {text(action)}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </article>
  );
}
export function Visits({ tab }: { tab: string }) {
  const { visits, t, session, now, go, visitError, loading, refresh } =
    useApp();
  const groupsBy = groups(visits, now),
    names = labels(t);
  const doctor = session?.me.role === "therapist";
  const tabs: Tab[] = doctor
    ? ["upcoming", "pending", "today", "outcomes", "completed", "history"]
    : ["upcoming", "pending", "outcomes", "history"];
  const active = tabs.find((x) => x === tab) || "upcoming";
  return (
    <div className="stack">
      <h1>
        {doctor ? t("Visits", "சந்திப்புகள்") : t("My visits", "என் சந்திப்புகள்")}
      </h1>
      <div className="row">
        {tabs.map((k) => (
          <Button
            key={k}
            tone={active === k ? "primary" : "outline"}
            aria-pressed={active === k}
            onClick={() => go("visits/" + k)}
          >
            {names[k]} · {groupsBy[k].length}
          </Button>
        ))}
      </div>
      <ErrorText error={visitError} retry={refresh} />
      {loading && !visits.length ? (
        <Loading />
      ) : (
        <>
          <h2>{names[active]}</h2>
          {groupsBy[active].length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {groupsBy[active].map((v) => (
                <VisitCard key={v.id} v={v} />
              ))}
            </div>
          ) : (
            !visitError && (
              <Empty
                title={t(
                  "No visits in this list",
                  "இந்தப் பட்டியலில் சந்திப்புகள் இல்லை",
                )}
              >
                <Button
                  tone="soft"
                  onClick={() => go(doctor ? "today" : "explore")}
                >
                  {doctor
                    ? t("Today", "இன்று")
                    : t("Find care", "சிகிச்சையைத் தேடு")}
                </Button>
              </Empty>
            )
          )}
        </>
      )}
    </div>
  );
}
export function Today() {
  const { visits, t, session, now, go, date, visitError, loading, refresh } =
    useApp();
  const g = groups(visits, now),
    names = labels(t),
    p = session!.profile!,
    next = g.upcoming[0];
  const chart = Array.from({ length: 7 }, (_, i) => ({
    date: now + i * 86400000,
    count: visits.filter(
      (v) => v.status === "CONFIRMED" && day(0, v.start) === day(i, now),
    ).length,
  }));
  const maximum = Math.max(...chart.map((x) => x.count), 1);
  return (
    <div className="stack gap-6">
      <div className="row justify-between">
        <div>
          <div className="eyebrow">
            {date(now, { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <h1>
            {t("Today", "இன்று")} · {p.clinicName}
          </h1>
        </div>
        <Button tone="outline" onClick={() => go("hours")}>
          <CalendarDays />
          {t("Edit hours", "நேரத்தை மாற்று")}
        </Button>
      </div>
      <ErrorText error={visitError} retry={refresh} />
      {loading && !visits.length ? (
        <Loading />
      ) : (
        <>
          <div className="metrics">
            {(["pending", "today", "completed"] as const).map((key, i) => {
              const Icon = [Timer, CalendarCheck, ShieldCheck][i];
              return (
                <button
                  key={key}
                  aria-label={names[key] + " " + g[key].length}
                  onClick={() => go("visits/" + key)}
                >
                  <Icon />
                  <span>{names[key]}</span>
                  <b>{g[key].length}</b>
                  <ArrowUpRight />
                </button>
              );
            })}
          </div>
          <div className="columns">
            <section className="stack">
              <h2>{t("Needs a reply", "பதில் தேவை")}</h2>
              {g.pending.length ? (
                g.pending.map((v) => <VisitCard key={v.id} v={v} />)
              ) : (
                <Empty
                  title={t(
                    "All caught up",
                    "எல்லாக் கோரிக்கைகளுக்கும் பதில் அளித்தீர்கள்",
                  )}
                />
              )}
              {g.outcomes.length > 0 && (
                <Button tone="soft" onClick={() => go("visits/outcomes")}>
                  {names.outcomes} · {g.outcomes.length}
                </Button>
              )}
              <Visibility p={p} />
            </section>
            <section className="stack">
              <h2>{t("Your schedule", "இன்றைய அட்டவணை")}</h2>
              {next && (
                <div className="nextVisit stack">
                  <strong>
                    {next.start > now
                      ? t(
                          "Next visit in " +
                            Math.ceil((next.start - now) / 60000) +
                            " min",
                          Math.ceil((next.start - now) / 60000) +
                            " நிமிடங்களில் அடுத்த சந்திப்பு",
                        )
                      : t("In progress", "நடைபெறுகிறது")}
                  </strong>
                  {next.patientName} · {date(next.start)}
                </div>
              )}
              {g.today.length ? (
                g.today.map((v) => <VisitCard key={v.id} v={v} />)
              ) : (
                <p>
                  {t(
                    "No confirmed visits today.",
                    "இன்று உறுதியான சந்திப்புகள் இல்லை.",
                  )}
                </p>
              )}
              <div className="card stack">
                <h3>
                  {t("Confirmed · Next 7 days", "உறுதியானவை · அடுத்த 7 நாட்கள்")}
                </h3>
                <ul className="chart">
                  {chart.map((x) => (
                    <li key={x.date}>
                      {x.count}
                      <span style={{ height: 4 + (50 * x.count) / maximum }} />
                      {date(x.date, { weekday: "short" })}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
