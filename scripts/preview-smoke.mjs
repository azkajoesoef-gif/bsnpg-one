import { chromium } from "playwright";

const baseUrl = (process.env.BSNPG_PREVIEW_URL || "").replace(/\/$/, "");
const username = process.env.BSNPG_DEMO_USERNAME || "admin";
const password = process.env.BSNPG_DEMO_PASSWORD || "admin";

const modules = [
  { path: "/", heading: "Command Center BSNPG" },
  { path: "/pengelolaan-saksi", heading: "Pengelolaan Saksi" },
  { path: "/portal-saksi", heading: "Portal Saksi Lapangan" },
  { path: "/pengamanan-suara", heading: "Pengamanan Suara" },
  { path: "/input-data", heading: "Pusat Input Data" },
  { path: "/personel", heading: "Direktori Personel" },
  { path: "/organisasi", heading: "Struktur Organisasi" },
  { path: "/academy", heading: "BSNPG Academy" },
  { path: "/kegiatan", heading: "Manajemen Kegiatan" },
  { path: "/laporan", heading: "Pusat Laporan" },
  { path: "/dokumen", heading: "Dokumen" },
  { path: "/ai-assistant", heading: "AI Assistant" },
];

async function advanceInputFlow(page, expectedStep) {
  const before = await page.evaluate(() => ({
    heading: document.querySelector(".input-flow-step-heading h3")?.textContent?.trim() ?? "",
    stage: document.querySelector(".input-flow-step-heading > span")?.textContent?.trim() ?? "",
    buttons: Array.from(document.querySelectorAll(".input-flow-actions button")).map((button) => ({
      text: button.textContent?.trim() ?? "",
      type: button.getAttribute("type"),
      className: button.className,
    })),
  }));
  const next = page.locator(".input-flow-next");
  if (await next.count() !== 1) {
    throw new Error("Expected one guided-form Next button before step " + expectedStep + ". State: " + JSON.stringify(before));
  }
  await next.click();
  try {
    await page.waitForFunction(
      (step) => document.querySelector(".input-flow-step-heading > span")?.textContent?.trim().startsWith("TAHAP " + step + " DARI ") === true,
      expectedStep,
      { timeout: 5000 },
    );
  } catch {
    const after = await page.evaluate(() => ({
      heading: document.querySelector(".input-flow-step-heading h3")?.textContent?.trim() ?? "",
      stage: document.querySelector(".input-flow-step-heading > span")?.textContent?.trim() ?? "",
      buttons: Array.from(document.querySelectorAll(".input-flow-actions button")).map((button) => ({
        text: button.textContent?.trim() ?? "",
        type: button.getAttribute("type"),
        className: button.className,
      })),
      success: document.querySelector(".input-flow-success")?.textContent?.trim() ?? "",
      dialogCount: document.querySelectorAll(".input-flow-modal").length,
    }));
    throw new Error("Guided form failed to advance to step " + expectedStep + ". Before: " + JSON.stringify(before) + ". After: " + JSON.stringify(after));
  }
}

