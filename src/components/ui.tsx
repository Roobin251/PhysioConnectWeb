import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  X,
  CalendarDays,
  RefreshCw,
  MapPin,
  Navigation,
} from "lucide-react";
import { useApp } from "../app/context";
import { problem } from "../lib/api";
import type { Point } from "../lib/model";
export function Button({
  tone = "primary",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "soft" | "quiet" | "danger" | "outline";
}) {
  return (
    <button
      type="button"
      className={"btn " + tone + " " + className}
      {...props}
    >
      {children}
    </button>
  );
}
export function Next({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button {...props}>
      {children}
      <ArrowRight />
    </Button>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      {label}
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
  locked = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  locked?: boolean;
}) {
  const id = useId(),
    ref = useRef<HTMLDialogElement>(null),
    { t, toggle } = useApp();
  useEffect(() => {
    const node = ref.current!,
      prev = document.activeElement;
    node.showModal();
    node.querySelector<HTMLElement>("h2")?.focus();
    return () => {
      node.close();
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);
  useEffect(() => {
    ref.current!.scrollTop = 0;
    ref.current!.querySelector("h2")?.focus();
  }, [title]);
  return (
    <dialog
      aria-labelledby={id}
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) close();
      }}
    >
      <header className="flex items-center gap-2">
        <h2 className="flex-1" tabIndex={-1} id={id}>
          {title}
        </h2>
        <Button tone="quiet" onClick={toggle}>
          {t("தமிழ்", "EN")}
        </Button>
        <Button
          tone="quiet"
          aria-label={t("Close", "மூடு")}
          disabled={locked}
          onClick={close}
        >
          <X />
        </Button>
      </header>
      <div className="stack p-5">{children}</div>
    </dialog>
  );
}
export function ErrorText({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { t } = useApp();
  return error ? (
    <div className="error row" role="alert">
      <CircleAlert />
      {problem(error, t)}
      {retry && (
        <Button tone="outline" onClick={retry}>
          <RefreshCw />
          {t("Retry", "மீண்டும் முயலவும்")}
        </Button>
      )}
    </div>
  ) : null;
}
export function Loading() {
  const { t } = useApp(),
    [slow, set] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => set(true), 3500);
    return () => clearTimeout(id);
  }, []);
  return (
    <div role="status" className="skeleton">
      {slow
        ? t(
            "Still loading. Check your connection.",
            "இணைய இணைப்பைச் சரிபார்க்கவும்.",
          )
        : t("Loading…", "ஏற்றுகிறது…")}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="card empty center">
      <CalendarDays />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function Steps({ steps, active }: { steps: string[]; active: number }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li
          key={i}
          className={i <= active ? "reached" : ""}
          aria-current={i === active ? "step" : undefined}
        >
          <span>{i < active ? <Check /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
export function mapUrl(point: Point, directions: boolean) {
  if (
    !Number.isFinite(point.lat) ||
    Math.abs(point.lat) > 90 ||
    !Number.isFinite(point.lng) ||
    Math.abs(point.lng) > 180
  )
    return null;
  const query = new URLSearchParams({ api: "1" });
  query.set(directions ? "destination" : "query", point.lat + "," + point.lng);
  return (
    "https://www.google.com/maps/" +
    (directions ? "dir" : "search") +
    "/?" +
    query
  );
}
export function Directions({ point }: { point: Point }) {
  const { t } = useApp();
  const pin = mapUrl(point, false),
    route = mapUrl(point, true);
  if (!pin || !route)
    return (
      <small>
        {t(
          "Ask the practice for its clinic pin.",
          "மையத்தின் இடத்தைக் கேட்டறியுங்கள்.",
        )}
      </small>
    );
  return (
    <div className="row">
      <a
        className="btn outline"
        target="_blank"
        rel="noopener noreferrer"
        href={pin}
      >
        <MapPin />
        {t("Open in Google Maps", "Google Maps இல் காண்க")}
      </a>
      <a
        className="btn soft"
        target="_blank"
        rel="noopener noreferrer"
        href={route}
      >
        <Navigation />
        {t("Get directions", "வழியைப் பார்க்கவும்")}
      </a>
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="avatar">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
