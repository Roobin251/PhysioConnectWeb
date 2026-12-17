import { test, expect } from "@playwright/test";
import { isolatedCare } from "./local/care.mjs";
import gateway from "../src/worker.js";
test("email OTP registration, reset, session revocation and new password login (isolated mail)", async ({
  page,
}) => {
  const service = await isolatedCare();
  let delivered = "";
  Object.assign(service.env, {
    OTP_SIGNING_KEY: crypto.randomUUID(),
    EMAIL_OTP: "required",
    deliverEmailOtp: async (_to, otp) => {
      delivered = otp;
    },
  });
  await page.route("**/api/care", async (route) => {
    const client = route.request();
    const request = new Request(client.url(), {
      method: "POST",
      headers: await client.allHeaders(),
      body: client.postData(),
    });
    const r = await gateway.fetch(request, { CARE: service });
    await route.fulfill({
      status: r.status,
      headers: Object.fromEntries(r.headers),
      body: await r.text(),
    });
  });
  const submit = () => page.locator("dialog [type=submit]").click();
  const email = "registration@example.invalid";
  const pw = crypto.randomUUID(),
    newPw = crypto.randomUUID();
  await page.goto("/");
  await page.locator("header .join").click();
  await page.fill("input[autocomplete=name]", "Fictional account");
  await page.fill("[type=email]", email);
  await page.fill("[type=password]", pw);
  await submit();
  const code = page.locator("[autocomplete=one-time-code]");
  await expect(code).toBeVisible();
  await code.fill(delivered);
  await submit();
  await expect(page.locator("h1")).toContainText("How will you use");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.locator("header .account .primary").click();
  await page.getByText("Forgot password?").click();
  await page.fill("[type=email]", email);
  delivered = "";
  await submit();
  await expect(code).toBeVisible();
  await code.fill(delivered);
  await page.locator("dialog [type=password]").first().fill(newPw);
  await page.locator("dialog [type=password]").last().fill(newPw);
  await submit();
  await expect(page.locator("dialog [role=status]")).toBeVisible();
  expect(
    (await page.context().cookies()).some((c) => c.name === "__Host-physio"),
  ).toBeFalsy();
  await page.fill("[type=password]", newPw);
  await submit();
  await expect(page.locator("h1")).toContainText("How will you use");
});
