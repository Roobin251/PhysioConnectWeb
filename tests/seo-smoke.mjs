// Runs against compiled Cloudflare assets and a mock-free signed-out gateway.
// No production bindings, credentials, or patient data are used.
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { chromium } from "playwright";

const mf = new Miniflare({
  modules: true,
  scriptPath: "src/worker.js",
  compatibilityDate: "2025-11-20",
  host: "127.0.0.1",
  port: 0,
  assets: {
    directory: "dist",
    binding: "ASSETS",
    assetConfig: { html_handling: "auto-trailing-slash", not_found_handling: "none" },
    routerConfig: {
      has_user_worker: true,
      static_routing: { user_worker: ["/api/*", "/admin", "/admin/*", "/health"] },
    },
  },
});
let browser;
try {
  const origin = (await mf.ready).origin;
  const sitemap = await fetch(origin + "/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  const urls = [...(await sitemap.text()).matchAll(/<loc>https:\/\/physioconnect\.cloud([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(urls.length, 7);
  for (const path of urls) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get("content-type"), /text\/html/, path);
    const body = await res.text();
    assert.ok(body.includes('rel="canonical" href="https://physioconnect.cloud' + path + '"'), path);
    assert.match(body, /<h1>[^<]+<\/h1>/, path);
  }
  assert.equal((await fetch(origin + "/robots.txt")).status, 200);
  const notFound = await fetch(origin + "/not-a-real-page/");
  assert.equal(notFound.status, 404);
  const privateResponse = await fetch(origin + "/api/care", {
    method: "POST", headers: { origin, "content-type": "application/json", "x-physio-web": "1" },
    body: JSON.stringify({ action: "me" }),
  });
  assert.equal(privateResponse.status, 401);
  assert.equal(privateResponse.headers.get("x-robots-tag"), "noindex, nofollow");

  browser = await chromium.launch({
    executablePath: process.env.PHYSIO_CHROMIUM || undefined,
    headless: true,
    args: ["--no-sandbox"],
  });
  const staticContext = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await staticContext.newPage();
  await staticPage.goto(origin + "/physiotherapy/tamil-nadu/");
  assert.equal(await staticPage.getByRole("heading", { level: 1 }).innerText(), "Find physiotherapists in Tamil Nadu");
  assert.equal(await staticPage.locator(".districts a").count(), 38);
  await staticPage.goto(origin + "/");
  assert.equal(await staticPage.getByRole("heading", { level: 1 }).innerText(), "Find a physiotherapist near you");
  await staticContext.close();

  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(origin + "/physiotherapy/tamil-nadu/");
  await page.locator(".districts").getByRole("link", { name: "Salem", exact: true }).click();
  await page.getByText("Salem, Tamil Nadu", { exact: true }).waitFor();
  await page.goto(origin + "/ta/physiotherapy/tamil-nadu/");
  await page.locator(".districts").getByRole("link", { name: "சென்னை", exact: true }).click();
  await page.getByText("சென்னை, தமிழ்நாடு", { exact: true }).waitFor();
  await page.goto(origin + "/physiotherapy/services/");
  await page.getByRole("link", { name: "Search knee pain physiotherapy" }).click();
  await page.locator("input[aria-label=Search], input[aria-label=தேடு]").waitFor();
  assert.equal(await page.locator("input[aria-label=Search], input[aria-label=தேடு]").inputValue(), "knee");
  await page.goto(origin + "/physiotherapy/home-visits/");
  await page.getByRole("link", { name: "Search home visits" }).click();
  await page.locator('button[aria-pressed="true"]').filter({hasText:/Home visit|வீட்டு வருகை/}).waitFor();
  await page.goto(origin + "/android/");
  await page.getByRole("link", { name: "Get the official Android APK" }).click();
  await page.getByRole("heading", { level: 1, name: /PhysioConnect for Android|ஆண்ட்ராய்டுக்கான PhysioConnect/ }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/?lang=en&district=Dharmapuri");
  await page.getByText("Dharmapuri, Tamil Nadu", { exact: true }).waitFor();
  const info = page.getByRole("navigation", { name: "Care information" });
  await info.waitFor();
  assert.notEqual(await info.evaluate((el) => getComputedStyle(el).position), "fixed");
  await info.getByRole("link", { name: "Find physiotherapy by district" }).click();
  await page.getByRole("heading", { level: 1 }).waitFor();
  assert.equal(await page.locator(".districts a").count(), 38);
  if (process.env.PHYSIO_PREVIEW_IMAGE)
    await page.screenshot({path: process.env.PHYSIO_PREVIEW_IMAGE, fullPage: true});
  console.log("SEO smoke passed: 7 public pages, sitemap, robots, 404, private noindex, no-JS and interactive district/visit/Android links.");
} finally {
  await browser?.close();
  await mf.dispose();
}
