import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";
import { useApp } from "../app/context";
import { mountMap } from "../lib/map";
import type { Point, Match } from "../lib/model";
import { inRange } from "../lib/core";
import { Button } from "./ui";
import "../lib/map.css";
const none: Match[] = [];
export default function Map({
  point,
  onMove,
  items = none,
  select,
  radiusKm,
  pick = true,
}: {
  point: Point;
  onMove: (p: Point) => void;
  items?: Match[];
  select?: (id: string) => void;
  radiusKm?: number;
  pick?: boolean;
}) {
  const { t } = useApp(),
    container = useRef<HTMLDivElement>(null),
    map = useRef<ReturnType<typeof mountMap> | null>(null);
  const handlers = useRef({ onMove, select });
  useEffect(() => {
    handlers.current = { onMove, select };
  });
  useEffect(() => {
    const widget = mountMap(container.current!, {
      center: point,
      points: items,
      radiusKm,
      pick,
      translate: t,
      onMove: (p) => handlers.current.onMove(p),
      onSelect: (id) => handlers.current.select?.(id),
    });
    map.current = widget;
    return () => {
      widget.destroy();
      map.current = null;
    };
  }, [pick, radiusKm]);
  useEffect(() => map.current?.update(point, items, t), [point, items, t]);
  return (
    <div className="stack gap-2">
      <div ref={container} className={"map " + (pick ? "picker" : "")} />
      <small>
        {t(
          "Drag, tap or use arrow keys to set the pin.",
          "இடத்தை மாற்ற இழுக்கவும், தொடவும் அல்லது அம்பு விசைகளைப் பயன்படுத்தவும்.",
        )}{" "}
        {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
      </small>
    </div>
  );
}
export function Locator({ use }: { use: (p: Point) => void }) {
  const { t } = useApp(),
    [busy, set] = useState(false),
    [message, show] = useState(""),
    stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);
  function locate() {
    if (!navigator.geolocation) {
      show("fail");
      return;
    }
    set(true);
    show("");
    let best: GeolocationCoordinates | undefined,
      done = false;
    const finish = (err = "") => {
      if (done) return;
      stop.current();
      set(false);
      if (err === "denied" || !best || best.accuracy > 500)
        return show(err || "fail");
      const point = { lat: best.latitude, lng: best.longitude };
      if (!inRange(point)) return show("fail");
      show("");
      use(point);
    };
    const timer = setTimeout(() => finish(), 18000);
    const id = navigator.geolocation.watchPosition(
      (p) => {
        if (
          done ||
          p.timestamp < Date.now() - 20000 ||
          !Number.isFinite(p.coords.accuracy) ||
          p.coords.accuracy <= 0
        )
          return;
        if (!best || p.coords.accuracy < best.accuracy) best = p.coords;
        if (best.accuracy <= 40) finish();
      },
      (err) => {
        if (err.code === 1) finish("denied");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 17000 },
    );
    stop.current = () => {
      done = true;
      clearTimeout(timer);
      navigator.geolocation.clearWatch(id);
    };
  }
  return (
    <div>
      <Button
        tone="quiet"
        onClick={() => (busy ? (stop.current(), set(false)) : locate())}
      >
        <LocateFixed />
        {busy
          ? t("Cancel locating", "தேடலை நிறுத்து")
          : t("Use my location", "என் இருப்பிடம்")}
      </Button>
      {message && (
        <p className="hint" role="status">
          {t(
            "Precise location unavailable. Move the pin or choose an area manually.",
            "இருப்பிடம் கிடைக்கவில்லை. வரைபடத்தில் இடத்தைத் தேர்வு செய்யவும்.",
          )}
        </p>
      )}
    </div>
  );
}
