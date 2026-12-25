import {
  Component,
  lazy,
  StrictMode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  CalendarDays,
  Bell,
  MessageCircle,
  UserRound,
  LayoutDashboard,
  CalendarClock,
  Stethoscope,
  Globe2,
  ArrowUpRight,
  Smartphone,
} from "lucide-react";

import "./theme.css";
import { AppContext, type Context } from "./app/context";
import { AndroidDownload } from "./features/AndroidDownload";
import { Auth, Patient, RolePicker, Help } from "./features/Account";
import { Today, Visits } from "./features/Visits";
const Practice = lazy(() =>
  import("./features/Practice").then((m) => ({ default: m.Practice })),
);
const Hours = lazy(() =>
  import("./features/Hours").then((m) => ({ default: m.Hours })),
);
import { Explore, AreaButton } from "./features/Explore";
import { Messages, Alerts } from "./features/Messages";
const BookingFlow = lazy(() =>
  import("./features/Booking").then((m) => ({ default: m.BookingFlow })),
);
import { Button, ErrorText, Loading } from "./components/ui";
import { api, useRead, Failure } from "./lib/api";
import { defaults } from "./lib/rules";
import { time } from "./lib/core";
import { savedArea, namedDistrict } from "./lib/district";
import { publicEntry } from "./lib/publicEntry";
import type { Booking, Session } from "./lib/model";

