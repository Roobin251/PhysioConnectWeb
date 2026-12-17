import { useEffect, useState } from "react";
import {
  Search,
  MapPin,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  BadgeCheck,
  Clock3,
  Building2,
  House,
  Video,
  LayoutGrid,
  ArrowRight,
  X,
  LockKeyhole,
  ChevronDown,
  CalendarDays,
} from "lucide-react";
import { useApp } from "../app/context";
import {
  Avatar,
  Button,
  Field,
  Modal,
  Loading,
  ErrorText,
  Empty,
  Next,
} from "../components/ui";
import { useRead } from "../lib/api";
import { cities, money, salemArea } from "../lib/core";
import { defaults, eligible, groups } from "../lib/rules";
import {
  modes,
  type Match,
  type Search as Criteria,
  type Point,
} from "../lib/model";
import PracticeMap, { Locator } from "../components/Map";
const modesIcons = [LayoutGrid, Building2, House, Video];
const shortcuts = [
  [
    "Knee",
    "முழங்கால்",
    "M10 3l3 8-4 7-2 11m10-26 3 9-5 9-1 8 M12 12q8-1 7 5m3-7 3-2m-2 6h4m-5 3 3 2",
  ],
  [
    "Back",
    "முதுகு",
    "M5 7l7-3 4 3 4-3 7 3-4 9 2 12H7l2-12z M16 7q-3 8 0 17M11 17l-1 4m10-4 1 4",
  ],
  [
    "Shoulder",
    "தோள்",
    "M8 3v6c0 3 9 2 13 4s5 7 6 15M8 29l3-8 1 7m5-12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M19 5l2 3m5-1-1 3m5 0-2 2",
  ],
  [
    "Sports",
    "விளையாட்டு",
    "M18 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 14l5-5 8 3 4 5 6-3m-10-2-5 8 7 3 3 6M13 20l-4 5-6-1",
  ],
  [
    "Post-operative",
    "அறுவை சிகிச்சை",
    "M5 20L20 5c5-5 12 2 7 7L12 27c-5 5-12-2-7-7ZM11 14l7 7m-4-10 7 7M10 21h.1m11-11h.1",
  ],
  [
    "Mobility",
    "இயக்கம்",
    "M12 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M11 26a8 8 0 1 1 0-16 8 8 0 1 1 0 16M15 9l3 8h6l4 10h-4m-7-14h6",
  ],
];
function Area({ close }: { close: () => void }) {
  const { search, setSearch, t } = useApp(),
    [point, set] = useState(search.point);
  function apply(p: Point, city: Criteria["city"] = "Salem") {
    setSearch((s) => ({
      ...s,
      city,
      point: p,
      manual: city === "Salem" && p !== cities.Salem,
    }));
    localStorage.setItem("pc.city", city);
    close();
  }
  return (
    <Modal
      title={t("Choose your area", "பகுதியைத் தேர்வு செய்யவும்")}
      close={close}
    >
      <p>
        {t(
          "Set a search centre to compare distances and home coverage. GPS is optional. Map tiles show OpenStreetMap the area viewed.",
          "தூரம் மற்றும் வீட்டு வருகைக்கான எல்லையை அறிய இடத்தைக் குறிக்கவும். ஜிபிஎஸ் விருப்பமானது. வரைபடப் பகுதி OpenStreetMap உடன் பகிரப்படும்.",
        )}
      </p>
      <div className="row">
        <Button tone="soft" onClick={() => set(cities.Salem)}>
          {t("Salem", "சேலம்")}
        </Button>
        <Button tone="outline" onClick={() => apply(cities.Chennai, "Chennai")}>
          {t("Chennai · Preview", "சென்னை · முன்னோட்டம்")}
        </Button>
      </div>
      <Locator use={set} />
      <div className="row">
        <Button tone="outline" onClick={() => set({ lat: 11.672, lng: 78.14 })}>
          {t("Fairlands", "ஃபேர்லாண்ட்ஸ்")}
        </Button>
        <Button
          tone="outline"
          onClick={() => set({ lat: 11.677, lng: 78.151 })}
        >
          {t("Hasthampatti", "அஸ்தம்பட்டி")}
        </Button>
      </div>
      <PracticeMap point={point} onMove={set} />
      {!salemArea(point) && (
        <p className="hint">
          {t(
            "Choose a point within 30 km of Salem.",
            "சேலத்திலிருந்து 30 கி.மீ.க்குள் தேர்வு செய்யவும்.",
          )}
        </p>
      )}
      <Button disabled={!salemArea(point)} onClick={() => apply(point)}>
        {t("Search this area", "இந்தப் பகுதியில் தேடு")}
      </Button>
    </Modal>
  );
}
export function AreaButton() {
  const { t, search } = useApp(),
    [open, set] = useState(false);
  return (
    <>
      <Button tone="quiet" className="area" onClick={() => set(true)}>
        <MapPin />
        {search.city === "Chennai"
          ? t("Chennai", "சென்னை")
          : search.manual
            ? t("Selected area", "தேர்ந்த பகுதி")
            : t("Salem", "சேலம்")}
        <ChevronDown />
      </Button>
      {open && <Area close={() => set(false)} />}
    </>
  );
}
function Filter({ close }: { close: () => void }) {
  const { t, session, search, setSearch } = useApp(),
    [s, set] = useState(search);
  return (
    <Modal title={t("Filters", "வடிகட்டிகள்")} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(s);
          close();
        }}
      >
        <Field label={t("Maximum fee in ₹", "அதிகபட்ச கட்டணம் ₹")}>
          <input
            type="number"
            min={0}
            max={1000000}
            step=".01"
            inputMode="decimal"
            placeholder="500"
            value={s.fee}
            onChange={(e) => set({ ...s, fee: e.target.value })}
          />
        </Field>
        {session?.settings.languageList && (
          <Field label={t("Language", "மொழி")}>
            <select
              value={s.language}
              onChange={(e) => set({ ...s, language: e.target.value })}
            >
              <option value="">{t("Any language", "அனைத்து மொழிகளும்")}</option>
              <option value="Tamil">தமிழ்</option>
              <option>English</option>
              <option value="Hindi">{t("Hindi", "இந்தி")}</option>
            </select>
          </Field>
        )}
        <Field label={t("Minimum rating", "குறைந்தபட்ச மதிப்பீடு")}>
          <select
            value={s.rating}
            onChange={(e) => set({ ...s, rating: Number(e.target.value) })}
          >
            <option value={0}>{t("Any rating", "எல்லா மதிப்பீடுகளும்")}</option>
            <option value={3}>3+</option>
            <option value={4}>4+</option>
          </select>
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={s.available}
            onChange={(e) => set({ ...s, available: e.target.checked })}
          />
          {t("Only practices with openings", "நேரம் உள்ள மையங்கள் மட்டும்")}
        </label>
        <Button type="submit">
          {t("Apply filters", "வடிகட்டிகளைப் பயன்படுத்து")}
        </Button>
      </form>
    </Modal>
  );
}
function Card({ p }: { p: Match }) {
  const { t, mode, date, book } = useApp(),
    s = p.services.reduce((x, y) => (x.price <= y.price ? x : y));
  const single = p.services.length === 1,
    canShow =
      p.next && s.duration === Math.min(...p.services.map((x) => x.duration));
  return (
    <article className="card stack practice">
      <div className="flex items-start gap-3">
        <Avatar name={p.fullName} />
        <div>
          <h3>
            {p.fullName} <span className="muted">· {p.qualifications}</span>
          </h3>
          <details className="verified">
            <summary>
              <BadgeCheck />
              {t("Credentials verified", "சான்றுகள் சரிபார்க்கப்பட்டன")}
            </summary>
            <p>
              {t(
                "A reviewer approved the submitted professional credentials.",
                "நிபுணர் சமர்ப்பித்த சான்றுகளை ஆய்வாளர் ஏற்றுள்ளார்.",
              )}
            </p>
          </details>
        </div>
        <div className="ml-auto text-right">
          <strong className="price">
            {!single && t("From ", "தொடக்கம் ")}
            {money(s.price)}
          </strong>
          <small>
            {s.duration} {t("min", "நிமி")}
          </small>
        </div>
      </div>
      <div>
        <p>{p.specializations}</p>
        <small>
          {p.languages
            ?.map((x) => (x === "Tamil" ? t(x, "தமிழ்") : x))
            .join(" · ")}{" "}
          {p.reviews
            ? p.score.toFixed(1) + " / 5 (" + p.reviews + ")"
            : t("No reviews yet", "மதிப்புரைகள் இல்லை")}
        </small>
      </div>
      <div className="row text-sm">
        <MapPin />
        {p.clinicName} · {p.km.toFixed(1)} {t("km away", "கி.மீ.")}{" "}
        {p.services.some((x) => x.mode === "Home") && (
          <span>
            {t("Home radius", "வீட்டு எல்லை")} {p.radius} km
          </span>
        )}
      </div>
      <div className="row">
        {[...new Set(p.services.map((s) => s.mode))].map((m) => (
          <span className="tag" key={m}>
            {mode(m)}
          </span>
        ))}
      </div>
      <div className="row justify-between border-t border-line pt-3">
        <span className="row text-sm">
          <Clock3 />
          {canShow && p.next
            ? date(p.next.start)
            : t("Check service times", "நேரங்களைக் காண்க")}
        </span>
        <Next
          onClick={() =>
            book({
              id: p.id,
              serviceId: single ? s.id : undefined,
              date: single ? p.next?.date : undefined,
            })
          }
        >
          {t("View times", "நேரங்கள்")}
        </Next>
      </div>
    </article>
  );
}
export function Explore() {
  const {
    t,
    mode,
    search: s,
    setSearch,
    session,
    auth,
    visits,
    go,
    now,
    date,
    ta,
    book,
  } = useApp();
  const [filters, setFilters] = useState(false),
    [draft, commit] = useState(s);
  useEffect(() => {
    const timeout = setTimeout(() => commit(s), 280);
    return () => clearTimeout(timeout);
  }, [s]);
  const patient = session?.me.role === "patient",
    preview = s.city === "Chennai";
  const { data, loading, error, refresh } = useRead(
    "nearby",
    {
      ...draft.point,
      mode: draft.mode,
      maxPrice: draft.fee === "" ? null : Math.round(+draft.fee * 100),
      rating: draft.rating,
      available: draft.available,
    },
    patient && !preview && salemArea(draft.point),
    60000,
  );
  const list = eligible(data?.profiles ?? [], s);
  const update = (o: Partial<Criteria>) =>
    setSearch((prev) => ({ ...prev, ...o }));
  const next = groups(visits, now).upcoming[0];
  const chips: [string, Partial<Criteria>][] = [];
  if (s.query) chips.push([s.query, { query: "" }]);
  if (s.mode) chips.push([mode(s.mode), { mode: "" }]);
  if (s.fee) chips.push(["≤ ₹" + s.fee, { fee: "" }]);
  if (s.language) chips.push([s.language, { language: "" }]);
  if (s.rating) chips.push([s.rating + "+", { rating: 0 }]);
  if (s.available)
    chips.push([t("Openings", "நேரம் உள்ளது"), { available: false }]);
  const clear = () =>
    update({
      ...defaults(),
      city: s.city,
      point: s.point,
      manual: s.manual,
      map: s.map,
    });
  return (
    <div className="stack gap-6">
      {next && (
        <button className="nextVisit row" onClick={() => go("visits/upcoming")}>
          <CalendarDays />
          <span>
            {t("Next visit", "அடுத்த சந்திப்பு")} · {next.therapistName} ·{" "}
            {date(next.start)}
          </span>
          <ArrowRight />
        </button>
      )}
      <section className={"hero " + (patient ? "compact" : "")}>
        <div className="relative z-1">
          <div className="eyebrow">
            <span className="pulse" />
            {preview
              ? t("Chennai preview", "சென்னை முன்னோட்டம்")
              : t("Salem, Tamil Nadu", "சேலம், தமிழ்நாடு")}
          </div>
          <h1>
            {preview
              ? t("Chennai is coming soon", "விரைவில் சென்னையில்")
              : t(
                  "Find a physiotherapist in Salem",
                  "சேலத்தில் இயன்முறை மருத்துவரைத் தேடுங்கள்",
                )}
          </h1>
          {!patient && !preview && (
            <p>
              {t(
                "Compare fees and available times before you request a visit.",
                "சந்திப்பைக் கோரும் முன் கட்டணத்தையும் நேரத்தையும் ஒப்பிடுங்கள்.",
              )}
            </p>
          )}
          {preview ? (
            <Button
              onClick={() => {
                localStorage.setItem("pc.city", "Salem");
                update({ city: "Salem", point: cities.Salem, manual: false });
              }}
            >
              {t("Back to Salem", "சேலத்திற்குத் திரும்பு")}
            </Button>
          ) : (
            <>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  commit(s);
                  if (!session) auth();
                  else document.querySelector<HTMLElement>("#results")?.focus();
                }}
              >
                <Search />
                <input
                  aria-label={t("Search", "தேடு")}
                  placeholder={t("Area, clinic or name", "பகுதி, மையம், பெயர்")}
                  value={s.query}
                  maxLength={120}
                  onChange={(e) => update({ query: e.target.value })}
                />
                <Button type="submit">{t("Find care", "தேடு")}</Button>
              </form>
              <div
                className="modes"
                role="group"
                aria-label={t("Visit type", "சந்திப்பு வகை")}
              >
                {(["", ...modes] as const).map((m, i) => {
                  const Icon = modesIcons[i];
                  return (
                    <button
                      key={m}
                      aria-pressed={s.mode === m}
                      onClick={() => update({ mode: m })}
                    >
                      <Icon />
                      {m ? mode(m) : t("All", "அனைத்தும்")}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <img alt="" src="/movement.svg" className="scene" />
      </section>
      {!preview && (
        <>
          <section className="quick">
            {shortcuts.map(([en, tm, path]) => (
              <button
                key={en}
                aria-pressed={s.query === en || s.query === tm}
                onClick={() =>
                  update({
                    query: s.query === en || s.query === tm ? "" : ta ? tm : en,
                  })
                }
              >
                <svg aria-hidden viewBox="0 0 32 32">
                  <path d={path} />
                </svg>
                {t(en, tm)}
              </button>
            ))}
          </section>
          <section className="stack">
            <div className="row justify-between">
              <div>
                <h2 id="results" tabIndex={-1}>
                  {t("Nearby practices", "அருகிலுள்ள மையங்கள்")}
                </h2>
                <small>
                  {t(
                    "Within the 30 km Salem pilot",
                    "சேலத்தில் 30 கி.மீ. எல்லைக்குள்",
                  )}
                </small>
              </div>
              <div className="row tools">
                <AreaButton />
                <Button tone="outline" onClick={() => setFilters(true)}>
                  <SlidersHorizontal />
                  {t("Filters", "வடிகட்டிகள்")}
                  {chips.length ? " (" + chips.length + ")" : ""}
                </Button>
                <Button
                  tone="outline"
                  aria-pressed={s.map}
                  onClick={() => update({ map: !s.map })}
                >
                  {s.map ? (
                    <>
                      <List />
                      {t("List", "பட்டியல்")}
                    </>
                  ) : (
                    <>
                      <MapIcon />
                      {t("Map", "வரைபடம்")}
                    </>
                  )}
                </Button>
                {patient && (
                  <select
                    aria-label={t("Sort", "வரிசை")}
                    value={s.sort}
                    onChange={(e) => update({ sort: e.target.value })}
                  >
                    <option value="nearest">{t("Nearest", "அருகில்")}</option>
                    <option value="soon">{t("Soonest", "விரைவில்")}</option>
                    <option value="fee">
                      {t("Lowest fee", "குறைந்த கட்டணம்")}
                    </option>
                  </select>
                )}
              </div>
            </div>
            {!!chips.length && (
              <div className="row">
                {chips.map(([text, o], i) => (
                  <Button key={i} tone="soft" onClick={() => update(o)}>
                    {text}
                    <X />
                  </Button>
                ))}
                <Button tone="quiet" onClick={clear}>
                  {t("Clear all", "அனைத்தையும் நீக்கு")}
                </Button>
              </div>
            )}
            {s.map && (
              <PracticeMap
                point={s.point}
                onMove={(point) => update({ point, manual: true })}
                items={list.filter((p) =>
                  p.services.some((v) => v.mode === "Clinic"),
                )}
                select={(id) => book({ id, mode: s.mode || undefined })}
              />
            )}
            {!patient ? (
              <div className="gate">
                <div className="symbol">
                  <LockKeyhole />
                </div>
                <div>
                  <h3>
                    {t(
                      "Sign in to compare practitioners",
                      "நிபுணர்களை ஒப்பிட உள்நுழையவும்",
                    )}
                  </h3>
                  <p>
                    {t(
                      "Listings are private during the pilot. Your search will be here when you return.",
                      "சோதனைக் காலத்தில் பட்டியலைக் காண உள்நுழைய வேண்டும். உங்கள் தேடல் மாறாது.",
                    )}
                  </p>
                </div>
                <Next onClick={() => auth()}>{t("Sign in", "உள்நுழைய")}</Next>
              </div>
            ) : !salemArea(s.point) ? (
              <Empty
                title={t("Outside the Salem pilot", "சேலம் எல்லைக்கு வெளியே")}
              >
                <Button
                  onClick={() => update({ point: cities.Salem, manual: false })}
                >
                  {t("Return to Salem", "சேலத்திற்குத் திரும்பு")}
                </Button>
              </Empty>
            ) : (
              <>
                <ErrorText error={error} retry={refresh} />
                {loading && !data ? (
                  <Loading />
                ) : !error && !list.length ? (
                  <Empty
                    title={t("No matching practices", "பொருத்தமான மையம் இல்லை")}
                  >
                    <p>
                      {s.fee
                        ? t(
                            "Try a higher fee limit or another visit type.",
                            "கட்டண வரம்பை உயர்த்தவும் அல்லது வேறு சந்திப்பு வகையைத் தேர்வு செய்யவும்.",
                          )
                        : t(
                            "Choose another area or remove a filter.",
                            "வேறு பகுதியைத் தேர்வு செய்யவும் அல்லது வடிகட்டியை நீக்கவும்.",
                          )}
                    </p>
                    <Button tone="outline" onClick={clear}>
                      {t("Clear all", "அனைத்தையும் நீக்கு")}
                    </Button>
                  </Empty>
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {list.map((p) => (
                      <Card key={p.id} p={p} />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
      {filters && <Filter close={() => setFilters(false)} />}
    </div>
  );
}
