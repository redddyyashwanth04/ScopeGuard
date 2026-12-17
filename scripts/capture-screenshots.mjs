import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const baseUrl = (process.env.E2E_BASE_URL || "http://127.0.0.1:4000").replace(/\/$/, "");
const outputDir = path.resolve("docs/screenshots");
const portalToken = crypto
  .createHash("sha256")
  .update("scopeguard-northstar-demo")
  .digest("base64url");

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });

try {
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1
  });
  const page = await desktop.newPage();

  await page.goto(`${baseUrl}/login`);
  await page.getByRole("button", { name: "Fill demo account details" }).click();
  await page.getByRole("button", { name: "Sign in to ScopeGuard" }).click();
  await page.waitForURL(`${baseUrl}/app`);
  await page.getByRole("heading", { name: "Your agreements, at a glance." }).waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(outputDir, "01-dashboard.png"),
    fullPage: true
  });

  await page.getByRole("link", { name: /Northstar Website Redesign/ }).click();
  await page.getByRole("heading", { name: "Northstar Website Redesign", exact: true }).waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(outputDir, "02-project-ledger.png"),
    fullPage: true
  });
  await desktop.close();

  const portalDesktop = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1
  });
  const portalPage = await portalDesktop.newPage();
  await portalPage.goto(`${baseUrl}/portal/${portalToken}`);
  await portalPage.getByRole("heading", { name: "Northstar Website Redesign", exact: true }).waitFor();
  await portalPage.waitForTimeout(500);
  await portalPage.screenshot({
    path: path.join(outputDir, "03-client-portal.png"),
    fullPage: true
  });
  await portalDesktop.close();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(`${baseUrl}/portal/${portalToken}`);
  await mobilePage.getByRole("heading", { name: "Northstar Website Redesign", exact: true }).waitFor();
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({
    path: path.join(outputDir, "04-mobile-portal.png"),
    fullPage: true
  });
  await mobile.close();

  console.log(`Saved ScopeGuard screenshots to ${outputDir}`);
} finally {
  await browser.close();
}