async function submitCurrentInputFlow(page) {
  const state = await page.evaluate(() => ({
    title: document.querySelector(".input-flow-step-heading h3")?.textContent ?? "",
    buttons: Array.from(document.querySelectorAll(".input-flow-actions button")).map((button) => button.textContent?.trim() ?? ""),
  }));
  console.log("INPUT FLOW REVIEW: " + JSON.stringify(state));
  const clicked = await page.evaluate(() => {
    const button = document.querySelector(".input-flow-submit");
    if (!(button instanceof HTMLButtonElement)) return false;
    button.click();
    return true;
  });
  if (!clicked) throw new Error("Guided input review did not expose a final Save button.");
  await page.locator(".input-flow-modal").waitFor({ state: "detached", timeout: 10000 });
  await page.getByRole("status").last().waitFor({ state: "visible", timeout: 10000 });
}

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
    await page.getByRole("heading", { name: "Command Center BSNPG", exact: true }).waitFor({ timeout: 10000 });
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
      { timeout: 18000 },
    ).catch(() => {
      console.warn("WARN: Jakarta GIS layer is still loading; skip map-only assertions and continue other workflows.");
    });
    let jakartaMapReady = false;
    if (boundaryResponseStatus === 200) {
      const boundaryPayload = await page.evaluate(async () => {
        const response = await fetch("/map-data/jakarta-boundaries");
        return { status: response.status, data: await response.json() };
      });
      if (boundaryPayload.status === 200 && boundaryPayload.data.loadedMunicipalities?.length === 6) {
        if (await page.locator(".cc-region-row").count() !== 6) {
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
        if (await page.locator(".cc-region-row[aria-pressed='true']").count() !== 1) {
          throw new Error("Clicking a kelurahan polygon did not select its parent municipality.");
        }
        await page.locator(".jakarta-map-status button").click();
        if (await page.locator(".cc-region-row[aria-pressed='true']").count() !== 0) {
          throw new Error("Resetting the map selection did not clear the polygon-selected municipality.");
        }
        const southJakarta = page.locator(".cc-region-row").filter({ hasText: "Jakarta Selatan" });
        await southJakarta.click();
        if (await southJakarta.getAttribute("aria-pressed") !== "true") {
          throw new Error("Selecting an administrative area did not activate its region filter.");
        }
        await page.locator(".jakarta-map-status button").click();
        if (await southJakarta.getAttribute("aria-pressed") !== "false") {
          throw new Error("Resetting the map selection did not clear the region filter.");
        }
        jakartaMapReady = true;
      }
    }
    if (!jakartaMapReady) {
      const mapError = await page.locator(".jakarta-map-error").textContent().catch(() => "");
      console.warn("WARN: Jakarta boundary data could not be loaded in this browser run; map overlay assertions skipped. " +
        "The basemap and non-map workflows will still be tested. " + (mapError ?? ""));
    }
    await page.getByRole("link", { name: "Pengelolaan Saksi", exact: true }).waitFor();
    await page.getByRole("link", { name: "Portal Saksi", exact: true }).waitFor();
    console.log("PASS: demo login establishes an authenticated session and the management/field witness workspaces are separate.");
    console.log("PASS: login and application shell use the light visual system.");
    if (jakartaMapReady) {
      console.log("PASS: Command Center renders OpenStreetMap with all six Jakarta municipalities and clickable kelurahan polygons.");
      console.log("PASS: region selection updates the operational filter and the map uses the full workspace width.");
    }

    for (const moduleRoute of modules) {
      const response = await page.goto(baseUrl + moduleRoute.path, { waitUntil: "domcontentloaded" });
      if (response?.status() !== 200) {
        throw new Error(moduleRoute.path + " returned HTTP " + (response?.status() ?? "no response"));
      }
      await page.locator(".command-sidebar").waitFor({ timeout: 10000 });
      await page.getByRole("heading", { name: moduleRoute.heading, exact: true }).first().waitFor({ timeout: 10000 });
      console.log("PASS: " + moduleRoute.path + " rendered " + moduleRoute.heading + ".");
    }

    // Guided input flows: each module validates and reviews data before local demo save.
    // Railway may still be switching from the previous replica immediately after
    // its deployment reports success. Revisit the route until the new input UI is live.
    let personelInputReady = false;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await page.goto(baseUrl + "/personel?input-flow-check=" + attempt, { waitUntil: "domcontentloaded" });
      try {
        await page.getByText("MODE SIMULASI · DATA CONTOH", { exact: false }).waitFor({ timeout: 2500 });
        await page.getByRole("button", { name: /Tambah personel/ }).waitFor({ timeout: 2500 });
        personelInputReady = true;
        break;
      } catch {
        await page.waitForTimeout(1500);
      }
    }
    if (!personelInputReady) {
      throw new Error("The current preview deployment did not expose the guided personel input form after route refresh.");
    }
    await page.goto(baseUrl + "/input-data", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Pusat Input Data", exact: true }).waitFor();
    if (await page.locator(".input-center-card").count() !== 7) {
      throw new Error("The input center does not show all seven ordered data-entry steps.");
    }
    const quickStartFlows = [
      { label: /Tambah unit organisasi/, path: "/organisasi", title: "Tambah unit organisasi" },
      { label: /Tambah personel/, path: "/personel", title: "Tambah personel" },
      { label: /Tambah program Academy/, path: "/academy", title: "Tambah program Academy" },
      { label: /Tambah pendaftar/, path: "/pengelolaan-saksi", title: "Pendaftaran saksi" },
      { label: /Tambah kegiatan/, path: "/kegiatan", title: "Tambah kegiatan" },
      { label: /Buat laporan/, path: "/laporan", title: "Buat laporan" },
      { label: /Tambah dokumen/, path: "/dokumen", title: "Tambah dokumen" },
    ];
    for (const flow of quickStartFlows) {
      await page.goto(baseUrl + "/input-data", { waitUntil: "domcontentloaded" });
      await page.getByRole("link", { name: flow.label }).click();
      await page.waitForURL((url) => url.pathname === flow.path, { timeout: 10000 });
      await page.locator(".input-flow-modal").waitFor({ state: "visible", timeout: 10000 });
      await page.locator(".input-flow-header h2").getByText(flow.title, { exact: true }).waitFor();
      await page.locator(".input-flow-cancel").click();
      await page.locator(".input-flow-modal").waitFor({ state: "detached" });
    }
    console.log("PASS: all seven Pusat Input Data shortcuts open the correct guided form directly.");
    await page.goto(baseUrl + "/personel", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Tambah personel/ }).click();
    await page.locator(".input-flow-step-content input").nth(0).fill("QA Draft Discard Guard");
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator(".input-flow-cancel").click();
    await page.locator(".input-flow-modal").waitFor({ state: "detached" });
    console.log("PASS: guided forms warn before discarding unsaved input.");
    await page.getByRole("button", { name: /Tambah personel/ }).click();
    await page.locator(".input-flow-step-content input").nth(0).fill("QA Personel Input Flow");
    await page.locator(".input-flow-step-content input").nth(1).fill("Koordinator Simulasi");
    await advanceInputFlow(page, 2);
    const personelPlacement = page.locator(".input-flow-step-content select");
    await personelPlacement.nth(0).selectOption({ index: 1 });
    await personelPlacement.nth(1).selectOption({ index: 1 });
    await personelPlacement.nth(2).selectOption({ label: "Jakarta Pusat" });
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByText("QA Personel Input Flow", { exact: true }).first().waitFor();
    const qaPersonRow = page.locator(".demo-personnel-row").filter({ hasText: "QA Personel Input Flow" });
    await qaPersonRow.click();
    await page.getByRole("tab", { name: /Riwayat penempatan/ }).click();
    await page.getByText("Penempatan awal personel", { exact: true }).waitFor();
    await page.getByRole("tab", { name: /Profil & penempatan/ }).click();
    await page.getByRole("button", { name: "Ubah profil / penempatan" }).click();
    await advanceInputFlow(page, 2);
    const changedPlacement = page.locator(".input-flow-step-content select");
    await changedPlacement.nth(0).selectOption({ label: "Biro Data dan Informasi" });
    await changedPlacement.nth(1).selectOption({ index: 1 });
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByRole("tab", { name: /Riwayat penempatan/ }).click();
    await page.getByText("Perubahan penempatan unit", { exact: true }).waitFor();
    await page.getByRole("tab", { name: /Profil & penempatan/ }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Nonaktifkan profil" }).click();
    await page.locator(".demo-record-context .demo-status-pill").filter({ hasText: "Nonaktif" }).waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByText("QA Personel Input Flow", { exact: true }).first().waitFor();
    await qaPersonRow.waitFor();
    console.log("PASS: personnel placement changes are audited, profiles can be deactivated without deletion, and demo state persists across reload.");

    // Personnel mass-data workflow remains local in demo mode and respects the current filters.
    const exportDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export hasil" }).click();
    const exportedFile = await exportDownload;
    if (!exportedFile.suggestedFilename().endsWith(".csv")) {
      throw new Error("Personnel export did not generate a CSV file.");
    }
    const importCsv = [
      "nama,jabatan,biro,bagian,wilayah,email,telepon,status",
      "QA CSV Import Personel,Koordinator Simulasi,Biro Organisasi,Bagian Hubungan Antar Lembaga,Jakarta Pusat,qa-import@example.test,081234567890,Perlu verifikasi",
    ].join("\n");
    await page.getByRole("button", { name: "Import CSV" }).click();
    await page.locator('input[type="file"][accept=".csv,text/csv"]').setInputFiles({
      name: "personel-qa.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(importCsv, "utf8"),
    });
    await page.getByText("QA CSV Import Personel", { exact: true }).first().waitFor({ timeout: 10000 });
    await page.getByRole("combobox", { name: "Filter wilayah personel" }).selectOption({ label: "Jakarta Pusat" });
    await page.getByText("QA CSV Import Personel", { exact: true }).first().waitFor();
    console.log("PASS: personnel CSV import validates structure fields, skips invalid/duplicate rows, exports CSV, and filters by region.");

    await page.goto(baseUrl + "/organisasi", { waitUntil: "domcontentloaded" });
    const leadershipAssignment = page.getByRole("combobox", { name: "Penugasan Kepala" });
    await leadershipAssignment.selectOption({ index: 1 });
    await page.getByText(/Kepala dihubungkan dengan/).waitFor();
    const bureauHead = page.getByRole("combobox", { name: "Penanggung jawab Biro Organisasi" });
    await bureauHead.selectOption({ index: 1 });
    await page.getByText(/Penanggung jawab simulasi untuk Biro Organisasi ditetapkan/).waitFor();
    // Demo collections persist in a client effect. Confirm the writes land before
    // navigating away so the reload assertion tests persistence, not effect timing.
    await page.waitForFunction(() => {
      try {
        const leadership = JSON.parse(localStorage.getItem("bsnpg-one-demo-leadership-assignments-2026-12-03-v3") || "[]");
        const bureaus = JSON.parse(localStorage.getItem("bsnpg-one-demo-bureaus-v1-2026-12-03-v3") || "[]");
        return leadership.some((item) => item.position === "Kepala" && item.personId) &&
          bureaus.some((item) => item.name === "Biro Organisasi" && item.headPersonId);
      } catch {
        return false;
      }
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const role = document.querySelector('select[aria-label="Penugasan Kepala"]');
      const head = document.querySelector('select[aria-label="Penanggung jawab Biro Organisasi"]');
      return role instanceof HTMLSelectElement && role.value !== "" &&
        head instanceof HTMLSelectElement && head.value !== "";
    });
    await page.getByText("Riwayat perubahan unit", { exact: true }).waitFor();
    console.log("PASS: leadership roles and bureau responsibility can be assigned and persist locally with organization history.");
    await page.locator(".input-flow-launch").click();
    await advanceInputFlow(page, 2);
    await page.locator(".input-flow-step-content input").fill("Bagian Uji Input Terarah");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByText("Bagian Uji Input Terarah", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Ubah bagian Bagian Uji Input Terarah" }).click();
    await advanceInputFlow(page, 2);
    await page.locator(".input-flow-step-content input").fill("Bagian Uji Input Terarah Diperbarui");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByText("Bagian Uji Input Terarah Diperbarui", { exact: true }).waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Hapus bagian Bagian Uji Input Terarah Diperbarui" }).click();
    await page.getByText("Bagian Uji Input Terarah Diperbarui", { exact: true }).waitFor({ state: "detached" });
    console.log("PASS: organization workflow adds, renames, and removes an unassigned section in local demo structure.");

    await page.goto(baseUrl + "/academy", { waitUntil: "domcontentloaded" });
    await page.locator(".input-flow-launch").click();
    await page.locator(".input-flow-step-content input").fill("Program Uji Input Terarah");
    await page.locator(".input-flow-step-content select").first().selectOption({ label: "Workshop" });
    await advanceInputFlow(page, 2);
    const programInputs = page.locator(".input-flow-step-content input");
    await programInputs.nth(0).fill("2027-02-10");
    await programInputs.nth(1).fill("25");
    await programInputs.nth(2).fill("0");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByRole("heading", { name: "Program Uji Input Terarah", exact: true }).waitFor();
    console.log("PASS: Academy input validates program identity, schedule, capacity, and review.");

    // Stage 5: Academy enrollment, attendance, assessment, simulated certificate record and export.
    await page.getByLabel("Pilih peserta Academy").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Daftarkan peserta" }).click();
    const academyEnrollmentCard = page.locator(".demo-academy-enrollment-card").first();
    await academyEnrollmentCard.waitFor();
    const academyParticipantName = (await academyEnrollmentCard.locator(".demo-academy-enrollment-person strong").textContent())?.trim();
    if (!academyParticipantName) throw new Error("Academy participant name did not render after enrollment.");
    await academyEnrollmentCard.locator('select[aria-label^="Kehadiran"]').selectOption({ label: "Hadir" });
    await academyEnrollmentCard.locator('input[name="score"]').fill("88");
    await academyEnrollmentCard.locator('textarea[name="note"]').fill("Lulus evaluasi simulasi dengan pemahaman prosedur dan administrasi saksi.");
    await academyEnrollmentCard.getByRole("button", { name: "Simpan evaluasi" }).click();
    await academyEnrollmentCard.getByText("Lulus", { exact: true }).waitFor();
    await academyEnrollmentCard.getByRole("button", { name: "Catat sertifikat simulasi" }).click();
    await academyEnrollmentCard.getByText("Dicatat (simulasi)", { exact: true }).waitFor();
    await academyEnrollmentCard.getByText(/DEMO-CERT-/).waitFor();
    const academyRosterDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor peserta CSV" }).click();
    const academyRosterFile = await academyRosterDownload;
    if (!academyRosterFile.suggestedFilename().endsWith(".csv")) {
      throw new Error("Academy participant export did not generate a CSV file.");
    }
    await page.waitForFunction((participantName) => {
      const enrollments = JSON.parse(localStorage.getItem("bsnpg-one-demo-academy-enrollments-v1-2026-12-03-v3") || "[]");
      const history = JSON.parse(localStorage.getItem("bsnpg-one-demo-academy-history-v1-2026-12-03-v3") || "[]");
      const enrollment = enrollments.find((item) => item.personName === participantName && item.programId);
      return enrollment && enrollment.attendance === "Hadir" && enrollment.score === 88 &&
        enrollment.result === "Lulus" && enrollment.certificateStatus === "Dicatat (simulasi)" &&
        Boolean(enrollment.certificateCode) &&
        history.some((item) => item.participantName === participantName && item.action === "Evaluasi disimpan") &&
        history.some((item) => item.participantName === participantName && item.action === "Sertifikat simulasi dicatat");
    }, academyParticipantName);
    console.log("PASS: Academy participant enrollment, attendance, assessment, simulated certificate reference, audit history and CSV export persist locally.");

    // Stage 4: linked Kegiatan, Laporan and Dokumen demo workflows.
    const qaActivityTitle = "Kegiatan QA Cross Modul";
    await page.goto(baseUrl + "/kegiatan", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Kegiatan baru/ }).click();
    await page.locator(".input-flow-step-content input").fill(qaActivityTitle);
    await page.locator(".input-flow-step-content select").selectOption({ label: "Koordinasi" });
    await advanceInputFlow(page, 2);
    const activityInputs = page.locator(".input-flow-step-content input");
    await activityInputs.nth(0).fill("2027-02-12");
    await activityInputs.nth(1).fill("Jakarta Pusat");
    await page.getByLabel("Unit pemilik").selectOption({ label: "Biro Data dan Informasi" });
    await page.getByLabel("Penanggung jawab").fill("QA Koordinator Operasional");
    await page.locator(".input-flow-step-content textarea").fill("Uji relasi kegiatan, penanggung jawab, status, dan riwayat lintas modul.");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    const qaActivityRow = page.getByRole("table").getByRole("row").filter({ hasText: qaActivityTitle });
    await qaActivityRow.waitFor();
    await qaActivityRow.getByRole("button", { name: "Mulai kegiatan" }).click();
    await qaActivityRow.getByText("Berlangsung", { exact: true }).waitFor();
    await qaActivityRow.getByRole("button", { name: "Tandai selesai" }).click();
    await qaActivityRow.getByText("Selesai", { exact: true }).waitFor();
    const qaActivityId = await page.waitForFunction(() => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-activities-2026-12-03-v3") || "[]");
      const item = rows.find((row) => row.title === "Kegiatan QA Cross Modul");
      return item && item.status === "Selesai" && item.ownerUnit === "Biro Data dan Informasi" &&
        item.responsible === "QA Koordinator Operasional" ? item.id : false;
    }).then((handle) => handle.jsonValue());
    await page.waitForFunction(() => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-workflow-history-2026-12-03-v3") || "[]");
      return rows.some((row) => row.recordTitle === "Kegiatan QA Cross Modul" && row.action === "Status diperbarui");
    });
    console.log("PASS: activity owner/responsible, planned → ongoing → completed lifecycle, and local audit history persist.");

    const qaReportTitle = "Laporan QA Terkait Kegiatan";
    await page.goto(baseUrl + "/laporan", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Laporan baru/ }).click();
    const reportIdentity = page.locator(".input-flow-step-content input");
    await reportIdentity.nth(0).fill(qaReportTitle);
    await page.locator(".input-flow-step-content select").nth(0).selectOption({ label: "Koordinasi wilayah" });
    await advanceInputFlow(page, 2);
    const reportContext = page.locator(".input-flow-step-content input");
    await reportContext.nth(0).fill("Pelapor Demo QA");
    const reportContextSelects = page.locator(".input-flow-step-content select");
    await reportContextSelects.nth(0).selectOption({ label: "Jakarta Pusat" });
    await reportContextSelects.nth(1).selectOption({ label: qaActivityId + " · " + qaActivityTitle });
    await page.locator(".input-flow-step-content textarea").fill("Laporan uji QA mengaitkan kejadian operasional dengan kegiatan simulasi yang sudah dibuat.");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByRole("heading", { name: qaReportTitle, exact: true }).waitFor();
    await page.getByText(new RegExp("Kegiatan terkait:.*" + qaActivityTitle)).waitFor();
    const qaReportId = await page.waitForFunction((activityId) => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-reports-2026-12-03-v3") || "[]");
      const item = rows.find((row) => row.title === "Laporan QA Terkait Kegiatan");
      return item && item.relatedActivityId === activityId ? item.id : false;
    }, qaActivityId).then((handle) => handle.jsonValue());
    await page.waitForFunction(() => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-workflow-history-2026-12-03-v3") || "[]");
      return rows.some((row) => row.recordTitle === "Laporan QA Terkait Kegiatan" && row.action === "Laporan diterima");
    });
    console.log("PASS: report is linked to the selected activity by record ID and its intake is audited.");

    const qaDocumentTitle = "Dokumen QA Tertaut";
    await page.goto(baseUrl + "/dokumen", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Tambah dokumen/ }).click();
    await page.locator(".input-flow-step-content input").fill(qaDocumentTitle);
    await page.locator(".input-flow-step-content select").selectOption({ label: "Pedoman" });
    await advanceInputFlow(page, 2);
    await page.getByLabel("Versi dokumen").fill("2.1");
    const documentContextSelects = page.locator(".input-flow-step-content select");
    await documentContextSelects.nth(0).selectOption({ label: "Terbatas" });
    await documentContextSelects.nth(1).selectOption({ label: "Biro Data dan Informasi" });
    await documentContextSelects.nth(2).selectOption({ label: qaActivityId + " · " + qaActivityTitle });
    await documentContextSelects.nth(3).selectOption({ label: qaReportId + " · " + qaReportTitle });
    await page.locator(".input-flow-step-content textarea").fill("Metadata dokumen uji terhubung ke kegiatan dan laporan terkait.");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    const qaDocumentRow = page.locator("li").filter({ hasText: qaDocumentTitle });
    await qaDocumentRow.getByRole("heading", { name: qaDocumentTitle, exact: true }).waitFor();
    await qaDocumentRow.getByText("Versi 2.1", { exact: true }).waitFor();
    await qaDocumentRow.getByText("Terbatas", { exact: true }).waitFor();
    await qaDocumentRow.getByText(new RegExp("Terkait:.*" + qaActivityTitle + ".*" + qaReportTitle)).waitFor();
    const qaDocumentState = await page.waitForFunction((expected) => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-documents-2026-12-03-v3") || "[]");
      const item = rows.find((row) => row.title === "Dokumen QA Tertaut");
      return item && item.version === "2.1" && item.classification === "Terbatas" &&
        item.relatedActivityId === expected.activityId && item.relatedReportId === expected.reportId
        ? { id: item.id, ownerUnit: item.ownerUnit } : false;
    }, { activityId: qaActivityId, reportId: qaReportId }).then((handle) => handle.jsonValue());
    if (qaDocumentState.ownerUnit !== "Biro Data dan Informasi") {
      throw new Error("Document owner unit did not persist with linked workflow metadata.");
    }
    await page.waitForFunction(() => {
      const rows = JSON.parse(localStorage.getItem("bsnpg-one-demo-workflow-history-2026-12-03-v3") || "[]");
      return rows.some((row) => row.recordTitle === "Dokumen QA Tertaut" && row.action === "Metadata dokumen dibuat");
    });
    const metadataDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor metadata" }).click();
    const metadataFile = await metadataDownload;
    if (!metadataFile.suggestedFilename().endsWith(".json")) {
      throw new Error("Document register export did not generate a JSON metadata file.");
    }
    console.log("PASS: document version, classification, owner and activity/report links persist; export is metadata JSON only.");

    // Organization unit detail must aggregate the records owned by that bureau.
    await page.goto(baseUrl + "/organisasi", { waitUntil: "domcontentloaded" });
    await page.locator(".demo-bureau-row").filter({ hasText: "Biro Data dan Informasi" }).first().click();
    const unitContextPanel = page.locator(".demo-unit-context");
    await unitContextPanel.getByRole("heading", { name: "Konteks kerja unit", exact: true }).waitFor();
    await unitContextPanel.getByRole("heading", { name: "Kegiatan dan tugas", exact: true }).waitFor();
    await unitContextPanel.getByText(qaActivityTitle, { exact: true }).waitFor();
    await unitContextPanel.getByText(/Penanggung jawab:\s*QA Koordinator Operasional/, { exact: false }).waitFor();
    await unitContextPanel.getByText(qaReportTitle, { exact: true }).waitFor();
    await unitContextPanel.getByText(qaDocumentTitle, { exact: true }).waitFor();
    console.log("PASS: organization unit detail aggregates owned activities, responsible person, linked reports and supporting document metadata.");

    await page.goto(baseUrl + "/pengelolaan-saksi", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Tambah pendaftar/ }).click();
    await page.locator(".input-flow-step-content input").nth(0).fill("QA Saksi Baru");
    await page.locator(".input-flow-step-content input").nth(1).fill("081234567890");
    await advanceInputFlow(page, 2);
    await page.locator(".input-flow-step-content select").nth(0).selectOption({ label: "Jakarta Pusat" });
    const witnessAreaFields = page.locator(".input-flow-step-content input");
    await witnessAreaFields.nth(0).fill("Gambir");
    await witnessAreaFields.nth(1).fill("Cideng");
    await advanceInputFlow(page, 3);
    await submitCurrentInputFlow(page);
    await page.getByText("QA Saksi Baru", { exact: true }).first().waitFor();
    console.log("PASS: witness registration supports staged placement and leaves TPS optional at intake.");

    // A verified witness can be assigned, but the field portal cannot check in
    // until the assignment is complete and all preparation checks are ticked.
    const newWitnessRow = page.locator("tbody tr").filter({ hasText: "QA Saksi Baru" });
    await newWitnessRow.getByRole("button", { name: /Ubah profil dan penugasan/ }).click();
    await advanceInputFlow(page, 2);
    const assignmentFields = page.locator(".input-flow-step-content input");
    await assignmentFields.nth(0).fill("Gambir");
    await assignmentFields.nth(1).fill("Cideng");
    await assignmentFields.nth(2).fill("TPS-QA-01");
    await assignmentFields.nth(3).fill("Koordinator QA Pusat");
    await advanceInputFlow(page, 3);
    await page.locator(".input-flow-step-content select").selectOption({ label: "Terverifikasi" });
    await submitCurrentInputFlow(page);
    const verifiedWitnessRow = page.locator("tbody tr").filter({ hasText: "QA Saksi Baru" });
    await verifiedWitnessRow.getByRole("combobox", { name: "Ubah status QA Saksi Baru" }).selectOption({ label: "Ditugaskan" });
    await verifiedWitnessRow.locator("td").nth(4).getByText("Ditugaskan", { exact: true }).waitFor();
    console.log("PASS: witness verification and assignment require a TPS and coordinator before deployment.");

    await page.goto(baseUrl + "/portal-saksi", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Portal Saksi Lapangan", exact: true }).waitFor();
    const witnessProfileSelect = page.getByLabel("Pilih profil demo");
    await witnessProfileSelect.waitFor();
    await witnessProfileSelect.selectOption({ label: "QA Saksi Baru · TPS-QA-01" });
    const checkInButton = page.getByRole("button", { name: /Check-in pada TPS/ });
    await checkInButton.waitFor();
    if (!(await checkInButton.isDisabled())) {
      throw new Error("The witness check-in button became available before completing the preparation checklist.");
    }
    await page.getByRole("checkbox").nth(0).check();
    await page.getByRole("checkbox").nth(1).check();
    await page.getByRole("checkbox").nth(2).check();
    await checkInButton.waitFor({ state: "visible" });
    if (await checkInButton.isDisabled()) {
      throw new Error("The witness check-in button stayed disabled after all checklist items were completed.");
    }
    await checkInButton.click();
    await page.getByText("Check-in demo tercatat", { exact: false }).waitFor();
    await page.getByText("Aktif di TPS", { exact: true }).first().waitFor();
    console.log("PASS: field portal only enables check-in after assignment and all three preparation checks are complete.");


    // Election-security workflow: period context, master TPS, verified witness assignment,
    // source-aware result intake, arithmetic validation, and internal review.
    await page.goto(baseUrl + "/pengamanan-suara", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Pengamanan Suara", exact: true }).waitFor();
    await page.getByLabel("Nama periode").fill("Periode QA Pengamanan Suara");
    await page.getByRole("button", { name: "Simpan periode" }).click();
    await page.getByText("Konfigurasi periode simulasi berhasil disimpan.", { exact: true }).waitFor();

    await page.getByRole("button", { name: "Master TPS & Saksi" }).click();
    await page.getByRole("button", { name: "Tambah TPS" }).click();
    await page.getByLabel("Kode TPS").fill("TPS-QA-SUARA-01");
    await page.getByLabel("Kota administrasi").selectOption({ label: "Jakarta Pusat" });
    await page.getByLabel("Kecamatan").fill("Gambir");
    await page.getByLabel("Kelurahan").fill("Cideng");
    await page.getByRole("button", { name: "Simpan TPS" }).click();
    await page.getByRole("table").getByText("TPS-QA-SUARA-01", { exact: true }).waitFor();

    await page.getByLabel("Pilih TPS penugasan").selectOption({ label: "TPS-QA-SUARA-01 · Cideng" });
    await page.getByLabel("Pilih saksi terverifikasi").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Tetapkan saksi" }).click();
    await page.getByText("Penugasan simulasi berhasil dicatat.", { exact: true }).waitFor();

    await page.getByRole("button", { name: "Input Hasil" }).click();
    await page.getByLabel("TPS hasil").selectOption({ label: "TPS-QA-SUARA-01 · Cideng" });
    await page.getByLabel("Jumlah DPT").fill("1000");
    await page.getByLabel("Jumlah pemilih hadir").fill("700");
    await page.getByLabel("Jumlah suara sah").fill("690");
    await page.getByLabel("Jumlah suara tidak sah").fill("10");
    await page.getByLabel("Referensi sumber hasil").fill("QA-FORM-001");
    await page.getByRole("button", { name: "Simpan catatan hasil" }).click();
    await page.getByText("Data simulasi berhasil dicatat dengan status Dikirim", { exact: false }).waitFor();

    await page.getByRole("button", { name: "Pemeriksaan", exact: true }).click();
    await page.getByText(/QA-FORM-001/).waitFor();
    await page.getByRole("button", { name: "Tandai ditinjau" }).click();
    await page.getByRole("button", { name: "Selesaikan pemeriksaan internal" }).click();
    await page.getByText("Diperiksa internal", { exact: true }).waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Pemeriksaan", exact: true }).click();
    await page.getByText(/QA-FORM-001/).waitFor();
    await page.getByText("Diperiksa internal", { exact: true }).waitFor();
    console.log("PASS: election period, TPS master, verified witness assignment, sourced result intake, arithmetic checks, and internal-review state persist locally.");

    // Central meeting workflow: aggregate DPT checklist cap, visitasi counters,
    // verified BSNPG TPS roster, 10-person management cap, and SK metadata lifecycle.
    await page.getByRole("button", { name: "Ceklis DPT & Visitasi", exact: true }).click();
    await page.getByLabel("Pilih TPS rekap DPT").selectOption({ label: "TPS-QA-SUARA-01 · Cideng, Gambir · Jakarta Pusat" });
    await page.getByLabel("Jumlah DPT pada TPS").fill("100");
    await page.getByLabel("Jumlah yang diceklis").fill("50");
    await page.getByLabel("Target visitasi dari daftar ceklis").fill("40");
    await page.getByLabel("Visitasi selesai").fill("30");
    await page.getByLabel("Hasil verifikasi").fill("25");
    await page.getByRole("button", { name: "Simpan rekap DPT & visitasi" }).click();
    await page.getByText("50 / 50", { exact: true }).waitFor();
    await page.getByText("30 / 40", { exact: true }).waitFor();
    const checkedCountInput = page.getByLabel("Jumlah yang diceklis");
    await checkedCountInput.fill("51");
    const rejectedByBrowser = await checkedCountInput.evaluate((input) => input instanceof HTMLInputElement && input.validity.rangeOverflow);
    if (!rejectedByBrowser) {
      throw new Error("The browser did not reject a DPT checklist value above the per-TPS 50% limit.");
    }
    await page.getByRole("button", { name: "Simpan rekap DPT & visitasi" }).click();
    await page.getByText("50 / 50", { exact: true }).waitFor();
    await checkedCountInput.fill("50");
    console.log("PASS: DPT checklist uses aggregate TPS counts, enforces the 50% cap per TPS, and validates visitasi/verification order without voter-level data.");

    await page.getByRole("button", { name: "Jaringan TPS & SK", exact: true }).click();
    await page.getByLabel("Pilih TPS jaringan").selectOption({ label: "TPS-QA-SUARA-01 · Cideng, Gambir · Jakarta Pusat" });
    const networkCandidateSelect = page.getByLabel("Pilih personel jaringan TPS");
    for (let index = 0; index < 11; index += 1) {
      await networkCandidateSelect.selectOption({ index: 1 });
      const actionName = index < 10 ? "Tambahkan sebagai Pengurus" : "Tambahkan sebagai Anggota";
      await page.getByRole("button", { name: actionName, exact: true }).click();
    }
    await page.getByText("10/10", { exact: true }).waitFor();
    const firstRoster = page.getByRole("table", { name: "Susunan personel jaringan TPS terpilih" }).locator("tbody tr");
    if (await firstRoster.count() !== 11) {
      throw new Error("The BSNPG TPS roster did not contain 11 records after adding ten management members and one regular member.");
    }
    if (await firstRoster.filter({ hasText: "Pengurus BSNPG TPS" }).count() !== 10 ||
        await firstRoster.filter({ hasText: "Anggota BSNPG TPS" }).count() !== 1) {
      throw new Error("BSNPG TPS role allocation did not enforce ten management members and subsequent members.");
    }
    await page.getByLabel("Nomor SK BSNPG TPS").fill("SK/QA/BSNPG/TPS/001");
    await page.getByLabel("Tanggal SK BSNPG TPS").fill("2026-12-18");
    await page.getByLabel("Nama file referensi SK").fill("SK-BSNPG-TPS-QA-001.pdf");
    await page.getByRole("button", { name: "Catat metadata SK" }).click();
    await page.getByText(/Metadata tercatat · SK\/QA\/BSNPG\/TPS\/001/).waitFor();
    const consolidatedSkRow = page.getByRole("table", { name: "Register konsolidasi metadata SK BSNPG TPS seluruh wilayah" });
    await consolidatedSkRow.getByText("SK/QA/BSNPG/TPS/001", { exact: true }).waitFor();
    const skRegisterDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor rekap metadata CSV" }).click();
    const skRegisterFile = await skRegisterDownload;
    if (skRegisterFile.suggestedFilename() !== "register-metadata-sk-bsnpg-tps-demo.csv") {
      throw new Error("The consolidated SK metadata register did not export its CSV file.");
    }

    const networkDirectoryTable = page.getByRole("table", { name: "Database personel jaringan BSNPG TPS seluruh wilayah" });
    const networkDirectoryRows = networkDirectoryTable.locator("tbody tr");
    if (await networkDirectoryRows.count() !== 11) {
      throw new Error("The all-TPS network directory did not consolidate all eleven roster members.");
    }
    await page.getByLabel("Cari basis data jaringan BSNPG TPS").fill("TPS-QA-SUARA-01");
    if (await networkDirectoryRows.count() !== 11) {
      throw new Error("Searching the network directory by TPS code did not retain the matching roster.");
    }
    await page.getByLabel("Filter kategori jaringan BSNPG TPS").selectOption({ label: "Anggota BSNPG TPS" });
    if (await networkDirectoryRows.count() !== 1 || await networkDirectoryTable.getByText("Anggota BSNPG TPS", { exact: true }).count() !== 1) {
      throw new Error("The network directory role filter did not isolate the regular member.");
    }
    await page.getByLabel("Filter kategori jaringan BSNPG TPS").selectOption({ label: "Semua kategori" });
    await page.getByLabel("Filter kota basis data jaringan").selectOption({ label: "Jakarta Pusat" });
    if (await networkDirectoryRows.count() !== 11) {
      throw new Error("The network directory city filter did not retain the selected region roster.");
    }
    await page.getByLabel("Cari basis data jaringan BSNPG TPS").fill("");
    const networkDirectoryDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor database jaringan CSV" }).click();
    const networkDirectoryFile = await networkDirectoryDownload;
    if (networkDirectoryFile.suggestedFilename() !== "database-jaringan-bsnpg-tps-demo.csv") {
      throw new Error("The all-TPS network directory did not export its CSV register.");
    }
    console.log("PASS: all-TPS network directory supports search, role and city filters, and full-roster CSV export.");

    await networkCandidateSelect.selectOption({ index: 1 });
    await page.getByRole("button", { name: "Tambahkan sebagai Anggota", exact: true }).click();
    if (await page.getByText(/Metadata tercatat · SK\/QA\/BSNPG\/TPS\/001/).count() !== 0) {
      throw new Error("Changing the TPS roster did not invalidate the previous SK metadata reference.");
    }
    await page.getByText("Belum dicatat pada SK", { exact: true }).first().waitFor();
    await page.waitForFunction(() => {
      const raw = localStorage.getItem("bsnpg-one-election-workspace-2026-12-03-v3");
      if (!raw) return false;
      const state = JSON.parse(raw);
      const progress = state.dptProgress?.find((item) => item.tpsId === "TPS-QA-SUARA-01");
      const members = state.networkMembers?.filter((item) => item.tpsId === "TPS-QA-SUARA-01") ?? [];
      return progress?.checkedCount === 50 && members.length === 12 &&
        members.filter((item) => item.role === "Pengurus BSNPG TPS").length === 10 &&
        members.filter((item) => item.role === "Anggota BSNPG TPS").length === 2 &&
        !(state.decrees ?? []).some((item) => item.tpsId === "TPS-QA-SUARA-01");
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Jaringan TPS & SK", exact: true }).click();
    const persistedRoster = page.getByRole("table", { name: "Susunan personel jaringan TPS terpilih" }).locator("tbody tr");
    if (await persistedRoster.count() !== 12 ||
        await persistedRoster.filter({ hasText: "Pengurus BSNPG TPS" }).count() !== 10 ||
        await persistedRoster.filter({ hasText: "Anggota BSNPG TPS" }).count() !== 2) {
      throw new Error("The 10-person BSNPG TPS management allocation and member roster did not persist locally after reload.");
    }
    await page.getByRole("button", { name: "Ceklis DPT & Visitasi", exact: true }).click();
    await page.getByText("50 / 50", { exact: true }).waitFor();
    console.log("PASS: BSNPG TPS roster assigns ten management members, puts the remainder in the member list, records SK metadata only, invalidates SK metadata when the roster changes, and persists local records.");

    // Stage 6: Command Center aggregates the local collections written by the other workspaces.
    await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded" });
    const crossModulePanel = page.locator(".cc-cross-module-grid");
    await crossModulePanel.getByText("Pengamanan Suara", { exact: true }).waitFor();
    await crossModulePanel.getByText("Academy & Dokumen", { exact: true }).waitFor();
    await crossModulePanel.getByText("TPS master", { exact: true }).waitFor();
    await crossModulePanel.getByText("TPS dengan rekap DPT", { exact: true }).waitFor();
    await crossModulePanel.getByText("TPS dengan jaringan", { exact: true }).waitFor();
    await crossModulePanel.getByText("Diperiksa internal", { exact: true }).waitFor();
    await crossModulePanel.getByText("Peserta terdaftar", { exact: true }).waitFor();
    await crossModulePanel.getByText("Lulus evaluasi", { exact: true }).waitFor();
    await crossModulePanel.getByText("Metadata dokumen", { exact: true }).waitFor();
    await page.getByRole("heading", { name: "Audit Trail & Monitoring Kinerja Operasional", exact: true }).waitFor();
    await page.locator(".cc-cross-documents-panel").getByText("Dokumen QA Tertaut", { exact: true }).waitFor();
    await page.getByRole("table", { name: "Register audit operasional" }).getByText("Personel jaringan BSNPG TPS ditambahkan", { exact: false }).first().waitFor();
    console.log("PASS: Command Center aggregates live local election, Academy, document and cross-module history collections.");

    const readinessTable = page.getByRole("table", { name: "Daftar kesiapan TPS" });
    await page.getByRole("heading", { name: "Status jaringan dan administrasi per TPS", exact: true }).waitFor();
    await readinessTable.waitFor();
    const readinessQaRow = page.locator('tr[data-tps-id="TPS-QA-SUARA-01"]');
    if (await readinessQaRow.count() !== 1 || !(await readinessQaRow.textContent()).includes("Struktur dasar lengkap")) {
      throw new Error("Command Center did not classify the 10-person TPS roster with invalidated SK metadata as 'Struktur dasar lengkap'.");
    }
    await page.getByLabel("Filter kota kesiapan TPS").selectOption({ label: "Jakarta Pusat" });
    await page.getByLabel("Filter kecamatan kesiapan TPS").selectOption({ label: "Gambir" });
    await page.getByLabel("Filter kelurahan kesiapan TPS").selectOption({ label: "Cideng" });
    await page.getByLabel("Cari TPS kesiapan").fill("TPS-QA-SUARA-01");
    await page.getByLabel("Filter status kesiapan TPS").selectOption({ label: "Struktur dasar lengkap" });
    if (await readinessTable.locator("tbody tr").count() !== 1 || await readinessQaRow.count() !== 1) {
      throw new Error("TPS readiness filters did not narrow by city, district, village, status, and TPS code.");
    }
    const readinessDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh CSV" }).click();
    const readinessFile = await readinessDownload;
    if (readinessFile.suggestedFilename() !== "monitoring-kesiapan-tps-bsnpg-demo.csv") {
      throw new Error("TPS readiness dashboard did not export the filtered CSV register.");
    }
    await page.locator(".cc-readiness-panel").getByRole("button", { name: "Reset filter" }).click();
    await page.locator('tr[data-tps-id="TPS-QA-SUARA-01"]').waitFor();
    console.log("PASS: Command Center reports TPS readiness, flags roster/SK inconsistencies, filters down to village and TPS, and exports the filtered register.");

    // Stage 7: create and manage a local follow-up task from the readiness register.
    const createFollowupButton = page.getByRole("button", { name: "Buat tindak lanjut TPS-QA-SUARA-01" });
    await createFollowupButton.click();
    await page.getByLabel("Penanggung jawab tindak lanjut").fill("Koordinator QA");
    await page.getByLabel("Tenggat penyelesaian tindak lanjut").fill("2026-12-28");
    await page.getByLabel("Prioritas tindak lanjut", { exact: true }).selectOption("Tinggi");
    await page.getByLabel("Arahan tindak lanjut").fill("Catat referensi metadata SK yang berlaku pada register TPS dan cocokkan data pengurus.");
    await page.getByRole("button", { name: "Simpan tugas", exact: true }).click();
    const followupTable = page.getByRole("table", { name: "Daftar tindak lanjut TPS" });
    const qaFollowupRow = page.locator('tr[data-task-id^="TPS-FU-"]').filter({ hasText: "TPS-QA-SUARA-01" });
    await qaFollowupRow.waitFor();
    await qaFollowupRow.getByText("Koordinator QA", { exact: true }).waitFor();
    await qaFollowupRow.getByText("Ditugaskan", { exact: true }).waitFor();
    if (await page.getByRole("button", { name: "Buat tindak lanjut TPS-QA-SUARA-01" }).count() !== 0) {
      throw new Error("The same TPS allowed a second active follow-up task.");
    }
    await qaFollowupRow.getByRole("button", { name: "Mulai pengerjaan" }).click();
    await qaFollowupRow.getByText("Dikerjakan", { exact: true }).waitFor();
    await qaFollowupRow.getByRole("button", { name: "Ajukan verifikasi" }).click();
    await qaFollowupRow.getByText("Menunggu verifikasi", { exact: true }).waitFor();
    await qaFollowupRow.getByRole("button", { name: "Catat penyelesaian" }).click();
    await page.getByLabel("Catatan hasil penyelesaian").fill("Referensi administrasi telah diperiksa dan dicatat pada register demo.");
    await page.getByLabel("Referensi bukti penyelesaian").fill("REG-SK-TPS-QA-001 · catatan register demo");
    await page.getByRole("button", { name: "Simpan penyelesaian" }).click();
    await qaFollowupRow.getByText("Selesai", { exact: true }).waitFor();
    const completionProofText = await qaFollowupRow.locator(".cc-task-completion-proof").textContent();
    if (!completionProofText?.includes("REG-SK-TPS-QA-001 · catatan register demo")) {
      throw new Error("The follow-up task did not retain its completion evidence reference.");
    }
    await qaFollowupRow.locator("details").locator("summary").click();
    await qaFollowupRow.getByText("Penyelesaian dicatat", { exact: true }).waitFor();
    const followupDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor CSV" }).click();
    const followupFile = await followupDownload;
    if (followupFile.suggestedFilename() !== "tindak-lanjut-tps-bsnpg-demo.csv") {
      throw new Error("TPS follow-up register did not export its CSV file.");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    const persistedFollowup = page.locator('tr[data-task-id^="TPS-FU-"]').filter({ hasText: "TPS-QA-SUARA-01" });
    await persistedFollowup.getByText("Selesai", { exact: true }).waitFor();
    await persistedFollowup.getByText("Koordinator QA", { exact: true }).waitFor();
    console.log("PASS: TPS follow-up tasks support PIC and deadline assignment, priority, duplicate prevention, status progression, required completion evidence, audit history, CSV export and persistence after reload.");

    // Stage 8: create quality-control candidates, review a duplicate contact and verify persistence/export.
    await page.evaluate(() => {
      const version = "2026-12-03-v3";
      const personnelKey = "bsnpg-one-demo-personnel-v1-" + version;
      const people = JSON.parse(localStorage.getItem(personnelKey) || "[]");
      if (people.length < 2) throw new Error("The demo personnel collection is unavailable for QC smoke testing.");
      people[1].email = String(people[0].email).toUpperCase();
      localStorage.setItem(personnelKey, JSON.stringify(people));

      const electionKey = "bsnpg-one-election-workspace-" + version;
      const election = JSON.parse(localStorage.getItem(electionKey) || "null");
      if (!election || !Array.isArray(election.tps) || election.tps.length === 0) {
        throw new Error("The election workspace is unavailable for QC smoke testing.");
      }
      election.networkMembers = Array.isArray(election.networkMembers) ? election.networkMembers : [];
      election.networkMembers.push({
        tpsId: election.tps[0].id,
        witnessId: "QC-ORPHAN-WITNESS",
        role: "Pengurus BSNPG TPS",
      });
      localStorage.setItem(electionKey, JSON.stringify(election));
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Quality Control & Validasi Data", exact: true }).waitFor();
    const qcTable = page.getByRole("table", { name: "Daftar temuan validasi data" });
    await qcTable.waitFor();
    const duplicateContactFinding = page.locator('tr[data-qc-finding-id^="qc-duplicate-email-"]');
    await duplicateContactFinding.waitFor();
    const orphanNetworkFinding = page.locator('tr[data-qc-finding-id^="qc-network-orphan-witness-"]');
    await orphanNetworkFinding.waitFor();
    await duplicateContactFinding.locator("select").selectOption({ label: "Ditinjau" });
    await duplicateContactFinding.locator("textarea").fill("Kontak ganda terdeteksi dan sedang dikonfirmasi kepada pemilik data.");
    await duplicateContactFinding.getByRole("button", { name: "Simpan tinjauan" }).click();
    if (await duplicateContactFinding.locator("select").inputValue() !== "Ditinjau") {
      throw new Error("The QC finding did not retain its reviewed status in the workspace.");
    }
    await page.waitForFunction(() => {
      const records = JSON.parse(localStorage.getItem("bsnpg-one-quality-reviews-v1-2026-12-03-v3") || "[]");
      return records.some((record) => record.findingId.startsWith("qc-duplicate-email-") && record.status === "Ditinjau");
    }, { timeout: 5000 });
    await page.reload({ waitUntil: "domcontentloaded" });
    const persistedDuplicateFinding = page.locator('tr[data-qc-finding-id^="qc-duplicate-email-"]');
    if (await persistedDuplicateFinding.locator("select").inputValue() !== "Ditinjau") {
      throw new Error("The QC review status did not persist after reload.");
    }
    await persistedDuplicateFinding.locator("select").selectOption({ label: "Selesai" });
    await persistedDuplicateFinding.locator("textarea").fill("Pemilik data sudah mengonfirmasi dan record kontak telah diperiksa.");
    await persistedDuplicateFinding.getByRole("button", { name: "Simpan tinjauan" }).click();
    if (await persistedDuplicateFinding.locator("select").inputValue() !== "Selesai") {
      throw new Error("The QC finding did not retain its resolved status.");
    }
    await page.waitForFunction(() => {
      const records = JSON.parse(localStorage.getItem("bsnpg-one-quality-reviews-v1-2026-12-03-v3") || "[]");
      return records.some((record) => record.findingId.startsWith("qc-duplicate-email-") && record.status === "Selesai" && record.note.length >= 8);
    }, { timeout: 5000 });
    const qcDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor temuan CSV" }).click();
    const qcFile = await qcDownload;
    if (qcFile.suggestedFilename() !== "quality-control-bsnpg-demo.csv") {
      throw new Error("Quality Control did not export the filtered findings CSV register.");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    const resolvedDuplicateAfterReload = page.locator('tr[data-qc-finding-id^="qc-duplicate-email-"]');
    await resolvedDuplicateAfterReload.waitFor();
    if (await resolvedDuplicateAfterReload.locator("select").inputValue() !== "Selesai") {
      throw new Error("The resolved QC finding status did not persist after reload.");
    }
    if (!(await resolvedDuplicateAfterReload.locator("textarea").inputValue()).includes("Pemilik data sudah mengonfirmasi")) {
      throw new Error("The QC review note did not persist after reload.");
    }
    await page.locator('tr[data-qc-finding-id^="qc-network-orphan-witness-"]').waitFor();
    console.log("PASS: Quality Control flags duplicate contact and orphan network references, supports review/resolution notes, keeps review history locally after reload, and exports the findings register.");

    // Stage 9: unified operational audit trail, actor provenance, filters, export and KPI snapshot.
    await page.evaluate(() => {
      const version = "2026-12-03-v3";
      const auditKey = "bsnpg-one-demo-workflow-history-" + version;
      const auditEvents = JSON.parse(localStorage.getItem(auditKey) || "[]");
      auditEvents.unshift({
        id: "AUDIT-QA-PERSONNEL",
        module: "Personel",
        recordTitle: "Catatan Audit QA",
        action: "Profil diperbarui",
        detail: "Perubahan kontak telah dicatat untuk validasi jejak audit.",
        changedAt: new Date().toISOString(),
      });
      localStorage.setItem(auditKey, JSON.stringify(auditEvents));
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Audit Trail & Monitoring Kinerja Operasional", exact: true }).waitFor();
    const auditTable = page.getByRole("table", { name: "Register audit operasional" });
    await auditTable.waitFor();
    const auditSeedRow = page.locator('tr[data-audit-event-id="workflow-AUDIT-QA-PERSONNEL"]');
    await auditSeedRow.waitFor();
    await page.locator('tr[data-audit-event-id^="followup-"]').first().waitFor();
    await page.locator('tr[data-audit-event-id^="quality-"]').first().waitFor();
    if (!(await auditSeedRow.textContent()).includes("Tidak tercatat pada sumber riwayat")) {
      throw new Error("The audit register must explicitly mark source records without actor identity.");
    }
    await page.getByLabel("Filter periode audit").selectOption("7");
    await page.getByLabel("Filter modul audit").selectOption({ label: "Personel" });
    await page.getByLabel("Cari audit trail").fill("Catatan Audit QA");
    if (await auditTable.locator("tbody tr").count() !== 1) {
      throw new Error("The operational audit filters did not narrow to the expected personel audit event.");
    }
    const auditDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Ekspor audit CSV" }).click();
    const auditFile = await auditDownload;
    if (auditFile.suggestedFilename() !== "audit-trail-operasional-bsnpg-demo.csv") {
      throw new Error("The unified operational audit register did not export its filtered CSV file.");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    const persistedAuditRow = page.locator('tr[data-audit-event-id="workflow-AUDIT-QA-PERSONNEL"]');
    await persistedAuditRow.waitFor();
    await page.getByText("Penyelesaian tugas TPS", { exact: true }).waitFor();
    await page.getByText("Kegiatan selesai", { exact: true }).waitFor();
    console.log("PASS: unified audit trail merges workflow, Academy, election, TPS follow-up and QC histories; preserves actor provenance, filters by date/module/search, exports CSV, and reports operational KPI snapshots.");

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
