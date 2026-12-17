import { expect, test } from "@playwright/test";

test("a freelancer shares a request and the client approval updates the agreement exactly once", async ({
  page,
  context
}) => {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
  const email = `playwright-${suffix}@example.com`;
  const password = "E2ePassword!2026";
  const projectTitle = `E2E Website Refresh ${suffix}`;

  await page.goto("/register");
  await page.getByLabel("Your name").fill("E2E Freelancer");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: "Your agreements, at a glance." })).toBeVisible();

  await page.getByRole("link", { name: "New agreement", exact: true }).first().click();
  await expect(page).toHaveURL(/\/app\/projects\/new$/);
  await page.getByLabel("Project title").fill(projectTitle);
  await page.getByLabel("Client or business").fill("E2E Client Studio");
  await page
    .getByLabel("Agreed scope")
    .fill("Design and build a five-page company website with responsive layouts and a contact form.");
  await page.getByRole("button", { name: "Save draft agreement" }).click();

  await expect(page.getByRole("heading", { name: projectTitle })).toBeVisible();
  await expect(page.getByText("Draft agreement", { exact: true })).toBeVisible();
  await expect(page.locator(".metric-card--revised strong")).toContainText("40,000.00");

  await page.getByRole("button", { name: "Share & activate" }).click();
  const shareUrl = (await page.locator(".copy-box code").textContent())?.trim();
  expect(shareUrl).toMatch(/\/portal\/[A-Za-z0-9_-]{43}$/);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Active agreement", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Add change request" }).click();
  await page.getByLabel("What was requested?").fill("Add three campaign landing pages");
  await page
    .getByLabel("Context and boundary")
    .fill("Three additional launch pages using the approved template with campaign-specific copy.");
  await page.getByLabel("Additional time").fill("2.5");
  await page.getByLabel("Additional fee").fill("2500");
  await page.getByRole("button", { name: "Send for approval" }).click();

  await expect(page.getByRole("heading", { name: "Add three campaign landing pages" })).toBeVisible();
  await expect(page.locator(".metric-card--revised strong")).toContainText("40,000.00");
  await expect(page.locator(".metric-card--pending strong")).toContainText("2,500.00");
  await expect(page.locator(".metric-card--pending")).toContainText("2h 30m");

  const portal = await context.newPage();
  portal.on("dialog", (dialog) => dialog.accept());
  await portal.goto(shareUrl);
  await expect(portal.getByRole("heading", { name: projectTitle })).toBeVisible();
  await expect(portal.getByText("E2E Freelancer", { exact: true })).toBeVisible();
  await expect(portal.locator(".metric-card--revised strong")).toContainText("40,000.00");
  await portal.getByLabel(/Add a note/).fill("Approved for the campaign launch.");
  await portal.getByRole("button", { name: "Approve request" }).click();

  await expect(portal.getByText("Approved. The revised agreement has been updated.")).toBeVisible();
  await expect(portal.locator(".metric-card--revised strong")).toContainText("42,500.00");
  await expect(portal.locator(".metric-card--revised")).toContainText("42h 30m");
  await expect(portal.getByText("You’re all caught up.")).toBeVisible();
  await expect(portal.getByText("Approved", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  await expect(page.locator(".metric-card--revised strong")).toContainText("42,500.00");
  await expect(page.locator(".metric-card--pending strong")).toContainText("0.00");
  await expect(page.getByText("Approved for the campaign launch.")).toBeVisible();
});
