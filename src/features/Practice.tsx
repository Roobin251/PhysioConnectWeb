import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, ChevronLeft, FileCheck2 } from "lucide-react";
import { useApp } from "../app/context";
import { Button, Next, Field, ErrorText, Steps } from "../components/ui";
import Map, { Locator } from "../components/Map";
import { api, useTask } from "../lib/api";
import { cities, salemArea, money } from "../lib/core";
import { modes, type Service, type Point } from "../lib/model";
import { AccountTools } from "./Account";
import { Visibility } from "./Visits";

async function proofFile(file: File) {
  if (!["image/png", "image/jpeg", "application/pdf"].includes(file.type))
    throw Error("Choose JPEG, PNG or PDF.");
  let blob: Blob = file;
  if (
    file.size > 650000 &&
    file.type.startsWith("image/") &&
    file.size < 12000000
  ) {
    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
    canvas.width = Math.floor(image.width * scale);
    canvas.height = Math.floor(image.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Choose a smaller file."))),
        "image/jpeg",
        0.86,
      ),
    );
  }
  if (blob.size > 650000) throw Error("Choose a file up to 650 KB.");
  return await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("Choose another file."));
    r.readAsDataURL(blob);
  });
}
const fresh = (): Service => ({
  id: crypto.randomUUID(),
  mode: "Clinic",
  price: 0,
  duration: 30,
  name: "",
  description: "",
});
export function Practice({ clinic = false }: { clinic?: boolean }) {
  const { t, session, mode, reload, notice, go } = useApp(),
    p = session!.profile;
  const [step, jump] = useState(clinic ? 1 : 0),
    [point, pin] = useState<Point>(
      p ? { lat: p.lat, lng: p.lng } : cities.Salem,
    );
  const [draft, set] = useState(() => ({
    fullName: p?.fullName || session!.me.fullName,
    qualifications: p?.qualifications || "",
    registration: p?.registration || "",
    institution: p?.institution || "",
    authority: p?.authority || "",
    jurisdiction: p?.jurisdiction || "",
    experience: String(p?.experience ?? ""),
    specializations: p?.specializations || "",
    languages: p?.languages || [],
    bio: p?.bio || "",
    clinicName: p?.clinicName || "",
    clinicAddress: p?.clinicAddress || "",
    radius: String(p?.radius ?? 10),
  }));
  const [services, edit] = useState<Service[]>(() => p?.services || [fresh()]);
  const [proof, attach] = useState(""),
    fileTask = useTask(),
    task = useTask(),
    [approved, confirm] = useState(false);
  const [readable, legible] = useState(false),
    [invalid, mark] = useState(false),
    version = useRef(0);
  useEffect(() => {
    if (clinic) jump(1);
  }, [clinic]);
  const steps = [
    t("Credentials", "சான்றுகள்"),
    t("Practice", "மையம்"),
    t("Services", "சேவைகள்"),
    t("Hours", "நேரம்"),
  ];
  const names = {
    institution: t(
      "Training institution (private)",
      "கல்வி நிறுவனம் (தனிப்பட்டது)",
    ),
    authority: t("Registration authority (private)", "பதிவு ஆணையம் (தனிப்பட்டது)"),
    jurisdiction: t(
      "Registration state or region (private)",
      "பதிவுப் பகுதி (தனிப்பட்டது)",
    ),
    fullName: t("Professional name", "நிபுணர் பெயர்"),
    qualifications: t("Qualifications", "கல்வித் தகுதி"),
    registration: t("Registration number (private)", "பதிவு எண் (தனிப்பட்டது)"),
    experience: t("Years of experience", "அனுபவம் (ஆண்டுகள்)"),
    specializations: t("Specialties", "சிறப்புகள்"),
    bio: t("About your practice", "மையத்தைப் பற்றி"),
    clinicName: t("Clinic name", "மையத்தின் பெயர்"),
    clinicAddress: t("Public clinic address", "பொது மைய முகவரி"),
    radius: t("Home coverage in km", "வீட்டு வருகை எல்லை (கி.மீ.)"),
  };
  const field = (k: keyof typeof names) => {
    const props = {
      value: draft[k],
      required:
        !p ||
        !["institution", "authority", "jurisdiction"].includes(k) ||
        Boolean(p[k as "institution" | "authority" | "jurisdiction"]),
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => set({ ...draft, [k]: e.target.value }),
      maxLength:
        (
          {
            qualifications: 500,
            registration: 150,
            bio: 1500,
            specializations: 300,
            clinicAddress: 500,
          } as Partial<Record<string, number>>
        )[k] || 120,
    };
    return (
      <Field label={names[k]}>
        {k === "bio" || k === "clinicAddress" ? (
          <textarea {...props} />
        ) : k === "experience" || k === "radius" ? (
          <input
            {...props}
            type="number"
            min={0}
            max={k === "radius" ? 100 : 80}
          />
        ) : (
          <input {...props} />
        )}
      </Field>
    );
  };
  const update = (id: string, o: Partial<Service>) =>
    edit(services.map((s) => (s.id === id ? { ...s, ...o } : s)));
  const oldOutside = p && p.lat === point.lat && p.lng === point.lng;
  const out = !salemArea(point) && !oldOutside;
  const coverage =
    services.some((s) => s.mode === "Home") && !Number(draft.radius);
  const advance = (n: number) => {
    jump(n);
    mark(false);
    window.scrollTo(0, 0);
  };
  return (
    <div className="columns">
      <section className="stack">
        <h1>
          {p
            ? t("Your practice", "உங்கள் மையம்")
            : t("Set up your practice", "மையத்தைப் பதிவு செய்யவும்")}
        </h1>
        <Steps steps={steps} active={step} />
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              (step === 0 &&
                ((!p?.hasProof && !proof) || (!!proof && !readable))) ||
              (step === 1 && out) ||
              (step === 2 && coverage)
            ) {
              mark(true);
              return;
            }
            if (step < 2) {
              advance(step + 1);
              return;
            }
            void task.run(async () => {
              await api("profile", {
                ...draft,
                ...point,
                radius: Number(draft.radius),
                experience: Number(draft.experience),
                services,
                revision: p?.revision ?? 0,
                ...(proof ? { proof: proof.split(",")[1] } : {}),
              });
              await reload();
              notice(
                t(
                  "Practice saved. Check your hours.",
                  "விவரங்கள் சேமிக்கப்பட்டன. நேரத்தைச் சரிபார்க்கவும்.",
                ),
              );
              go("hours");
            });
          }}
        >
          {step === 0 && (
            <>
              <h2>{steps[0]}</h2>
              <p>
                {t(
                  "Only reviewers can open your proof. Changes to your professional details or proof require another review.",
                  "சான்றை ஆய்வாளர்கள் மட்டுமே பார்க்கலாம். தொழில் விவரங்கள் அல்லது சான்றை மாற்றினால் மீண்டும் ஆய்வு தேவை.",
                )}
              </p>
              {field("fullName")}
              {field("qualifications")}
              {session?.settings.profileExtras && (
                <>
                  {field("institution")}
                  {field("authority")}
                  {field("jurisdiction")}
                </>
              )}
              {field("registration")}
              {field("experience")}
              {field("specializations")}
              <Field
                label={
                  p?.hasProof
                    ? t("Replace proof (optional)", "சான்றை மாற்று (விருப்பம்)")
                    : t("Private proof", "தனிப்பட்ட சான்று")
                }
                hint={t(
                  "PDF, JPEG or PNG · 650 KB. Larger images are resized on this device.",
                  "PDF, JPEG அல்லது PNG · 650 KB. பெரிய படங்கள் இச்சாதனத்தில் சுருக்கப்படும்.",
                )}
              >
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  disabled={fileTask.busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0],
                      v = ++version.current;
                    attach("");
                    legible(false);
                    fileTask.setError(undefined);
                    if (file)
                      void fileTask.run(async () => {
                        const url = await proofFile(file);
                        if (v === version.current) attach(url);
                      });
                  }}
                />
              </Field>
              <ErrorText error={fileTask.error} />
              {proof && (
                <>
                  {proof.startsWith("data:image/") && (
                    <img
                      alt={t("Private preview", "தனிப்பட்ட முன்னோட்டம்")}
                      src={proof}
                      className="max-h-80 object-contain"
                    />
                  )}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={readable}
                      onChange={(e) => legible(e.target.checked)}
                    />
                    {t(
                      "I checked that the document is legible.",
                      "சான்றைத் தெளிவாகப் படிக்க முடிகிறது.",
                    )}
                  </label>
                </>
              )}
              {invalid && (
                <p role="alert" className="error">
                  {t(
                    "Attach and check your proof.",
                    "சான்றைச் சேர்த்துச் சரிபார்க்கவும்.",
                  )}
                </p>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <h2>{steps[1]}</h2>
              {field("bio")}
              {field("clinicName")}
              <p>
                {t(
                  "Use a public practice location. Never enter a private residence.",
                  "பொது மையத்தை மட்டும் குறிக்கவும். வீட்டு முகவரியைச் சேர்க்காதீர்கள்.",
                )}
              </p>
              {field("clinicAddress")}
              <Locator
                use={(x) => {
                  pin(x);
                  confirm(false);
                }}
              />
              <Map
                point={point}
                onMove={(x) => {
                  pin(x);
                  confirm(false);
                }}
              />
              {out && (
                <p className="error">
                  {t(
                    "Choose a public clinic inside the 30 km Salem pilot.",
                    "சேலத்திலிருந்து 30 கி.மீ.க்குள் உள்ள மையத்தைத் தேர்வு செய்யவும்.",
                  )}
                </p>
              )}
              {field("radius")}
              {session?.settings.languageList && (
                <fieldset>
                  <legend>{t("Languages", "மொழிகள்")}</legend>
                  <div className="row">
                    {["Tamil", "English", "Hindi"].map((l) => (
                      <label className="check" key={l}>
                        <input
                          type="checkbox"
                          checked={draft.languages.includes(l)}
                          onChange={(e) =>
                            set({
                              ...draft,
                              languages: e.target.checked
                                ? [...draft.languages, l]
                                : draft.languages.filter((x) => x !== l),
                            })
                          }
                        />
                        {l === "Tamil" ? "தமிழ்" : l}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="check">
                <input
                  type="checkbox"
                  required
                  checked={approved}
                  onChange={(e) => confirm(e.target.checked)}
                />
                {t(
                  "I confirm the clinic pin and consent to listing these practice details.",
                  "மையத்தின் இடத்தை உறுதிசெய்து விவரங்களைப் பட்டியலிட அனுமதிக்கிறேன்.",
                )}
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <h2>{steps[2]}</h2>
              {services.map((s) => (
                <fieldset key={s.id} className="stack service">
                  <Field label={t("Service name", "சேவை பெயர்")}>
                    <input
                      maxLength={120}
                      required
                      value={s.name}
                      onChange={(e) => update(s.id, { name: e.target.value })}
                    />
                  </Field>
                  <Field label={t("Visit type", "சந்திப்பு வகை")}>
                    <select
                      value={s.mode}
                      onChange={(e) =>
                        update(s.id, {
                          mode: e.target.value as Service["mode"],
                        })
                      }
                    >
                      {modes.map((m) => (
                        <option key={m} value={m}>
                          {mode(m)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={t("Minutes", "நிமிடங்கள்")}>
                      <input
                        required
                        type="number"
                        min="15"
                        max="240"
                        step="15"
                        defaultValue={s.duration}
                        onChange={(e) =>
                          update(s.id, { duration: +e.target.value })
                        }
                      />
                    </Field>
                    <Field
                      label={t(
                        "Total fee ₹ including travel",
                        "பயணம் உட்பட மொத்தம் ₹",
                      )}
                    >
                      <input
                        required
                        defaultValue={s.price / 100}
                        type="number"
                        min="0"
                        max="1000000"
                        step=".01"
                        onChange={(e) =>
                          update(s.id, {
                            price: Math.round(+e.target.value * 100),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <Field label={t("Description", "விளக்கம்")}>
                    <textarea
                      value={s.description}
                      maxLength={500}
                      onChange={(e) =>
                        update(s.id, { description: e.target.value })
                      }
                    />
                  </Field>
                  {services.length > 1 && (
                    <Button
                      tone="quiet"
                      onClick={() =>
                        edit(services.filter((x) => s.id !== x.id))
                      }
                    >
                      <Trash2 />
                      {t("Remove service", "சேவையை நீக்கு")}
                    </Button>
                  )}
                </fieldset>
              ))}
              {coverage && (
                <p className="error">
                  {t(
                    "Go back and set home coverage above zero.",
                    "திரும்பிச் சென்று வீட்டு வருகை எல்லையை உயர்த்தவும்.",
                  )}
                </p>
              )}
              {services.length < 30 && (
                <Button
                  tone="outline"
                  onClick={() => edit([...services, fresh()])}
                >
                  <Plus />
                  {t("Add service", "சேவை சேர்")}
                </Button>
              )}
            </>
          )}
          <ErrorText error={task.error} />
          <div className="row actions">
            {step > 0 && (
              <Button
                disabled={task.busy}
                tone="outline"
                onClick={() => advance(step - 1)}
              >
                <ChevronLeft />
                {t("Back", "திரும்பு")}
              </Button>
            )}
            <Next
              disabled={fileTask.busy || task.busy || !!fileTask.error}
              type="submit"
            >
              {step === 2
                ? t("Save and set hours", "சேமித்து நேரத்தைத் தேர்வு செய்")
                : steps[step + 1]}
            </Next>
          </div>
        </form>
      </section>
      <aside className="stack">
        <section className="card stack">
          <div className="eyebrow">
            <FileCheck2 />
            {t("Listing preview", "பட்டியல் முன்னோட்டம்")}
          </div>
          <h2>
            {draft.fullName} · {draft.qualifications}
          </h2>
          <p>{draft.specializations}</p>
          <p>
            {draft.clinicName} · {draft.languages.join(", ")}
          </p>
          {services
            .filter((x) => x.name)
            .map((s) => (
              <div key={s.id} className="summary">
                {s.name} · {mode(s.mode)} · {s.duration} {t("min", "நிமி")}{" "}
                <strong>{money(s.price)}</strong>
              </div>
            ))}
        </section>
        {p && <Visibility p={p} />}
        <AccountTools />
      </aside>
    </div>
  );
}
