import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const base = "https://physioconnect.cloud";
const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const xml = read("public/sitemap.xml");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const districts = JSON.parse(read("src/lib/districts.json"));

test("sitemap contains only unique indexable public pages, with canonical HTML and real links", () => {
  assert.equal(urls.length, 7);
  assert.equal(new Set(urls).size, urls.length);
  const homepage = read("index.html");
  for (const url of urls) {
    assert.equal(new URL(url).origin, base);
    const path = new URL(url).pathname;
    assert.ok(path.endsWith("/"));
    assert.doesNotMatch(path, /^\/(api|admin|profile|messages|visits|appointments|health)(\/|$)/);
    const page = path === "/" ? homepage : read("public" + path + "index.html");
    assert.match(page, /<title>[^<]+<\/title>/);
    assert.match(page, /name="description" content="[^"]+"/);
    assert.ok(page.includes('rel="canonical" href="' + url + '"'));
    assert.match(page, /<h1>[^<]+<\/h1>/);
    assert.doesNotMatch(page, /name="robots" content="noindex/);
    if (path !== "/") assert.ok(homepage.includes('href="' + path + '"'));
    for (const match of page.matchAll(/href="(\/[^"]*)"/g)) {
      const target = new URL(match[1].replaceAll("&amp;", "&"), base);
      if (target.pathname === "/") continue;
      const file = resolve("public", "." + target.pathname +
        (target.pathname.endsWith("/") ? "index.html" : ""));
      assert.ok(existsSync(file), "Missing public target " + match[1]);
    }
  }
});

test("both language directories have reciprocal hreflang and links for all 38 districts", () => {
  const en = read("public/physiotherapy/tamil-nadu/index.html");
  const ta = read("public/ta/physiotherapy/tamil-nadu/index.html");
  for (const page of [en, ta]) {
    assert.ok(page.includes('hreflang="en-IN" href="' + base + '/physiotherapy/tamil-nadu/"'));
    assert.ok(page.includes('hreflang="ta-IN" href="' + base + '/ta/physiotherapy/tamil-nadu/"'));
    const links = [...page.matchAll(/href="\/\?([^"]+)"/g)]
      .map((m) => new URLSearchParams(m[1].replaceAll("&amp;", "&")))
      .filter((p) => p.has("district"));
    assert.equal(links.length, districts.length);
    assert.deepEqual(links.map((p) => p.get("district")).sort(), districts.map((d) => d.name).sort());
    assert.ok(links.every((p) => p.get("lang") === (page === en ? "en" : "ta")));
  }
});

test("robots declares sitemap and excludes non-public endpoints", () => {
  const robots = read("public/robots.txt");
  assert.match(robots, /^Sitemap: https:\/\/physioconnect\.cloud\/sitemap\.xml$/m);
  for (const path of ["/api/", "/admin", "/health"]) {
    assert.ok(robots.includes("Disallow: " + path));
  }
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
});


test("service page links target supported app search filters", () => {
  const html = read("public/physiotherapy/services/index.html");
  const needs = [...html.matchAll(/href="\/\?need=([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(needs.sort(), ["back", "knee", "mobility", "post-operative", "shoulder", "sports"]);
});
