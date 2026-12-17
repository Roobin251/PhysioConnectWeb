import { useEffect, useState } from "react";
import { LogOut, ShieldCheck, UserRound, Stethoscope } from "lucide-react";
import { useApp } from "../app/context";
import { api, useTask } from "../lib/api";
import { Button, Field, Modal, ErrorText, Next } from "../components/ui";
import type { Challenge, Role } from "../lib/model";
export function Auth({ join, close }: { join: boolean; close: () => void }) {
  const { t, reload } = useApp();
  const [kind, change] = useState<"login" | "register" | "recover">(
    join ? "register" : "login",
  );
  const [updated, markUpdated] = useState(false);
  const [values, set] = useState({
    fullName: "",
    email: "",
    password: "",
    invite: "",
  });
  const [challenge, verify] = useState<Challenge>(),
    [seconds, count] = useState(0),
    [otp, code] = useState(""),
    [confirm, repeat] = useState("");
  const { busy, error, run, setError } = useTask();
  const register = kind === "register",
    reset = kind === "recover";
  useEffect(() => {
    if (!challenge) return;
    const id = setInterval(() => count((n) => Math.max(n - 1, 0)), 1000);
    return () => clearInterval(id);
  }, [challenge]);
  function switchTo(next: typeof kind) {
    change(next);
    verify(undefined);
    code("");
    repeat("");
    setError(undefined);
    set({ ...values, password: "", invite: "" });
  }
  function submit(resend = false) {
    void run(async () => {
      if (reset && challenge && !resend && confirm !== values.password)
        throw Error(t("Passwords must match.", "கடவுச்சொற்கள் பொருந்தவில்லை."));
      const result = await api(kind, {
        email: values.email.trim(),
        ...(register
          ? { fullName: values.fullName, invite: values.invite }
          : {}),
        ...(!reset || (challenge && !resend)
          ? { password: values.password }
          : {}),
        otpCapable: true,
        resetByEmail: reset,
        ...(challenge && !resend
          ? { challengeId: challenge.challengeId, otp }
          : {}),
      });
      if (result.otpRequired) {
        verify(result);
        code("");
        count(result.resendAfter || 60);
        return;
      }
      if (reset) {
        if (!result.passwordReset) throw Error("Please request another code.");
        switchTo("login");
        markUpdated(true);
        return;
      }
      await reload();
    });
  }
  const title = challenge
    ? t("Verify your email", "மின்னஞ்சலை உறுதிப்படுத்தவும்")
    : reset
      ? t("Reset password", "கடவுச்சொல்லை மாற்று")
      : register
        ? t("Create account", "கணக்கை உருவாக்கு")
        : t("Sign in", "உள்நுழைய");
  const field = (k: keyof typeof values) => ({
    value: values[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      set({ ...values, [k]: e.target.value }),
  });
  return (
    <Modal title={title} close={close} locked={busy}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {updated && kind === "login" && (
          <p className="success" role="status">
            {t(
              "Password updated. Sign in again.",
              "கடவுச்சொல் மாறியது. மீண்டும் உள்நுழையவும்.",
            )}
          </p>
        )}
        {challenge ? (
          <>
            <p>
              {t(
                "Enter the six-digit code sent to",
                "ஆறு இலக்கக் குறியீடு அனுப்பப்பட்ட முகவரி",
              )}{" "}
              <strong>{values.email}</strong>.{" "}
              {t("Valid for 5 minutes.", "5 நிமிடங்கள் செல்லும்.")}
            </p>
            <Field label={t("Email code", "மின்னஞ்சல் குறியீடு")}>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => code(e.target.value)}
              />
            </Field>
          </>
        ) : (
          <>
            <p>
              {reset
                ? t(
                    "Use your account email to get a one-time code.",
                    "உங்கள் மின்னஞ்சலுக்கு ஒரு முறை பயன்படுத்தும் குறியீடு அனுப்பப்படும்.",
                  )
                : register
                  ? t(
                      "Choose patient or practitioner after email verification.",
                      "மின்னஞ்சலை உறுதிப்படுத்திய பிறகு நோயாளி அல்லது நிபுணரைத் தேர்வு செய்யவும்.",
                    )
                  : t(
                      "Use the same account as the Android app.",
                      "ஆண்ட்ராய்டு செயலியில் பயன்படுத்தும் கணக்கில் உள்நுழையவும்.",
                    )}
            </p>
            {register && (
              <Field label={t("Full name", "முழுப் பெயர்")}>
                <input
                  required
                  autoComplete="name"
                  maxLength={120}
                  {...field("fullName")}
                />
              </Field>
            )}
            <Field label={t("Email", "மின்னஞ்சல்")}>
              <input
                required
                type="email"
                autoComplete="email"
                maxLength={254}
                {...field("email")}
              />
            </Field>
          </>
        )}
        {((!challenge && !reset) || (challenge && reset)) && (
          <Field
            label={
              reset
                ? t("New password", "புதிய கடவுச்சொல்")
                : t("Password", "கடவுச்சொல்")
            }
            hint={
              kind !== "login"
                ? t("At least 10 characters", "குறைந்தது 10 எழுத்துகள்")
                : undefined
            }
          >
            <input
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete={
                kind === "login" ? "current-password" : "new-password"
              }
              {...field("password")}
            />
          </Field>
        )}
        {challenge && reset && (
          <Field label={t("Confirm password", "கடவுச்சொல்லை மீண்டும் உள்ளிடவும்")}>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => repeat(e.target.value)}
            />
          </Field>
        )}
        {register && !challenge && (
          <details>
            <summary>{t("Have an invitation?", "அழைப்பு உள்ளதா?")}</summary>
            <Field label={t("Invitation code", "அழைப்புக் குறியீடு")}>
              <input {...field("invite")} />
            </Field>
          </details>
        )}
        <ErrorText error={error} />
        <Next type="submit" disabled={busy}>
          {challenge
            ? t("Verify code", "உறுதி செய்யவும்")
            : reset
              ? t("Send reset code", "குறியீட்டை அனுப்பு")
              : title}
        </Next>
        <div className="row justify-between">
          {challenge ? (
            <>
              <Button
                tone="quiet"
                disabled={busy || seconds > 0}
                onClick={() => submit(true)}
              >
                {t("Resend code", "மீண்டும் அனுப்பு")} {seconds || ""}
              </Button>
              <Button
                tone="quiet"
                disabled={busy}
                onClick={() => switchTo(kind)}
              >
                {t("Start again", "மீண்டும் தொடங்கு")}
              </Button>
            </>
          ) : kind === "login" ? (
            <>
              <Button tone="quiet" onClick={() => switchTo("register")}>
                {t("Create account", "கணக்கை உருவாக்கு")}
              </Button>
              <Button tone="quiet" onClick={() => switchTo("recover")}>
                {t("Forgot password?", "கடவுச்சொல் மறந்ததா?")}
              </Button>
            </>
          ) : (
            <Button tone="quiet" onClick={() => switchTo("login")}>
              {t("Back to sign in", "உள்நுழைவுக்குத் திரும்பு")}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
export function RolePicker() {
  const { t, reload } = useApp(),
    [role, set] = useState<Role>(""),
    task = useTask();
  return (
    <section className="card stack narrow">
      <h1>
        {t(
          "How will you use PhysioConnect?",
          "PhysioConnect ஐ எப்படிப் பயன்படுத்துவீர்கள்?",
        )}
      </h1>
      <p>
        {t(
          "Your choice sets the role for this account. It cannot be changed later.",
          "இந்தக் கணக்கின் வகையைப் பிறகு மாற்ற முடியாது.",
        )}
      </p>
      <Button
        tone={role === "patient" ? "soft" : "outline"}
        aria-pressed={role === "patient"}
        onClick={() => set("patient")}
      >
        <UserRound />
        {t("Patient · Find care", "நோயாளி · சிகிச்சை தேட")}
      </Button>
      <Button
        tone={role === "therapist" ? "soft" : "outline"}
        aria-pressed={role === "therapist"}
        onClick={() => set("therapist")}
      >
        <Stethoscope />
        {t("Practitioner · Offer care", "நிபுணர் · சிகிச்சை வழங்க")}
      </Button>
      <ErrorText error={task.error} />
      <Next
        disabled={!role || task.busy}
        onClick={() =>
          task.run(async () => {
            await api("role", { role });
            await reload();
          })
        }
      >
        {t("Confirm role", "வகையை உறுதி செய்")}
      </Next>
      <SignOut />
    </section>
  );
}
export function SignOut() {
  const { exit, t, notice } = useApp(),
    task = useTask();
  return (
    <>
      <Button
        tone="outline"
        disabled={task.busy}
        onClick={() =>
          task.run(async () => {
            try {
              await api("logout");
              exit();
            } catch {
              exit();
              notice(
                t(
                  "Session may still be active. Reconnect and sign out again.",
                  "இணையத்தில் இணைந்து மீண்டும் வெளியேறவும்.",
                ),
              );
            }
          })
        }
      >
        <LogOut />
        {t("Sign out", "வெளியேறு")}
      </Button>
    </>
  );
}
export function Patient({ setup }: { setup: boolean }) {
  const { session, t, reload, notice, go } = useApp(),
    u = session!.me,
    task = useTask();
  return (
    <div className="stack narrow">
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          void task.run(async () => {
            if (
              fields.contact === "Phone" &&
              !String(fields.phone || "").trim()
            )
              throw Error(
                t(
                  "Add a phone number or choose in-app messages.",
                  "தொலைபேசி எண்ணைச் சேர்க்கவும் அல்லது செய்திகளைத் தேர்வு செய்யவும்.",
                ),
              );
            await api("patient", fields);
            await reload();
            notice(t("Details saved", "விவரங்கள் சேமிக்கப்பட்டன"));
            if (setup) go("explore", true);
          });
        }}
      >
        <h1>
          {setup
            ? t("Tell us about yourself", "உங்கள் விவரங்கள்")
            : t("Your profile", "உங்கள் சுயவிவரம்")}
        </h1>
        <p>
          {t(
            "Your practitioner sees your name when you request a visit. Add an address now only if you want it saved for later.",
            "சந்திப்பைக் கோரும்போது நிபுணர் உங்கள் பெயரைப் பார்ப்பார். விருப்பப்பட்டால் மட்டும் முகவரியைச் சேமிக்கவும்.",
          )}
        </p>
        <Field label={t("Full name", "முழுப் பெயர்")}>
          <input
            name="fullName"
            defaultValue={u.fullName}
            required
            pattern=".*\S.*"
            maxLength={120}
            autoComplete="name"
          />
        </Field>
        <Field label={t("Phone (optional)", "தொலைபேசி (விருப்பம்)")}>
          <input
            type="tel"
            name="phone"
            defaultValue={u.phone}
            maxLength={30}
          />
        </Field>
        <Field
          label={t("Home visit address (optional)", "வீட்டு முகவரி (விருப்பம்)")}
        >
          <textarea name="address" defaultValue={u.address} maxLength={500} />
        </Field>
        {session?.settings.profileExtras && (
          <>
            <Field
              label={t("Preferred contact", "தொடர்பு விருப்பம்")}
              hint={t(
                "Phone requires a saved number. You choose whether to share it at booking.",
                "தொலைபேசி எண் தேவை. பதிவின்போது பகிர்வதைத் தேர்வு செய்யலாம்.",
              )}
            >
              <select name="contact" defaultValue={u.contact || "Chat"}>
                <option value="Chat">
                  {t("In-app messages", "செயலியில் செய்தி")}
                </option>
                <option value="Phone">{t("Phone", "தொலைபேசி")}</option>
              </select>
            </Field>
            <Field
              label={t("Access needs (optional)", "அணுகல் தேவைகள் (விருப்பம்)")}
              hint={t(
                "For example, step-free access. Share only when you choose during booking.",
                "உதாரணம், படியில்லா நுழைவு. சந்திப்பின்போது விருப்பப்பட்டால் பகிரலாம்.",
              )}
            >
              <textarea
                name="accessNeeds"
                maxLength={300}
                defaultValue={u.accessNeeds}
              />
            </Field>
          </>
        )}
        <ErrorText error={task.error} />
        <Next type="submit" disabled={task.busy}>
          {setup
            ? t("Save and explore", "சேமித்துத் தேடு")
            : t("Save details", "சேமிக்கவும்")}
        </Next>
      </form>
      <AccountTools />
    </div>
  );
}
export function AccountTools() {
  const { t, exit, help, toggle, session } = useApp(),
    [open, set] = useState(false),
    task = useTask();
  return (
    <div className="card stack">
      <h2>{t("Account", "கணக்கு")}</h2>
      <div className="row">
        <Button tone="soft" onClick={toggle}>
          {t("Language · தமிழ்", "மொழி · English")}
        </Button>
        <Button tone="quiet" onClick={help}>
          <ShieldCheck />
          {t("Help & privacy", "உதவியும் தனியுரிமையும்")}
        </Button>
      </div>
      <div className="row justify-between">
        <SignOut />
        {session?.me.role && (
          <Button tone="quiet" onClick={() => set(true)}>
            {t("Delete unused account", "பயன்படுத்தாத கணக்கை நீக்கு")}
          </Button>
        )}
      </div>
      {open && (
        <Modal
          title={t("Delete account", "கணக்கை நீக்கு")}
          close={() => set(false)}
          locked={task.busy}
        >
          <p>
            {t(
              "Permanent. Only accounts without visits or credentials can be removed automatically. Otherwise request help for manual review.",
              "சந்திப்புகள் அல்லது சான்றுகள் இல்லாத கணக்கை மட்டுமே நிரந்தரமாக நீக்கலாம். பிற கணக்குகளுக்கு உதவி கோரவும்.",
            )}
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const password = new FormData(e.currentTarget).get("password");
              void task.run(async () => {
                await api("withdraw", { password });
                exit();
              });
            }}
          >
            <Field label={t("Current password", "தற்போதைய கடவுச்சொல்")}>
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </Field>
            <ErrorText error={task.error} />
            <Button tone="danger" type="submit" disabled={task.busy}>
              {t("Delete permanently", "நிரந்தரமாக நீக்கு")}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Help({ close }: { close: () => void }) {
  const { t, session } = useApp(),
    task = useTask(),
    [sent, set] = useState(false);
  return (
    <Modal title={t("Help & privacy", "உதவியும் தனியுரிமையும்")} close={close}>
      <p>
        {t(
          "For a password reset, choose Forgot password at sign-in. We send a code to your verified email.",
          "உள்நுழைவில் கடவுச்சொல் மறந்ததா என்பதைத் தேர்வு செய்யவும். உங்கள் மின்னஞ்சலுக்குக் குறியீடு அனுப்பப்படும்.",
        )}
      </p>
      <p>
        {t(
          "Location is optional. PhysioConnect receives your search coordinates. OpenStreetMap receives the map area you view. Opening a pin or directions in Google Maps shares the destination coordinates with Google.",
          "இருப்பிடம் விருப்பமானது. தேடும் இடம் PhysioConnect உடனும் வரைபடப் பகுதி OpenStreetMap உடனும் பகிரப்படும். Google Maps இல் இடம் அல்லது வழியைத் திறக்கும்போது சேருமிடத்தின் இருப்பிடம் Google உடன் பகிரப்படும்.",
        )}
      </p>
      <p>
        {t(
          "For home visits, your practitioner can see your address and pin from confirmation until the visit ends or is cancelled. They can open that pin in Google Maps for directions.",
          "வீட்டு வருகை உறுதியானதிலிருந்து சந்திப்பு முடியும் அல்லது ரத்தாகும் வரை உங்கள் முகவரியையும் இருப்பிடத்தையும் நிபுணர் பார்க்கலாம். வழியை அறிய அவர் Google Maps இல் அந்த இடத்தைத் திறக்கலாம்.",
        )}
      </p>
      {session?.me.role &&
        (sent ? (
          <p role="status">
            {t("Support request sent", "உதவிக் கோரிக்கை அனுப்பப்பட்டது")}
          </p>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const text = new FormData(e.currentTarget).get("text");
              void task.run(async () => {
                await api("report", { id: session.me.id, text });
                set(true);
              });
            }}
          >
            <Field
              label={t(
                "Request help from the review team. Leave out medical records.",
                "குழுவிடம் உதவி கேட்கவும். மருத்துவப் பதிவுகளைச் சேர்க்க வேண்டாம்.",
              )}
            >
              <textarea name="text" required maxLength={1000} />
            </Field>
            <ErrorText error={task.error} />
            <Button type="submit" disabled={task.busy}>
              {t("Send request", "கோரிக்கை அனுப்பு")}
            </Button>
          </form>
        ))}
    </Modal>
  );
}
