import { chromium } from "playwright";

const baseUrl = (process.env.BSNPG_PREVIEW_URL || "").replace(/\/$/, "");
const username = process.env.BSNPG_DEMO_USERNAME || "admin";
const password = process.env.BSNPG_DEMO_PASSWORD || "admin";

const modules = [
  { path: "/", heading: "Command Center Saksi" },
  { path: "/portal-saksi", heading: "Portal Saksi Lapangan" },
  { path: "/personel", heading: "Direktori Personel" },
  { path: "/organisasi", heading: "Struktur Organisasi" },
  { path: "/academy", heading: "BSNPG Academy" },
  { path: "/kegiatan", heading: "Manajemen Kegiatan" },
  { path: "/laporan", heading: "Pusat Laporan" },
  { path: "/dokumen", heading: "Dokumen" },
  { path: "/ai-assistant", heading: "AI Assistant" },
];

async function main() {
  if (!baseUrl) throw new Error("BSNPG_PREVIEW_URL is required.");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const pageErrors = [];
  let boundaryResponseStatus = null;

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/map-data/jakarta-boundaries")) {
      boundaryResponseStatus = response.status();
    }
  });

  try {
    const loginResponse = await page.goto(baseUrl + "/login", { waitUntil: "domcontentloaded" });
    if (loginResponse?.status() !== 200) {
      throw new Error("Login page returned HTTP " + (loginResponse?.status() ?? "no response"));
    }
    await page.getByRole("heading", { name: "Selamat datang kembali" }).waitFor({ timeout: 10000 });
    const loginCanvas = await page.locator(".command-login").evaluate((element) => getComputedStyle(element).backgroundColor);
    const loginRgb = loginCanvas.match(/[0-9]+/g)?.map(Number) ?? [];
    if (loginRgb.length < 3 || loginRgb.reduce((sum, value) => sum + value, 0) < 600) {
      throw new Error("Login page is not using the light visual system: " + loginCanvas);
    }
    await page.locator('input[name="email"]').fill(username);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Masuk ke BSNPG ONE" }).click();
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
    await page.getByRole("heading", { name: "Command Center Saksi" }).waitFor({ timeout: 10000 });
    const shellCanvas = await page.locator(".command-shell").evaluate((element) => getComputedStyle(element).backgroundColor);
    const shellRgb = shellCanvas.match(/[0-9]+/g)?.map(Number) ?? [];
    if (shellRgb.length < 3 || shellRgb.reduce((sum, value) => sum + value, 0) < 600) {
      throw new Error("Application shell is not using the light visual system: " + shellCanvas);
    }
    const jakartaMap = page.locator(".jakarta-leaflet-canvas");
    await jakartaMap.waitFor({ timeout: 10000 });
    await page.waitForFunction(
      () => {
        const status = document.querySelector(".jakarta-map-status")?.textContent ?? "";
        const error = document.querySelector(".jakarta-map-error")?.textContent ?? "";
        return status.includes("batas kelurahan") || error.length > 0;
      },
      null,
      { timeout: 45000 },
    );
    if (boundaryResponseStatus !== 200) {
      const mapError = await page.locator(".jakarta-map-error").textContent().catch(() => "");
      throw new Error("Jakarta boundary route returned HTTP " + boundaryResponseStatus + ". " + (mapError ?? ""));
    }
    const boundaryPayload = await page.evaluate(async () => {
      const response = await fetch("/map-data/jakarta-boundaries");
      return { status: response.status, data: await response.json() };
    });
    if (boundaryPayload.status !== 200 || boundaryPayload.data.loadedMunicipalities?.length !== 6) {
      throw new Error("The Jakarta boundary sources did not provide all six municipalities: " +
        JSON.stringify({
          loaded: boundaryPayload.data.loadedMunicipalities,
          source: boundaryPayload.data.source,
          error: boundaryPayload.data.error,
        }));
    }
    if (await page.locator(".jakarta-ops-region-row").count() !== 6) {
      throw new Error("The six administrative region filters are not available.");
    }
    const mapPolygons = jakartaMap.locator("path.leaflet-interactive");
    if (await mapPolygons.count() < 100) {
      throw new Error("Detailed clickable kelurahan boundary polygons were not rendered on the Jakarta map.");
    }
    const commandGridColumns = await page.locator(".workspace-stage.is-command-workspace").evaluate(
      (element) => getComputedStyle(element).gridTemplateColumns.trim().split(" ").filter(Boolean).length,
    );
    if (commandGridColumns !== 1) {
      throw new Error("Command Center is still leaving an unused context-rail column.");
    }
    await mapPolygons.first().click({ force: true });
    await page.waitForFunction(
      () => document.querySelector(".jakarta-map-status")?.textContent?.includes("Wilayah dipilih:") === true,
      null,
      { timeout: 10000 },
    );
    if (await page.locator(".jakarta-ops-region-row[aria-pressed='true']").count() !== 1) {
      throw new Error("Clicking a kelurahan polygon did not select its parent municipality.");
    }
    await page.locator(".jakarta-map-status button").click();
    if (await page.locator(".jakarta-ops-region-row[aria-pressed='true']").count() !== 0) {
      throw new Error("Resetting the map selection did not clear the polygon-selected municipality.");
    }
    const southJakarta = page.locator(".jakarta-ops-region-row").filter({ hasText: "Jakarta Selatan" });
    await southJakarta.click();
    if (await southJakarta.getAttribute("aria-pressed") !== "true") {
      throw new Error("Selecting an administrative area did not activate its region filter.");
    }
    await page.locator(".jakarta-map-status button").click();
    if (await southJakarta.getAttribute("aria-pressed") !== "false") {
      throw new Error("Resetting the map selection did not clear the region filter.");
    }
    console.log("PASS: demo login establishes an authenticated session.");
    console.log("PASS: login and application shell use the light visual system.");
    console.log("PASS: Command Center renders OpenStreetMap with all six Jakarta municipalities and clickable kelurahan polygons.");
    console.log("PASS: region selection updates the operational filter and the map uses the full workspace width.");

    for (const moduleRoute of modules) {
      const response = await page.goto(baseUrl + moduleRoute.path, { waitUntil: "domcontentloaded" });
      if (response?.status() !== 200) {
        throw new Error(moduleRoute.path + " returned HTTP " + (response?.status() ?? "no response"));
      }
      await page.locator(".command-sidebar").waitFor({ timeout: 10000 });
      await page.getByRole("heading", { name: moduleRoute.heading, exact: true }).first().waitFor({ timeout: 10000 });
      console.log("PASS: " + moduleRoute.path + " rendered " + moduleRoute.heading + ".");
    }

    // Responsive shell: collapsed desktop navigation becomes a working mobile drawer.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(baseUrl + "/personel", { waitUntil: "domcontentloaded" });
    const openMenu = page.getByRole("button", { name: "Buka navigasi" });
    await openMenu.waitFor({ timeout: 10000 });
    await openMenu.click();
    await page.locator(".command-sidebar.is-open").waitFor({ timeout: 10000 });
    await page.getByRole("link", { name: "Organisasi", exact: true }).click();
    await page.waitForURL(/\/organisasi$/);
    await page.getByRole("heading", { name: "Struktur Organisasi", exact: true }).waitFor();
    console.log("PASS: mobile navigation opens and navigates between modules.");

    // Verify sign-out and protected-route redirect.
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole("button", { name: "Keluar dari sistem" }).click();
    await page.waitForURL((url) => url.pathname === "/login", { timeout: 15000 });
    await page.goto(baseUrl + "/personel", { waitUntil: "domcontentloaded" });
    await page.waitForURL((url) => url.pathname === "/login", { timeout: 10000 });
    console.log("PASS: sign-out clears the session and protected routes redirect to login.");

    if (pageErrors.length) {
      throw new Error("Browser runtime errors: " + pageErrors.join(" | "));
    }
    console.log("PASS: no uncaught browser page errors.");
  } catch (error) {
    try {
      await page.screenshot({ path: "preview-smoke-failure.png", fullPage: true });
    } catch {}
    throw error;
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
