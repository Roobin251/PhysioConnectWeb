import { test, expect, type Page, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const btn = (loc: Page | Locator, name: string) =>
  loc.getByRole("button", { name, exact: true }).first();
const fit = async (p: Page) =>
  expect(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.querySelectorAll("dialog[open]")).every(
          (d) => d.scrollWidth <= d.clientWidth + 2,
        ),
    ),
  ).toBe(true);
async function guard(p: Page, delay = false) {
  await p.route("https://**/*", (r) => r.abort());
  if (delay)
    await p.route("**/api/care", async (r) => {
      await new Promise((res) => setTimeout(res, 170));
      await r.continue();
    });
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition: (_: unknown, bad: (v: { code: number }) => void) => {
          setTimeout(() => bad({ code: 1 }), 25);
          return 1;
        },
        clearWatch: () => {},
      },
    });
  });
}
async function login(p: Page, user: string) {
  await p.locator("header.topbar .account .primary").click();
  await p.locator("input[type=email]").fill(user + "@example.invalid");
  await p.locator("input[type=password]").fill("ExampleOnly123");
  await p.locator("dialog [type=submit]").click();
  await expect(p.locator("nav")).toBeVisible();
}
const snap = async (p: Page, name: string) => {
  await p.evaluate(() => document.fonts.ready.then(() => {}));
  await p.screenshot({
    path: (process.env.PC_EVIDENCE_DIR || "evidence") + "/" + name + ".png",
  });
};
test("compiled gateway, focus, repeated sign in dismissal, responsive English and Tamil", async ({
  page: p,
}) => {
  await guard(p);
  await p.goto("/");
  await expect(p.locator(".hero")).toBeVisible();
  await snap(p, "after-explore");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect(p.locator("main")).toBeFocused();
  for (let i = 0; i < 2; i++) {
    await p.goto("/#visits");
    await expect(p.locator("dialog")).toBeVisible();
    await p.keyboard.press("Escape");
    await expect(p).toHaveURL(/explore$/);
    await expect(p.locator("main")).toBeFocused();
  }
  for (const w of [320, 360, 390, 768, 1024, 1440, 640]) {
    await p.setViewportSize({ width: w, height: 840 });
    await fit(p);
    await p.locator(".lang").click();
    await fit(p);
    await p.locator(".lang").click();
  }
  const health = await p.request.get("/health");
  expect((await health.json()).api).toBe("connected");
  expect((await p.request.get("/admin", { maxRedirects: 0 })).status()).toBe(
    302,
  );
  expect(
    (await p.request.post("/api/care", { data: { action: "me" } })).status(),
  ).toBe(403);
  const violations = (
    await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations;
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
});
for (const width of [360, 390])
  for (const ta of [false, true])
    test(
      "Salem request and decision " + width + (ta ? " Tamil" : " English"),
      async ({ page: p, context, browser }) => {
        const lang = (en: string, tm: string) => (ta ? tm : en);
        const size = { width, height: 830 };
        await p.setViewportSize(size);
        await guard(p, true);
        await p.goto("/");
        await p.locator(".search input").fill("knee");
        await btn(p, "Home visit").click();
        await btn(p.locator(".tools"), "Choose district").click();
        await btn(p, "Use my location").click();
        await expect(p.getByText(/Precise location unavailable/)).toBeVisible();
        await p.locator("dialog [data-district]").selectOption("Salem");
        await btn(p, "Search this area").click();
        await p.locator(".tools button").nth(1).click();
        await p.locator("input[type=number]").fill("500");
        await p.locator("dialog header button").first().click();
        await expect(p.locator("input[type=number]")).toHaveValue("500");
        if (!ta) await p.locator("dialog header button").first().click();
        await p.locator("dialog [type=submit]").click();
        await login(p, "patient");
        await expect(p.locator(".search input")).toHaveValue("knee");
        await expect(p.locator(".modes [aria-pressed=true]")).toHaveText(
          lang("Home visit", "வீட்டு வருகை"),
        );
        await expect(p.locator("article.practice")).toHaveCount(2);
        await fit(p);
        const card = p
          .locator("article.practice")
          .filter({ hasText: "Anitha" });
        await expect(card).toContainText("₹450");
        await card.locator(".primary").click();
        const mapLinks = p.locator(
          "dialog a[href^='https://www.google.com/maps/']",
        );
        await expect(mapLinks).toHaveCount(2);
        await expect(mapLinks.first()).toHaveAttribute(
          "href",
          /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=11\.6658\d*%2C78\.1554$/,
        );
        await expect(mapLinks.last()).toHaveAttribute(
          "href",
          /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=11\.6658\d*%2C78\.1554$/,
        );
        await expect(
          p.locator("button.choice[aria-pressed=true]"),
        ).toContainText("Knee rehabilitation");
        await p.locator("dialog .actions .primary").click();
        await expect(p.locator(".slots button").first()).toBeVisible();
        await expect(p.locator(".slots [aria-pressed=true]")).toHaveCount(0);
        if (!ta && width === 360)
          await expect(p.locator(".slots button").first()).toHaveText(/9:00/);
        await p.locator(".slots button").first().click();
        await p.locator("dialog .actions .primary").click();
        await expect(p.locator("dialog textarea")).toBeVisible();
        await fit(p);
        await expect(p.locator("dialog .actions .primary")).toBeDisabled();
        await p.locator("dialog textarea").fill("Fictional home, Salem");
        await p.locator("dialog input[type=checkbox]").check();
        await p.locator("dialog .actions .outline").click();
        await p.locator("dialog .actions .primary").click();
        await expect(p.locator("dialog textarea")).toHaveValue(
          "Fictional home, Salem",
        );
        await p.locator("dialog .actions .primary").click();
        await expect(p.locator("dialog .success")).toBeVisible();
        await p.locator("dialog .success button").first().click();
        await expect(p.locator(".REQUESTED")).toBeVisible();
        expect(
          (await context.cookies()).some(
            (c) => c.name === "__Host-physio" && c.httpOnly && c.secure,
          ),
        ).toBe(true);
        const d = await browser.newPage({ viewport: size });
        await guard(d, true);
        await d.goto("/");
        if (ta) await d.locator(".lang").click();
        await login(d, "practice");
        await expect(d.locator(".visit .REQUESTED")).toHaveCount(1);
        await expect(
          d.locator(".visit").filter({ hasText: "Fictional home" }),
        ).toHaveCount(0);
        await expect(
          d
            .locator(".visit button")
            .filter({ hasText: /Navigate to patient|நோயாளியின் வீட்டிற்கு வழி/ }),
        ).toHaveCount(0);
        const slotText = await d.locator(".visit strong").last().innerText();
        await fit(d);
        if (width === 360)
          await snap(
            d,
            ta ? "after-practice-ta-mobile" : "after-practice-mobile",
          );
        if (!ta && width === 360) {
          await d.setViewportSize({ width: 1360, height: 940 });
          await snap(d, "after-practice");
          await d.setViewportSize(size);
        }
        await d.locator(".metrics button").first().click();
        await expect(d.locator(".visit")).toHaveCount(1);
        await d.goBack();
        await d.locator(".visit .primary").click();
        await expect(d.locator("dialog")).toContainText("₹450");
        await d.locator("dialog [type=submit]").click();
        await expect(d.locator(".metrics button b").first()).toHaveText("0");
        await d.locator(".metrics button").first().click();
        await expect(d.locator(".empty")).toBeVisible();
        await d.goto("/#visits/upcoming");
        await d
          .locator(".visit button")
          .filter({ hasText: /Navigate to patient|நோயாளியின் வீட்டிற்கு வழி/ })
          .first()
          .click();
        await expect(d.locator("dialog a")).toHaveAttribute(
          "href",
          "https://www.google.com/maps/dir/?api=1&destination=11.6538%2C78.1554",
        );
        await expect(d.locator("dialog a")).toHaveAttribute(
          "rel",
          /noreferrer/,
        );
        await d.keyboard.press("Escape");
        await p.reload();
        await expect(p.locator("nav")).toBeVisible();
        await p.locator("main .row button").first().click();
        await expect(p.locator(".CONFIRMED").first()).toBeVisible();
        await expect(
          p.locator(".visit strong").filter({ hasText: slotText }).first(),
        ).toBeVisible();
        await p.goto("/#explore");
        await expect(p.locator("article.practice").first()).toBeVisible();
        if (width === 360)
          await snap(
            p,
            ta ? "after-patient-ta-mobile" : "after-patient-mobile",
          );
        if (!ta && width === 360) {
          await p.setViewportSize({ width: 1360, height: 940 });
          await snap(p, "after-patient");
        }
        await d.close();
      },
    );
test("public Android download has a working header path and link in both languages", async ({
  page: p,
}) => {
  await guard(p);
  await p.goto("/");
  for (const w of [1360, 1024, 820, 768, 390, 360, 320]) {
    await p.setViewportSize({ width: w, height: 840 });
    await expect(p.locator('header a[href="#/android"]:visible')).toHaveCount(
      1,
    );
    await fit(p);
    await p.locator('header a[href="#/android"]:visible').click();
    await expect(p.locator(".apk")).toHaveAttribute(
      "href",
      "https://github.com/Roobin251/PhysioConnectWeb/releases/download/android-v2.7/PhysioConnect-2.7.apk",
    );
    await expect(p.locator(".downloadHero small")).toContainText(
      "v2.7 · 52.6 MB",
    );
    await expect(p.locator(".install code")).toHaveText(
      "7f4745a7e2926ed9e04d61e2c13253355b344f6d027686001d30c9493116f156",
    );
    await expect(p.locator("dialog")).toHaveCount(0);
    await fit(p);
    if (w === 1360 || w === 360)
      await p.screenshot({
        path: ".local/android-" + w + ".png",
        fullPage: true,
      });
    await p.locator(".lang").click();
    await expect(p.locator(".install ol")).toContainText(
      "PhysioConnect-2.7.apk",
    );
    await expect(p.locator(".apk")).toHaveAttribute(
      "href",
      /\/android-v2\.7\/PhysioConnect-2\.7\.apk$/,
    );
    await fit(p);
    await p.locator(".lang").click();
    await p.locator(".backToWeb").click();
    await expect(p.locator(".search")).toBeVisible();
  }
  await p.goto("/#/android");
  await p.reload();
  await expect(p.locator(".apk")).toBeVisible();
});
test("keyboard zoom equivalent, fallback location and appointment change", async ({
  page: p,
}) => {
  await guard(p);
  await p.goto("/");
  await login(p, "patient");
  await p.setViewportSize({ width: 640, height: 480 });
  await p.evaluate(() => {
    document.body.style.zoom = "200%";
  });
  await fit(p);
  await p.evaluate(() => {
    document.body.style.zoom = "100%";
  });
  await p.goto("/#visits/upcoming");
  await btn(p, "Change time").click();
  await p.locator("dialog .actions .primary").click();
  await btn(p, "Next available day").click();
  await p.locator(".slots button").first().click();
  await p.locator("dialog .actions .primary").click();
  await expect(p.locator("dialog .success")).toContainText(
    "Your original time stays confirmed",
  );
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).toHaveCount(0);
});
test("legacy hash, sign-in return, chat, sign out and draft privacy", async ({
  page: p,
}) => {
  await guard(p);
  await p.goto("/#messages");
  await p.locator("input[type=email]").fill("patient@example.invalid");
  await p.locator("[type=password]").fill("ExampleOnly123");
  await p.locator("dialog [type=submit]").click();
  await expect(p.locator("h1")).toHaveText("Messages");
  await p.locator("main button.card").first().click();
  await p.locator("main input").fill("Synthetic visit");
  await btn(p, "Send").click();
  await expect(p.locator(".bubble").last()).toContainText("Synthetic visit");
  await p.reload();
  await expect(p.locator(".bubble").last()).toBeVisible();
  await p.goto("/#profile");
  await btn(p, "Sign out").click();
  await expect(p.locator(".search input")).toHaveValue("");
  await expect(p.locator("nav")).toHaveCount(0);
  await expect(p.locator("dialog")).toHaveCount(0);
});
test("new patient onboarding, saved details, restricted account screens", async ({
  page: p,
}) => {
  await guard(p);
  await p.goto("/");
  await btn(p, "Join as a practitioner").click();
  await p.locator("[autocomplete=name]").fill("Example patient");
  await p.locator("[type=email]").fill("newpatient@example.invalid");
  await p.locator("[type=password]").fill("ExampleOnly123");
  await p.locator("dialog [type=submit]").click();
  await btn(p, "Patient · Find care").click();
  await btn(p, "Confirm role").click();
  await expect(p.locator("input[name=fullName]")).toHaveValue(
    "Example patient",
  );
  await p.locator("textarea[name=accessNeeds]").fill("Step free");
  await btn(p, "Save and explore").click();
  await expect(p.locator("nav")).toBeVisible();
  await p.reload();
  await expect(p.locator(".search")).toBeVisible();
  await p.goto("/#profile");
  await expect(p.locator("textarea[name=accessNeeds]")).toHaveValue(
    "Step free",
  );
  await btn(p, "Sign out").click();
  await expect(p).toHaveURL(/explore$/);
  await expect(p.locator("nav")).toHaveCount(0);
  await p.goto("/#profile");
  await expect(p.locator("dialog")).toBeVisible();
  await expect(p.locator("textarea[name=accessNeeds]")).toHaveCount(0);
});
test("English and Tamil district selection persists without storing a precise pin", async ({
  page: p,
}) => {
  await guard(p);
  await p.setViewportSize({ width: 360, height: 780 });
  await p.goto("/");
  await expect(p.locator(".hero .eyebrow")).toHaveText("Tamil Nadu");
  await btn(p.locator(".tools"), "Choose district").click();
  const options = p.locator("dialog [data-district]");
  await expect(options.locator("option:enabled")).toHaveCount(38);
  await options.selectOption("Tiruchirappalli");
  await fit(p);
  await p.screenshot({ path: ".local/choose-district.png", animations: "disabled" });
  await btn(p, "Search this area").click();
  await expect(p.locator(".hero .eyebrow")).toContainText(
    "Tiruchirappalli, Tamil Nadu",
  );
  await p.reload();
  await expect(p.locator(".tools .area")).toHaveText("Tiruchirappalli");
  await p.locator(".lang").click();
  await expect(p.locator(".tools .area")).toHaveText("திருச்சிராப்பள்ளி");
  for (const width of [320, 390, 960, 1121, 1360]) {
    await p.setViewportSize({ width, height: 840 });
    await fit(p);
  }
  await p.locator(".tools .area").click();
  await options.selectOption("Chennai");
  await p.keyboard.press("Escape");
  await expect(p.locator(".tools .area")).toHaveText("திருச்சிராப்பள்ளி");
});
test("GPS and manual searches follow a 30 km radius outside Salem through booking", async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 360, height: 830 });
  await p.route("https://**/*", (r) => r.abort());
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({
    latitude: 12.1218,
    longitude: 78.1554,
    accuracy: 10,
  });
  await p.goto("/");
  await login(p, "patient");
  const cards = p.locator("article.practice");
  const tools = p.locator(".tools");
  await btn(tools, "Choose district").click();
  await p.locator("dialog [data-district]").selectOption("Salem");
  await btn(p, "Search this area").click();
  await expect(cards).toHaveCount(2);
  await btn(tools, "Salem").click();
  await btn(p, "Use my location").click();
  await expect(p.locator("dialog")).toContainText("12.12180, 78.15540");
  await btn(p, "Search this area").click();
  await expect(p.getByText("Within 30 km of your pin")).toBeVisible();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Malar S.");
  await btn(p, "Clinic").click();
  await btn(tools, "Map").click();
  await expect(p.locator(".searchRadius")).toBeVisible();
  await expect(p.locator(".mapPin")).toHaveAttribute("aria-label", /Malar/);
  await fit(p);
  await cards.locator(".primary").click();
  await expect(p.locator("dialog .choice[aria-pressed=true]")).toContainText(
    "Initial assessment",
  );
  await p.locator("dialog .actions .primary").click();
  await expect(p.locator(".slots button").first()).toBeVisible();
  await p.keyboard.press("Escape");
  expect(await p.evaluate(() => localStorage.getItem("pc.city"))).toBeNull();
  await btn(tools, "Dharmapuri").click();
  await p.locator("dialog [data-district]").selectOption("Chennai");
  await btn(p, "Search this area").click();
  await expect(p.getByText("No matching practices")).toBeVisible();
  await expect(cards).toHaveCount(0);
  await expect(p.locator(".mapPin")).toHaveCount(0);
  await expect(btn(tools, "Chennai")).toBeVisible();
  // East of Chennai this 30 km viewport moves the pin offshore.
  await p.locator(".canvas").press("ArrowRight");
  await expect(btn(tools, "Selected area")).toBeVisible();
  await btn(tools, "Selected area").click();
  await p.locator("dialog [data-district]").selectOption("Salem");
  await btn(p, "Search this area").click();
  await expect(cards).toHaveCount(2);
});
test("nearby listing, practice map keyboard, language and profile draft, calendar", async ({
  page: p,
}) => {
  await guard(p);
  await p.setViewportSize({ width: 390, height: 850 });
  await p.goto("/");
  await login(p, "outside");
  await p.getByText("Listed nearby").click();
  const map = p.locator(".canvas");
  await map.focus();
  const scroll = await p.evaluate(() => window.scrollY);
  await p.keyboard.press("ArrowDown");
  expect(await p.evaluate(() => window.scrollY)).toBe(scroll);
  await p.locator("textarea").first().fill("Draft text");
  await p.locator(".lang").click();
  await p.locator("nav a").first().click();
  await p.locator("nav a").last().click();
  await expect(p.locator("textarea").first()).toHaveValue("Draft text");
  await p.goto("/#hours");
  await expect(p.locator(".week button")).toHaveCount(7);
  await fit(p);
  await p.locator(".lang").click();
  await btn(p, "Close all day").click();
  await btn(p, "Save hours").click();
  await expect(p.locator(".metrics")).toBeVisible();
});
