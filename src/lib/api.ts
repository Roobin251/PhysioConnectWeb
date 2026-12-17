import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Session,
  Match,
  Slots,
  Visit,
  Message,
  Chat,
  Challenge,
  Alert,
  Translate,
} from "./model";
type Reads = {
  me: Session;
  nearby: { profiles: Match[] };
  slots: Slots;
  appointments: { appointments: Visit[]; now: number };
  messages: { messages: Message[] };
  chats: { chats: Chat[] };
  alerts: { alerts: Alert[] };
};
type Results = Reads & {
  login: Challenge;
  register: Challenge;
  recover: Challenge;
  request: { id: string; expires?: number };
} & Record<
    | "logout"
    | "withdraw"
    | "role"
    | "patient"
    | "profile"
    | "schedule"
    | "decision"
    | "report"
    | "review"
    | "send",
    unknown
  >;
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<K extends keyof Results>(
  action: K,
  fields: object = {},
  signal?: AbortSignal,
): Promise<Results[K]> {
  const stop = new AbortController();
  const abort = () => stop.abort();
  signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, 23000);
  try {
    const res = await fetch("/api/care", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Physio-Web": "1" },
      body: JSON.stringify({ ...fields, action }),
      signal: stop.signal,
    });
    const data = await res.json();
    if (!res.ok) {
      if (
        res.status === 401 &&
        !signal?.aborted &&
        !["register", "login", "recover", "logout", "me"].includes(action)
      )
        window.dispatchEvent(new Event("session-ended"));
      throw new Failure(res.status, data.error || "Please try again.");
    }
    return data;
  } catch (e) {
    if (e instanceof Failure) throw e;
    throw new Failure(
      0,
      "Connection interrupted. Check your connection and retry.",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export function problem(e: unknown, t: Translate) {
  const msg = e instanceof Error ? e.message : "";
  if (!navigator.onLine)
    return t(
      "Offline. Reconnect and try again.",
      "இணைய இணைப்பு இல்லை. இணைத்த பிறகு மீண்டும் முயலவும்.",
    );
  if (e instanceof Failure && (!e.status || e.status >= 500))
    return t(
      "Could not reach the service. Check your connection and try again.",
      "சேவையுடன் இணைக்க முடியவில்லை. இணையத்தைச் சரிபார்த்து மீண்டும் முயலவும்.",
    );
  if (/[\u0B80-\u0BFF]/.test(msg)) return msg;
  const match: [RegExp, string][] = [
    [/password|email and/i, "மின்னஞ்சல் மற்றும் கடவுச்சொல்லைச் சரிபார்க்கவும்."],
    [/code|otp/i, "குறியீட்டைச் சரிபார்க்கவும் அல்லது புதிதாகக் கோரவும்."],
    [/already registered/i, "ஏற்கெனவே பதிவு செய்யப்பட்டுள்ளது. உள்நுழையவும்."],
    [/profile changed/i, "விவரங்கள் மாறியுள்ளன. பக்கத்தைப் புதுப்பிக்கவும்."],
    [
      /time unavailable|slot/i,
      "இந்த நேரம் கிடைக்கவில்லை. வேறு நேரத்தைத் தேர்வு செய்யவும்.",
    ],
    [/too many|wait/i, "சிறிது நேரம் கழித்து முயலவும்."],
    [/delete|support|withdraw/i, "கணக்கை நீக்க உதவிக் கோரிக்கை அனுப்பவும்."],
    [/invitation/i, "அழைப்புக் குறியீட்டைச் சரிபார்க்கவும்."],
  ];
  return t(
    msg || "Please try again.",
    match.find(([r]) => r.test(msg))?.[1] ??
      "விவரங்களைச் சரிபார்த்து மீண்டும் முயலவும்.",
  );
}
export function useRead<K extends keyof Reads>(
  action: K,
  payload: object = {},
  enabled = true,
  interval = 0,
) {
  const fields = JSON.stringify(payload),
    key = action + fields;
  const [state, set] = useState<{
    key: string;
    data?: Reads[K];
    error?: unknown;
    loading?: boolean;
  }>({ key: "" });
  const [tick, bump] = useState(0);
  const refresh = useCallback(() => bump((x) => x + 1), []);
  useEffect(() => {
    if (!enabled) {
      set({ key: "" });
      return;
    }
    const stop = new AbortController();
    const timer = setTimeout(() => {
      set((old) => ({
        key,
        data: old.key === key ? old.data : undefined,
        loading: true,
      }));
      api(action, JSON.parse(fields), stop.signal).then(
        (data) => {
          if (!stop.signal.aborted) set({ key, data });
        },
        (error) => {
          if (!stop.signal.aborted)
            set((old) => ({
              key,
              data: old.key === key ? old.data : undefined,
              error,
            }));
        },
      );
    }, 0);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [key, fields, action, enabled, tick]);
  useEffect(() => {
    if (!interval || !enabled) return;
    const wake = () => {
      if (!document.hidden) refresh();
    };
    const id = setInterval(wake, interval);
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [interval, enabled, refresh]);
  const current = enabled && state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: enabled && (!current || state.loading),
    refresh,
  };
}
export function useTask() {
  const [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setError(undefined);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}
