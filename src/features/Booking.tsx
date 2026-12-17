import { useReducer, useRef, useState, useEffect } from "react";
import {
  Check,
  CalendarDays,
  Clock3,
  MessageCircle,
  ChevronLeft,
} from "lucide-react";
import { useApp } from "../app/context";
import {
  Button,
  Directions,
  ErrorText,
  Field,
  Loading,
  Modal,
  Next,
  Steps,
} from "../components/ui";
import Map, { Locator } from "../components/Map";
import { api, Failure, useRead, useTask } from "../lib/api";
import { choose, nextDate } from "../lib/rules";
import { day, km, money, requestData, salemArea } from "../lib/core";
import type { Booking, Point, Service, Visit, Slots } from "../lib/model";
type Draft = {
  step: number;
  date: string;
  serviceId?: string;
  start: number;
  address: string;
  point: Point;
  confirmed: boolean;
  warning: boolean;
};
type Action =
  | { type: "service"; id: string }
  | { type: "date"; date: string }
  | { type: "change"; value: Partial<Draft> };
export function reduceBooking(state: Draft, a: Action): Draft {
  if (a.type === "service")
    return { ...state, serviceId: a.id, start: 0, confirmed: false };
  if (a.type === "date") return { ...state, date: a.date, start: 0 };
  return { ...state, ...a.value };
}
function Times({
  data,
  d,
  change,
  selectDate,
  service,
}: {
  data: Slots;
  d: Draft;
  change: (val: Partial<Draft>) => void;
  selectDate: (s: string) => void;
  service: Service;
}) {
  const { t, date, now } = useApp(),
    task = useTask(),
    [end, set] = useState(false);
  const page = Math.max(
    0,
    Math.floor((Date.parse(d.date) - Date.parse(data.today)) / 604800000) * 7,
  );
  const dateAt = (s: string) => Date.parse(s + "T00:00:00+05:30");
  const abort = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => abort.current?.abort(), []);
  const slots = data.slots.filter((x) => x.start > now);
  async function find() {
    const ctrl = new AbortController();
    abort.current = ctrl;
    for (let n = 1; nextDate(d.date, n) <= nextDate(data.today, 30); n++) {
      const result = await api(
        "slots",
        {
          therapistId: data.profile.id,
          serviceId: service.id,
          date: nextDate(d.date, n),
        },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      if (result.slots.length) {
        selectDate(result.date);
        return;
      }
    }
    set(true);
  }
  return (
    <>
      <div className="row justify-between">
        <strong>{t("Choose a time", "நேரத்தைத் தேர்வு செய்யவும்")} · IST</strong>
        <input
          className="date"
          type="date"
          aria-label={t("Visit date", "சந்திப்பு தேதி")}
          value={d.date}
          min={data.today}
          max={nextDate(data.today, 30)}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid)
              selectDate(e.target.value);
          }}
        />
      </div>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => nextDate(data.today, page + i))
          .filter((s) => s <= nextDate(data.today, 30))
          .map((s) => (
            <button
              key={s}
              aria-pressed={s === d.date}
              onClick={() => selectDate(s)}
            >
              {date(dateAt(s), { weekday: "short" })}
              <b>{s.slice(-2)}</b>
            </button>
          ))}
      </div>
      {!slots.length && (
        <p>
          {t(
            "No openings on this day. Try another date.",
            "இந்த நாளில் நேரம் இல்லை. வேறு தேதியைத் தேர்வு செய்யவும்.",
          )}
        </p>
      )}
      {[
        [0, 12, t("Morning", "காலை")],
        [12, 17, t("Afternoon", "மதியம்")],
        [17, 24, t("Evening", "மாலை")],
      ].map(([from, to, label]) => {
        const list = slots.filter(
          (x) => +x.label.slice(0, 2) >= +from && +x.label.slice(0, 2) < +to,
        );
        return list.length ? (
          <div key={from}>
            <h3>{label}</h3>
            <div className="slots">
              {list.map((x) => (
                <button
                  aria-pressed={d.start === x.start}
                  key={x.start}
                  onClick={() => change({ start: x.start })}
                >
                  {date(x.start, { hour: "numeric", minute: "2-digit" })}
                </button>
              ))}
            </div>
          </div>
        ) : null;
      })}
      {end ? (
        <p>
          {t(
            "No later opening in the 30-day window.",
            "30 நாட்களில் வேறு நேரம் இல்லை.",
          )}
        </p>
      ) : (
        <Button
          tone="quiet"
          disabled={task.busy}
          onClick={() => task.run(find)}
        >
          <CalendarDays />
          {task.busy
            ? t("Searching…", "தேடுகிறது…")
            : t("Next available day", "அடுத்த காலியான நாள்")}
        </Button>
      )}
      <ErrorText error={task.error} />
    </>
  );
}
export function BookingFlow({ initial: b }: { initial: Booking }) {
  const { t, book, session, search, mode, date, refresh, now, go } = useApp();
  const [sharePhone, phone] = useState(false),
    [includeAccess, access] = useState(false);
  const [d, dispatch] = useReducer(reduceBooking, {
    step: 0,
    date: b.date || day(),
    serviceId: b.serviceId,
    start: 0,
    address: session?.me.address || "",
    point: search.point,
    confirmed: false,
    warning: false,
  });
  const set = (value: Partial<Draft>) => dispatch({ type: "change", value });
  const {
    data,
    error,
    loading,
    refresh: reload,
  } = useRead("slots", {
    therapistId: b.id,
    serviceId: d.serviceId || "",
    date: d.date,
  });
  const p = data?.profile,
    s = p && choose(p.services, { ...b, serviceId: d.serviceId });
  const task = useTask(),
    [done, finish] = useState<{ expires?: number; chat?: string }>(),
    [conflict, warn] = useState(false),
    [uncertain, check] = useState(false);
  const id = useRef({ key: "", id: "" });
  const safe = !!data?.settings.protectedReschedule;
  const close = () => book(undefined);
  const hasSlot =
    !!s &&
    s.id === data?.serviceId &&
    data.slots.some((x) => x.start === d.start && x.start > now);
  const covered = p && km(p, d.point) <= p.radius;
  const needsHome = s?.mode === "Home";
  const ready =
    hasSlot &&
    (!needsHome || (d.address.trim() && d.confirmed && covered)) &&
    (!b.replaces || safe || d.warning);
  const steps = [
    t("Choose care", "சேவை"),
    t("Choose time", "நேரம்"),
    t("Review", "சரிபார்"),
  ];
  async function submit() {
    if (!p || !data || !s || !ready) return;
    const payload = requestData(
      p,
      s,
      d.start,
      data.settings.responseMinutes,
      "placeholder",
      b.replaces,
      d.point,
      d.address,
    );
    if (b.replaces && safe) payload.protectOriginal = true;
    if (sharePhone) payload.sharePhone = true;
    if (includeAccess) payload.includeAccess = true;
    const key = JSON.stringify(payload);
    if (id.current.key !== key) id.current = { key, id: crypto.randomUUID() };
    payload.requestId = id.current.id;
    async function reconcile(acceptedId?: string) {
      const rows = (await api("appointments")).appointments;
      const found = rows.find((v: Visit) =>
        acceptedId
          ? v.id === acceptedId
          : v.therapistId === b.id &&
            v.service.id === s?.id &&
            v.start === d.start &&
            ["REQUESTED", "CONFIRMED"].includes(v.status),
      );
      if (found) {
        if (found.status !== "REQUESTED") {
          refresh();
          close();
          go(
            "visits/" + (found.status === "CONFIRMED" ? "upcoming" : "history"),
          );
          return true;
        }
        finish({ expires: found.expires, chat: found.chatId });
        refresh();
        return true;
      }
      return false;
    }
    if (uncertain && (await reconcile())) return;
    try {
      const result = await api("request", payload);
      refresh();
      finish({ expires: result.expires });
      await reconcile(result.id).catch(() => {});
    } catch (err) {
      if (err instanceof Failure && err.status === 400) {
        warn(true);
        set({ step: 1, start: 0 });
        reload();
        check(false);
        return;
      }
      check(true);
      await reconcile().catch(() => false);
    }
  }
  return (
    <Modal
      title={done ? t("Request sent", "கோரிக்கை அனுப்பப்பட்டது") : steps[d.step]}
      wide
      close={close}
      locked={task.busy}
    >
      {done ? (
        <div className="stack success">
          <Check className="tick" />
          <h3>
            {t(
              "Request sent. Waiting for the practitioner.",
              "கோரிக்கை அனுப்பப்பட்டது. நிபுணரின் பதிலுக்காகக் காத்திருக்கிறோம்.",
            )}
          </h3>
          {done.expires && (
            <p>
              {t("Reply by", "பதில் காலக்கெடு")} {date(done.expires)}
            </p>
          )}
          <Button
            onClick={() => {
              close();
              go("visits/pending");
            }}
          >
            {t("My visits", "என் சந்திப்புகள்")}
          </Button>
          {done.chat && (
            <Button
              tone="outline"
              onClick={() => {
                close();
                go("messages/" + done.chat);
              }}
            >
              <MessageCircle />
              {t("Message", "செய்தி")}
            </Button>
          )}
        </div>
      ) : (
        <>
          <Steps steps={steps} active={d.step} />
          <ErrorText error={error} retry={reload} />
          {loading && !data && <Loading />}
          {p &&
            data &&
            (!p.active || !p.verified || !salemArea(p) ? (
              <p role="alert">
                {t(
                  "This practice is unavailable in Salem. Choose another.",
                  "இந்த மையம் சேலத்தில் கிடைக்கவில்லை. வேறு மையத்தைத் தேர்வு செய்யவும்.",
                )}
              </p>
            ) : (
              <>
                <section>
                  <h3>
                    {p.fullName} · {p.qualifications}
                  </h3>
                  <p>
                    {p.clinicName} · {p.specializations}
                  </p>
                </section>
                {d.step === 0 && (
                  <>
                    <p>{p.bio}</p>
                    {p.services.some((x) => x.mode === "Clinic") && (
                      <div className="row">
                        {p.clinicAddress}
                        <Directions point={p} />
                      </div>
                    )}
                    {p.services.map((v) => (
                      <button
                        className="choice"
                        aria-pressed={v.id === s?.id}
                        key={v.id}
                        onClick={() => dispatch({ type: "service", id: v.id })}
                      >
                        <strong>
                          {mode(v.mode)} · {v.name}
                        </strong>
                        <b>{money(v.price)}</b>
                        <small>
                          {v.duration} {t("min", "நிமி")} ·{" "}
                          {v.description || p.clinicName}
                        </small>
                      </button>
                    ))}
                    <details>
                      <summary>
                        {t("Visit reviews", "மதிப்புரைகள்")} ({p.reviews})
                      </summary>
                      {data.reviews.length
                        ? data.reviews.map((r) => (
                            <p key={r.id}>
                              {r.rating}/5 · {r.comment}
                            </p>
                          ))
                        : t("No reviews yet", "மதிப்புரைகள் இல்லை")}
                    </details>
                  </>
                )}
                {d.step !== 0 && s && (
                  <div className="summary">
                    <Clock3 />
                    {s.name} · {mode(s.mode)} · {s.duration} {t("min", "நிமி")}{" "}
                    <strong>{money(s.price)}</strong>
                  </div>
                )}
                {s?.mode === "Online" && (
                  <p>
                    {t(
                      "Arrange the link with the practice by message. Video calls are external.",
                      "காணொலி இணைப்பைச் செய்தி மூலம் பெறவும். அழைப்பு வெளிச் சேவையில் நடைபெறும்.",
                    )}
                  </p>
                )}
                {conflict && (
                  <p className="hint" role="alert">
                    {t(
                      "The slot or service changed. Check the fee and choose an available time.",
                      "நேரம் அல்லது சேவை மாறியுள்ளது. கட்டணத்தைச் சரிபார்த்து நேரத்தைத் தேர்வு செய்யவும்.",
                    )}
                  </p>
                )}
                {d.step === 1 && s && (
                  <Times
                    key={d.date}
                    data={data}
                    d={d}
                    change={set}
                    service={s}
                    selectDate={(date) => dispatch({ type: "date", date })}
                  />
                )}
                {d.step === 2 && s && (
                  <>
                    <h3>{date(d.start)}</h3>
                    <p>
                      {t("For", "பெயர்")} {session?.me.fullName} ·{" "}
                      {needsHome
                        ? mode(s.mode)
                        : s.mode === "Clinic"
                          ? p.clinicAddress
                          : mode(s.mode)}
                    </p>
                    {needsHome && (
                      <>
                        <Field
                          label={t("Home visit address", "வீட்டு முகவரி")}
                          hint={t(
                            "Saved with your request. The practitioner can open the pin in Google Maps for a confirmed visit.",
                            "கோரிக்கையுடன் சேமிக்கப்படும். சந்திப்பு உறுதியானதும் நிபுணர் இருப்பிடத்தை Google Maps இல் பார்க்கலாம்.",
                          )}
                        >
                          <textarea
                            required
                            value={d.address}
                            maxLength={500}
                            onChange={(e) =>
                              set({ address: e.target.value, confirmed: false })
                            }
                          />
                        </Field>
                        <Locator
                          use={(point) => set({ point, confirmed: false })}
                        />
                        <Map
                          point={d.point}
                          onMove={(point) => set({ point, confirmed: false })}
                        />
                        {covered ? (
                          <label className="check">
                            <input
                              type="checkbox"
                              checked={d.confirmed}
                              onChange={(e) =>
                                set({ confirmed: e.target.checked })
                              }
                            />
                            {t(
                              "I confirm the address and map pin",
                              "முகவரியும் குறியும் சரியானவை",
                            )}
                          </label>
                        ) : (
                          <p className="error">
                            {t(
                              "Outside home coverage. Check your pin. Radius",
                              "வருகை எல்லைக்கு வெளியே. குறியைச் சரிபார்க்கவும். எல்லை",
                            )}{" "}
                            {p.radius} km
                          </p>
                        )}
                      </>
                    )}
                    {session?.me.accessNeeds && (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={includeAccess}
                          onChange={(e) => access(e.target.checked)}
                        />
                        {t(
                          "Share access needs with this practice",
                          "அணுகல் தேவையை மையத்துடன் பகிரவும்",
                        )}{" "}
                        · {session.me.accessNeeds}
                      </label>
                    )}
                    {session?.me.contact === "Phone" && session.me.phone && (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={sharePhone}
                          onChange={(e) => phone(e.target.checked)}
                        />
                        {t(
                          "Share my phone with this practice",
                          "தொலைபேசி எண்ணை மையத்துடன் பகிரவும்",
                        )}{" "}
                        · {session.me.phone}
                      </label>
                    )}
                    <h3>
                      {t("Total", "மொத்தம்")} {money(s.price)}
                    </h3>
                    <p>
                      {t(
                        "Pay the practice directly. Cancel before the start in My visits.",
                        "கட்டணத்தை மையத்தில் செலுத்தவும். தொடங்கும் முன் என் சந்திப்புகளில் ரத்து செய்யலாம்.",
                      )}
                    </p>
                    <p>
                      {t("Expected reply deadline", "பதில் காலக்கெடு")} ·{" "}
                      {date(
                        Math.min(
                          d.start,
                          b.originalStart ?? Infinity,
                          now + data.settings.responseMinutes * 60000,
                        ),
                      )}
                    </p>
                    {b.replaces &&
                      (safe ? (
                        <p className="success">
                          {t(
                            "Your original time stays confirmed until this change is accepted.",
                            "மாற்றம் ஏற்கப்படும் வரை முதல் நேரம் உறுதியாக இருக்கும்.",
                          )}
                        </p>
                      ) : (
                        <label className="check hint">
                          <input
                            type="checkbox"
                            checked={d.warning}
                            onChange={(e) => set({ warning: e.target.checked })}
                          />
                          {t(
                            "Sending cancels the original immediately, even if declined. I agree.",
                            "மாற்றம் மறுக்கப்பட்டாலும் பழைய நேரம் உடனே ரத்தாகும். ஏற்கிறேன்.",
                          )}
                        </label>
                      ))}
                    {!hasSlot && (
                      <p className="error">
                        {t(
                          "Go back and choose another time.",
                          "திரும்பி வேறு நேரத்தைத் தேர்ந்தெடுக்கவும்.",
                        )}
                      </p>
                    )}
                  </>
                )}
                <ErrorText error={task.error} />
                {uncertain && (
                  <p role="alert" className="hint">
                    {t(
                      "Response interrupted. Retry checks your visits first.",
                      "பதில் கிடைக்கவில்லை. மீண்டும் முயலும்போது சந்திப்புகள் சரிபார்க்கப்படும்.",
                    )}
                  </p>
                )}
                <div className="row actions">
                  {d.step > 0 && (
                    <Button
                      tone="outline"
                      disabled={task.busy}
                      onClick={() => set({ step: d.step - 1 })}
                    >
                      <ChevronLeft />
                      {t("Back", "பின்செல்")}
                    </Button>
                  )}
                  {d.step < 2 ? (
                    <Next
                      disabled={!s || (d.step === 1 && !hasSlot)}
                      onClick={() => {
                        warn(false);
                        set({ serviceId: s!.id, step: d.step + 1 });
                      }}
                    >
                      {steps[d.step + 1]}
                    </Next>
                  ) : (
                    <Button
                      disabled={!ready || task.busy}
                      onClick={() => task.run(submit)}
                    >
                      {uncertain
                        ? t("Check and retry", "சரிபார்த்து முயலவும்")
                        : t("Request appointment", "சந்திப்பைக் கோரு")}
                    </Button>
                  )}
                </div>
              </>
            ))}
        </>
      )}
    </Modal>
  );
}