class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="shell card">
        <h1>Unable to open this screen · பக்கத்தைத் திறக்க முடியவில்லை</h1>
        <button onClick={() => location.reload()}>Retry · மீண்டும் முயலவும்</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const [session, setSession] = useState<Session>(),
    [ta, language] = useState(() => {
      const { language: entryLanguage } = publicEntry(window.location.search);
      return entryLanguage
        ? entryLanguage === "ta"
        : localStorage.getItem("pc.lang") === "ta";
    });
  const t = useCallback((en: string, tm: string) => (ta ? tm : en), [ta]);
  const [search, setSearch] = useState(() => ({
    ...defaults(),
    ...savedArea(),
    ...publicEntry(window.location.search).search,
  }));
  useEffect(() => {
    if (!search.areaChosen) return;
    // Never save GPS coordinates or custom pins to the browser.
    const district = namedDistrict(search.point);
    if (district) localStorage.setItem("pc.city", district.name);
    else localStorage.removeItem("pc.city");
  }, [search.point, search.areaChosen]);
  const [booking, book] = useState<Booking>(),
    [help, setHelp] = useState(false),
    [message, notice] = useState(""),
    [login, prompt] = useState<"login" | "register">();
  const [seenPractice, rememberPractice] = useState(false);
  const [loading, setLoading] = useState(true),
    [error, fail] = useState<unknown>(),
    [now, clock] = useState(Date.now),
    [online, connect] = useState(navigator.onLine);
  const currentLocation = useLocation();
  const { pathname } = currentLocation,
    navigate = useNavigate();
  const doctor = session?.me.role === "therapist",
    home = doctor ? "today" : "explore",
    setup =
      !!session &&
      (!session.me.role ||
        (doctor
          ? !session.profile
          : !session.me.detailsConfirmed || !session.me.fullName.trim()));
  const [path, sub] = pathname.replace(/^\//, "").split("/");
  const nav = doctor
    ? ([
        ["today", t("Today", "இன்று"), LayoutDashboard],
        ["visits", t("Visits", "சந்திப்புகள்"), CalendarDays],
        ["hours", t("Calendar", "அட்டவணை"), CalendarClock],
        ["messages", t("Messages", "செய்திகள்"), MessageCircle],
        ["profile", t("Practice", "மையம்"), Stethoscope],
      ] as const)
    : ([
        ["explore", t("Explore", "தேடல்"), Search],
        ["visits", t("My visits", "சந்திப்புகள்"), CalendarDays],
        ["messages", t("Messages", "செய்திகள்"), MessageCircle],
        ["profile", t("Profile", "விவரம்"), UserRound],
      ] as const);
  const route =
    path === "android"
      ? "android"
      : setup
        ? "setup"
        : path === "bell" || nav.some((n) => n[0] === path)
          ? path
          : home;
  const protectedPath = !!path && path !== "explore" && path !== "android";
  const go = useCallback(
    (route: string, replace = false) => navigate("/" + route, { replace }),
    [navigate],
  );
  const visits = useRead("appointments", {}, !!session && !setup, 30000);
  const alerts = useRead(
    "alerts",
    {},
    !!session && !setup && route !== "bell",
    30000,
  );
  const newest = useRef<number | undefined>(undefined),
    reminders = useRef(false);
  const offset = useRef(0),
    generation = useRef(0),
    leaving = useRef(false);
  function exit(expired = false) {
    leaving.current = protectedPath;
    generation.current++;
    rememberPractice(false);
    setSession(undefined);
    prompt(undefined);
    book(undefined);
    setSearch({ ...defaults(), ...savedArea() });
    setHelp(false);
    newest.current = undefined;
    reminders.current = false;
    offset.current = 0;
    go("explore", true);
    notice(
      expired
        ? t(
            "Session expired. Sign in again.",
            "அமர்வு முடிந்தது. மீண்டும் உள்நுழையவும்.",
          )
        : "",
    );
  }
  async function reload() {
    const stamp = generation.current;
    const next = await api("me");
    if (generation.current === stamp) setSession(next);
  }
  const restore = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    fail(undefined);
    try {
      const s = await api("me", {}, signal);
      if (!signal?.aborted) setSession(s);
    } catch (e) {
      if (!signal?.aborted && (!(e instanceof Failure) || e.status !== 401))
        fail(e);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    void restore(ctrl.signal);
    return () => ctrl.abort();
  }, [restore]);
  useEffect(() => {
    const expired = () => exit(true);
    const on = () => connect(navigator.onLine);
    const notifications = (ev: Event) => {
      reminders.current = (ev as CustomEvent<boolean>).detail;
    };
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    window.addEventListener("session-ended", expired);
    window.addEventListener("reminders", notifications);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
      window.removeEventListener("session-ended", expired);
      window.removeEventListener("reminders", notifications);
    };
  });
  useEffect(() => {
    const first = alerts.data?.alerts[0];
    if (
      first &&
      newest.current &&
      first.id > newest.current &&
      !first.seen &&
      reminders.current &&
      window.Notification?.permission === "granted"
    ) {
      try {
        new Notification("PhysioConnect", {
          body: t("You have a new update.", "புதிய அறிவிப்பு உள்ளது."),
          tag: "physio",
        });
      } catch {}
    }
    if (first) newest.current = first.id;
  }, [alerts.data, t]);
  useEffect(() => {
    if (visits.data) {
      offset.current = visits.data.now - Date.now();
      clock(visits.data.now);
    }
  }, [visits.data]);
  useEffect(() => {
    const tick = () => clock(Date.now() + offset.current);
    const timeout = setTimeout(
      tick,
      Math.min(
        15000,
        ...(visits.data?.appointments || [])
          .flatMap((x) => [x.expires, x.start, x.end])
          .filter((x) => x > now)
          .map((x) => x - now + 10),
      ),
    );
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [now, visits.data]);
  useEffect(() => {
    document.documentElement.lang = ta ? "ta-IN" : "en-IN";
    localStorage.setItem("pc.lang", ta ? "ta" : "en");
  }, [ta]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => notice(""), 4000);
      return () => clearTimeout(id);
    }
  }, [message]);
  useEffect(() => {
    if (loading || error || (!path && !session)) return;
    if (!protectedPath) leaving.current = false;
    if (!session && protectedPath) {
      if (!leaving.current) prompt("login");
      return;
    }
    if (session && setup && path !== "setup" && path !== "android") {
      go("setup", true);
      return;
    }
    if (session && !setup && route !== path) {
      go(home, true);
      return;
    }
    document
      .querySelector<HTMLElement>("#main")
      ?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [
    // Rapidly reopening the same protected URL can coalesce two transitions.
    // Handle the new navigation even when its final pathname hasn't changed.
    currentLocation,
    route,
    session,
    loading,
    setup,
    error,
    go,
    home,
    protectedPath,
  ]);
  useEffect(() => {
    if (session) prompt(undefined);
  }, [session]);
  const ctx: Context = {
    ta,
    t,
    toggle: () => language((v) => !v),
    mode: (m) =>
      m === "Home"
        ? t("Home visit", "வீட்டு வருகை")
        : m === "Online"
          ? t("Online", "இணையம்")
          : t("Clinic", "மையம்"),
    date: (n, o) => time(n, o, ta ? "ta-IN" : "en-IN") + (o ? "" : " IST"),
    session,
    reload,
    exit,
    auth: (join) => prompt(join ? "register" : "login"),
    search,
    setSearch,
    now,
    visits: visits.data?.appointments || [],
    refresh: () => {
      visits.refresh();
      alerts.refresh();
    },
    loading: visits.loading,
    visitError: visits.error,
    go,
    book,
    notice,
    help: () => setHelp(true),
  };
  useEffect(() => {
    if (doctor && route === "profile") rememberPractice(true);
  }, [route, doctor]);
  const content =
    route === "android" ? (
      <AndroidDownload />
    ) : loading ? (
      <Loading />
    ) : error ? (
      <ErrorText error={error} retry={() => void restore()} />
    ) : !session ? (
      <Explore />
    ) : !session.me.role ? (
      <RolePicker />
    ) : route === "setup" || route === "profile" ? (
      doctor ? null : (
        <Patient setup={setup} />
      )
    ) : route === "hours" ? (
      <Hours />
    ) : route === "today" ? (
      <Today />
    ) : route === "visits" ? (
      <Visits tab={sub} />
    ) : route === "messages" ? (
      <Messages key={sub} id={sub} />
    ) : route === "bell" ? (
      <Alerts />
    ) : (
      <Explore />
    );
  return (
    <AppContext.Provider value={ctx}>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector<HTMLElement>("#main")?.focus();
        }}
      >
        {t("Skip to content", "உள்ளடக்கத்திற்குச் செல்")}
      </a>
      <header className="topbar">
        <div className="shell top">
          <a className="brand" href={"#/" + home}>
            <img width="40" height="40" src="/logo.svg" alt="" />
            <span>
              Physio<b>Connect</b>
            </span>
          </a>
          {!session && <AreaButton />}
          {session && !setup && (
            <nav aria-label={t("Main", "முதன்மை")}>
              {nav.map(([key, label, Icon]) => (
                <a
                  key={key}
                  aria-current={route === key ? "page" : undefined}
                  href={"#/" + key}
                >
                  <Icon />
                  {label}
                </a>
              ))}
            </nav>
          )}
          <div className="row account">
            {route !== "android" && (
              <a href="#/android" className="btn soft androidLink">
                <Smartphone />
                <span>{t("Get the Android app", "ஆண்ட்ராய்டு செயலி")}</span>
              </a>
            )}
            {!session && (
              <Button
                tone="quiet"
                className="join"
                onClick={() => ctx.auth(true)}
              >
                {t("Join as a practitioner", "நிபுணராகச் சேருங்கள்")}
                <ArrowUpRight />
              </Button>
            )}
            <Button tone="quiet" className="lang" onClick={ctx.toggle}>
              <Globe2 />
              {t("தமிழ்", "English")}
            </Button>
            {session ? (
              !setup && (
                <a
                  className="bell"
                  href="#/bell"
                  aria-label={t("Notifications", "அறிவிப்புகள்")}
                >
                  <Bell />
                  {alerts.data?.alerts.some((a) => !a.seen) && <i />}
                </a>
              )
            ) : (
              <Button onClick={() => ctx.auth()}>
                {t("Sign in", "உள்நுழைய")}
              </Button>
            )}
          </div>
        </div>
        {(!session || route !== "android") && (
          <div className="mobileLinks">
            {route !== "android" && (
              <a href="#/android" className="btn soft">
                <Smartphone />
                {t("Get the Android app", "ஆண்ட்ராய்டு செயலி")}
              </a>
            )}
            {!session && (
              <Button
                tone="quiet"
                className="mobileJoin"
                onClick={() => ctx.auth(true)}
              >
                {t("Join as a practitioner", "நிபுணராகச் சேருங்கள்")}
                <ArrowUpRight />
              </Button>
            )}
          </div>
        )}
      </header>
      <main
        id="main"
        className={"shell page " + (session ? "signed" : "guest")}
        tabIndex={-1}
      >
        {!online && (
          <div role="alert" className="hint">
            {t(
              "Offline. Reconnect to get current openings.",
              "இணைய இணைப்பு இல்லை. மீண்டும் இணைக்கவும்.",
            )}
          </div>
        )}
        <Suspense fallback={<Loading />}>
          {content}
          {doctor &&
            (seenPractice || route === "profile" || route === "setup") && (
              <div hidden={route !== "profile" && route !== "setup"}>
                <Practice
                  key={session?.profile?.revision ?? "first"}
                  clinic={sub === "clinic"}
                />
              </div>
            )}
        </Suspense>
        {!session && (
          <div role="navigation" aria-label={t("Care information", "சேவை விவரங்கள்")} className="publicLinks row flex-wrap gap-4 text-sm">
            <a href="/physiotherapy/tamil-nadu/">{t("Find physiotherapy by district", "மாவட்டம் வாரியாக தேடுங்கள் (English)")}</a>
            <a href="/ta/physiotherapy/tamil-nadu/" lang="ta">தமிழ்</a>
            <a href="/physiotherapy/services/">{t("Physiotherapy services", "சேவைகள் (English)")}</a>
            <a href="/physiotherapy/home-visits/">{t("Home visits", "வீட்டு வருகை (English)")}</a>
            <a href="/for-practitioners/">{t("For practitioners", "நிபுணர்களுக்கு (English)")}</a>
            <a href="/android/">{t("Android app", "ஆண்ட்ராய்டு செயலி")}</a>
          </div>
        )}
        <footer className="row justify-between">
          <span>PhysioConnect</span>
          <Button tone="quiet" onClick={ctx.help}>
            {t("Help & privacy", "உதவியும் தனியுரிமையும்")}
          </Button>
        </footer>
      </main>
      {login && !session && (
        <Auth
          join={login === "register"}
          close={() => {
            prompt(undefined);
            if (protectedPath) go("explore", true);
          }}
        />
      )}
      {help && <Help close={() => setHelp(false)} />}
      {booking && session && (
        <Suspense fallback={<Loading />}>
          <BookingFlow initial={booking} />
        </Suspense>
      )}
      <div role="status" className={message ? "toast" : ""}>
        {message}
      </div>
    </AppContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary>
      <HashRouter>
        <App />
      </HashRouter>
    </Boundary>
  </StrictMode>,
);
