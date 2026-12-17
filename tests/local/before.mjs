import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const role of ["patient", "practice"]) {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 940 },
    });
    await page.route("https://**/*", (r) => r.abort());
    await page.goto("http://127.0.0.1:8790");
    await page
      .locator(
        'header [data-action=login], header [data-act=login],header button:has-text("Sign in")',
      )
      .first()
      .click({ timeout: 6000 });
    await page.fill("[name=email]", role + "@example.invalid");
    await page.fill("[name=password]", "ExampleOnly123");
    await page.click("#auth [type=submit]");
    await page.waitForSelector('header [href="#bell"]', { timeout: 8000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: "evidence/before-" + role + ".png" });
    if (role === "patient") {
      await page.fill("[name=query]", "knee");
      await page.selectOption("[name=mode]", "Home");
      await page
        .getByRole("button", { name: "Filters" })
        .first()
        .click({ timeout: 3500 });
      const field = page.locator("dialog [name=fee]");
      if (await field.count()) await field.fill("500");
      await page.locator("dialog [type=submit]").click({ timeout: 3000 });
      console.log(
        "Criteria after filter submit",
        await page.inputValue("[name=query]"),
        await page.inputValue("[name=mode]"),
      );
    }
    await page.close();
  }
} finally {
  await browser.close();
}
