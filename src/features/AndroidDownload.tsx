import {
  ArrowLeft,
  Download,
  Smartphone,
  Navigation,
  CalendarCheck,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../app/context";
import { androidRelease as apk } from "../lib/androidRelease";
import "./android.css";

export function AndroidDownload() {
  const { t, session } = useApp();
  const home = session?.me.role === "therapist" ? "today" : "explore";
  const features = [
    {
      Icon: CalendarCheck,
      title: t("Manage visits", "சந்திப்புகளை நிர்வகிக்கவும்"),
      caption: t(
        "Request a time or review your practice schedule on the go.",
        "சந்திப்பு நேரம் கோரவும் அல்லது உங்கள் மையத்தின் அட்டவணையைப் பார்க்கவும்.",
      ),
    },
    {
      Icon: Navigation,
      title: t("Find your way", "வழியை அறியுங்கள்"),
      caption: t(
        "Open a clinic pin in Google Maps. Practitioners can navigate to confirmed home visits.",
        "Google Maps இல் மையத்தின் இடத்தைப் பார்க்கலாம். உறுதியான வீட்டு வருகைகளுக்கு நிபுணர்கள் வழியைப் பெறலாம்.",
      ),
    },
    {
      Icon: MessageCircle,
      title: t("Stay in touch", "தொடர்பில் இருங்கள்"),
      caption: t(
        "Chat about your visit and get appointment updates on your phone.",
        "சந்திப்பு பற்றிப் பேசவும், அறிவிப்புகளைப் பெறவும்.",
      ),
    },
  ];
  return (
    <div className="download">
      <a className="row backToWeb" href={"#/" + home}>
        <ArrowLeft />
        {t("Back to PhysioConnect", "PhysioConnect க்குத் திரும்பு")}
      </a>
      <section className="downloadHero">
        <div className="stack items-start">
          <div className="eyebrow">
            <Smartphone />
            {t("Salem pilot · Early access", "சேலம் சோதனைத் திட்டம் · முன்வெளியீடு")}
          </div>
          <h1>
            {t("PhysioConnect for Android", "ஆண்ட்ராய்டுக்கான PhysioConnect")}
          </h1>
          <p>
            {t(
              "Take your appointments, messages and directions with you. Sign in with the same account you use on the website.",
              "உங்கள் சந்திப்புகள், செய்திகள் மற்றும் வழித்தடங்களை மொபைலில் காணலாம். இணையதளத்தில் பயன்படுத்தும் அதே கணக்கில் உள்நுழையுங்கள்.",
            )}
          </p>
          <div className="stack gap-2">
            <a
              className="btn primary apk"
              href={apk.url}
              referrerPolicy="no-referrer"
              rel="noreferrer"
            >
              <Download />
              {t("Download Android APK", "APK பதிவிறக்கவும்")}
            </a>
            <small>
              v{apk.version} · {(apk.bytes / 1e6).toFixed(1)} MB · Android 7.0+
            </small>
          </div>
        </div>
        <aside className="scan">
          <img
            src="/android-qr.svg"
            width="174"
            height="174"
            alt={t(
              "QR code for this download page",
              "இந்தப் பக்கத்திற்கான QR குறியீடு",
            )}
          />
          <strong>{t("Scan with your phone", "மொபைலில் ஸ்கேன் செய்யவும்")}</strong>
        </aside>
      </section>
      <div className="benefits">
        {features.map(({ Icon, title, caption }) => (
          <section key={title}>
            <div className="symbol">
              <Icon />
            </div>
            <div>
              <h2>{title}</h2>
              <p>{caption}</p>
            </div>
          </section>
        ))}
      </div>
      <section className="card stack install">
        <h2>{t("Install on your phone", "மொபைலில் நிறுவுவது எப்படி")}</h2>
        <p>
          {t(
            "This early access version is distributed directly through our GitHub Releases page. It isn’t listed on Google Play.",
            "இந்த முன்வெளியீடு GitHub வழியாக வழங்கப்படுகிறது. Google Play இல் இன்னும் கிடைக்கவில்லை.",
          )}
        </p>
        <ol>
          <li>
            {t(
              `Download PhysioConnect-${apk.version}.apk on your Android phone and open it from Downloads.`,
              `ஆண்ட்ராய்டு மொபைலில் PhysioConnect-${apk.version}.apk கோப்பைப் பதிவிறக்கித் திறக்கவும்.`,
            )}
          </li>
          <li>
            {t(
              "If Android asks, allow installs from this source for the installation. Keep Play Protect on.",
              "கேட்கப்பட்டால் இந்த மூலத்திலிருந்து நிறுவுவதற்குத் தற்காலிகமாக அனுமதிக்கவும். Play Protect ஐ இயக்கத்தில் வைக்கவும்.",
            )}
          </li>
          <li>
            {t(
              "Tap Install or Update. Turn off that install permission again, then open the app and sign in.",
              "நிறுவு அல்லது புதுப்பி என்பதைத் தட்டவும். அந்த அனுமதியை மீண்டும் முடக்கி செயலியில் உள்நுழையவும்.",
            )}
          </li>
        </ol>
        <details>
          <summary>
            <ShieldCheck />
            {t("Verify your download", "பதிவிறக்கத்தைச் சரிபார்க்கவும்")}
          </summary>
          <p>
            {t(
              "Compare the file’s SHA-256 checksum with this value before installing.",
              "நிறுவுவதற்கு முன் கோப்பின் SHA-256 மதிப்பை இதனுடன் ஒப்பிடவும்.",
            )}
          </p>
          <code>{apk.sha256}</code>
        </details>
      </section>
    </div>
  );
}
