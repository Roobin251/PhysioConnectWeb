import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, ChevronRight, Send } from "lucide-react";
import { useApp } from "../app/context";
import { Avatar, Button, Empty, ErrorText, Loading } from "../components/ui";
import { api, useRead, useTask } from "../lib/api";
import type { Message } from "../lib/model";
export function Messages({ id }: { id?: string }) {
  const { t, session, date, go, visits } = useApp(),
    chats = useRead("chats", {}, true, 15000);
  const who = session?.me.role === "patient" ? "therapistName" : "patientName",
    chat = chats.data?.chats.find((c) => c.id === id);
  const thread = useRead("messages", { id }, !!chat, 9000),
    [old, add] = useState<Message[]>([]),
    [more, set] = useState(true),
    [draft, type] = useState(""),
    task = useTask(),
    retry = useRef({ text: "", id: "" });
  const messages = [
    ...new Map(
      [...old, ...(thread.data?.messages || [])].map((m) => [m.id, m]),
    ).values(),
  ];
  const visit = visits.find((x) => x.chatId === id);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages.at(-1)?.id]);
  return (
    <div className="stack narrow">
      <h1>{t("Messages", "செய்திகள்")}</h1>
      <ErrorText error={chats.error} retry={chats.refresh} />
      {!chats.data && chats.loading && <Loading />}
      {id ? (
        <>
          <Button
            tone="quiet"
            className="self-start"
            onClick={() => go("messages")}
          >
            <ArrowLeft />
            {t("Inbox", "பெறப்பட்டவை")}
          </Button>
          {!chat ? (
            chats.data && (
              <Empty title={t("Conversation unavailable", "உரையாடல் இல்லை")} />
            )
          ) : (
            <section className="card stack">
              <h2>{chat[who]}</h2>
              {visit && (
                <button className="summary" onClick={() => go("visits")}>
                  {visit.service.name} · {date(visit.start)}
                </button>
              )}
              <small>
                {t(
                  "Keep medical records and identity documents out of chat.",
                  "மருத்துவப் பதிவுகளையும் அடையாள ஆவணங்களையும் இங்கே பகிர வேண்டாம்.",
                )}
              </small>
              <ErrorText error={thread.error} retry={thread.refresh} />
              {thread.loading && !thread.data && <Loading />}
              <div className="thread stack" role="log" ref={ref}>
                {more && messages.length >= 60 && (
                  <Button
                    tone="quiet"
                    onClick={() =>
                      task.run(async () => {
                        const r = await api("messages", {
                          id,
                          before: messages[0].created,
                        });
                        add([...r.messages, ...messages]);
                        set(r.messages.length === 60);
                      })
                    }
                  >
                    {t("Earlier messages", "பழைய செய்திகள்")}
                  </Button>
                )}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.sender === session?.me.id ? "mine bubble" : "bubble"
                    }
                  >
                    {m.text}
                    <small>
                      {date(m.created)}{" "}
                      {m.sender === session?.me.id &&
                        (m.read
                          ? t("Read", "படிக்கப்பட்டது")
                          : t("Sent", "அனுப்பப்பட்டது"))}
                    </small>
                  </div>
                ))}
              </div>
              <ErrorText error={task.error} />
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  void task.run(async () => {
                    if (draft !== retry.current.text)
                      retry.current = { text: draft, id: crypto.randomUUID() };
                    await api("send", {
                      id,
                      text: draft,
                      requestId: retry.current.id,
                    });
                    retry.current.text = "";
                    type((s) => (s === draft ? "" : s));
                    thread.refresh();
                    chats.refresh();
                  });
                }}
              >
                <input
                  aria-label={t("Message", "செய்தி")}
                  placeholder={t("Write a message", "செய்தி எழுதுங்கள்")}
                  required
                  value={draft}
                  maxLength={2000}
                  onChange={(e) => type(e.target.value)}
                />
                <Button
                  type="submit"
                  aria-label={t("Send", "அனுப்பு")}
                  disabled={!draft.trim() || task.busy}
                >
                  <Send />
                </Button>
              </form>
            </section>
          )}
        </>
      ) : chats.data?.chats.length === 0 ? (
        <Empty title={t("No conversations yet", "உரையாடல்கள் இல்லை")}>
          <p>
            {t(
              "Request a visit to start a conversation.",
              "சந்திப்பைக் கோரிய பின் உரையாடலாம்.",
            )}
          </p>
        </Empty>
      ) : (
        chats.data?.chats.map((c) => (
          <button
            key={c.id}
            className="card row text-left"
            onClick={() => go("messages/" + c.id)}
          >
            <Avatar name={c[who]} />
            <span className="flex-1">
              <strong>{c[who]}</strong>
              <small>{date(c.updated)}</small>
            </span>
            <ChevronRight />
          </button>
        ))
      )}
    </div>
  );
}
export function Alerts() {
  const { t, date } = useApp();
  const list = useRead("alerts", { markRead: true }, true, 30000);
  const [allowed, set] = useState(false);
  return (
    <div className="stack narrow">
      <h1>{t("Notifications", "அறிவிப்புகள்")}</h1>
      <p>
        {t(
          "Browser reminders only work while this tab is open.",
          "இந்தத் தாவல் திறந்திருக்கும்போது மட்டும் நினைவூட்டல்கள் வரும்.",
        )}
      </p>
      {"Notification" in window && (
        <Button
          tone="outline"
          onClick={async () => {
            const ok =
              !allowed &&
              (await Notification.requestPermission()) === "granted";
            set(ok);
            window.dispatchEvent(new CustomEvent("reminders", { detail: ok }));
          }}
        >
          <Bell />
          {allowed
            ? t("Disable reminders", "நினைவூட்டல்களை நிறுத்து")
            : t("Enable reminders", "நினைவூட்டல்களை இயக்கு")}
        </Button>
      )}
      <ErrorText error={list.error} retry={list.refresh} />
      {!list.data && list.loading && <Loading />}
      {list.data?.alerts.length === 0 && (
        <Empty title={t("No alerts yet", "அறிவிப்புகள் இல்லை")} />
      )}
      {list.data?.alerts.map((a) => (
        <div key={a.id} className="card">
          {t(
            a.text,
            /confirmed/.test(a.text)
              ? "சந்திப்பு உறுதி செய்யப்பட்டது."
              : /declined/.test(a.text)
                ? "கோரிக்கை மறுக்கப்பட்டது."
                : /expired/.test(a.text)
                  ? "கோரிக்கை காலாவதியானது."
                  : /cancelled/.test(a.text)
                    ? "சந்திப்பு ரத்து செய்யப்பட்டது."
                    : /message/.test(a.text)
                      ? "புதிய செய்தி வந்துள்ளது."
                      : /hour/.test(a.text)
                        ? "ஒரு மணிநேரத்திற்குள் சந்திப்பு உள்ளது."
                        : /profile/.test(a.text)
                          ? "சுயவிவர ஆய்வு முடிந்தது."
                          : /requested/.test(a.text)
                            ? "புதிய சந்திப்புக் கோரிக்கை வந்துள்ளது."
                            : "சந்திப்பு நிலை மாறியுள்ளது.",
          )}
          <small>{date(a.created)}</small>
        </div>
      ))}
    </div>
  );
}
