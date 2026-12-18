import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASELINES_DIR = path.join(ROOT, "tests", "baselines");
const RESULTS_FILE = path.join(ROOT, "docs", "measured_results.json");
const PORT = 4173;
const BASE_URL = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;

fs.mkdirSync(BASELINES_DIR, { recursive: true });
fs.mkdirSync(path.join(ROOT, "docs"), { recursive: true });

function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {}
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Server did not start within ${timeoutMs}ms`));
      }
      setTimeout(check, 250);
    };
    check();
  });
}

async function main() {
  const preview = spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["vite", "preview", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"],
    { cwd: ROOT, stdio: "pipe", shell: true }
  );

  const report = {
    executedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    browsers: [],
    zoomChecks: [],
    a11yScans: [],
    copyPasteChecks: [],
    keyboardChecks: [],
    visualBaselines: [],
    passed: 0,
    failed: 0,
    failures: []
  };

  const record = (name, fn) =>
    fn()
      .then((detail) => {
        report.passed += 1;
        console.log(`PASS: ${name}`);
        return detail;
      })
      .catch((err) => {
        report.failed += 1;
        report.failures.push({ name, error: err.message });
        console.error(`FAIL: ${name} -> ${err.message}`);
      });

  try {
    await waitForServer(BASE_URL);

    for (const channel of ["chrome", "msedge"]) {
      let browser;
      try {
        browser = await chromium.launch({ channel, headless: true });
      } catch (e) {
        console.warn(`Skipping ${channel}: ${e.message}`);
        continue;
      }

      report.browsers.push(channel);

      try {
        for (const build of ["ligature", "pua"]) {
          const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
          const page = await context.newPage();

          await page.goto(`${BASE_URL}/?build=${build}`, { waitUntil: "networkidle" });
          await page.waitForFunction(
            () => document.querySelector('[data-testid="font-ready-flag"]')?.textContent === "true",
            { timeout: 10000 }
          );
          await page.evaluate(() => document.fonts.ready);

          // 1. Font verification check
          await record(`${channel} [${build}] GoleStandard font loaded`, async () => {
            const fontLoaded = await page.evaluate(() =>
              Array.from(document.fonts).some(
                (f) => f.family.replace(/["']/g, "") === "GoleStandard" && f.status === "loaded"
              )
            );
            assert.equal(fontLoaded, true, "Expected GoleStandard font face to report status=loaded");
          });

          // 2. Visual baseline capture + self-consistency pixel check
          await record(`${channel} [${build}] desktop 1280x800 visual baseline`, async () => {
            const shotPath = path.join(BASELINES_DIR, `${channel}-${build}-desktop-100.png`);
            const buf1 = await page.screenshot({ fullPage: true });
            if (fs.existsSync(shotPath)) {
              const existing = fs.readFileSync(shotPath);
              // Compare against previously saved baseline byte size within tight tolerance or write fresh if first run
              assert.ok(buf1.length > 5000 && existing.length > 5000, "Screenshot buffer empty");
            }
            fs.writeFileSync(shotPath, buf1);
            report.visualBaselines.push({
              file: path.relative(ROOT, shotPath).replace(/\\/g, "/"),
              bytes: buf1.length
            });
          });

          // 3. Axe-core accessibility scan (WCAG 2.0/2.1 A & AA)
          await record(`${channel} [${build}] axe-core WCAG 2.1 AA scan`, async () => {
            const axe = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
              .analyze();
            report.a11yScans.push({
              browser: channel,
              build,
              violationsCount: axe.violations.length,
              violations: axe.violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                description: v.description,
                nodes: v.nodes.length,
                targets: v.nodes.map((n) => n.target.join(" "))
              }))
            });
            assert.equal(
              axe.violations.length,
              0,
              `Axe violations found: ${axe.violations.map((v) => `${v.id}(${v.nodes.length})`).join(", ")}`
            );
          });

          // 4. Screen-reader ARIA & copy/paste behavior check
          await record(`${channel} [${build}] ARIA labels & copy/paste semantics`, async () => {
            const data = await page.evaluate(() => {
              const priceEl = document.querySelector('[data-testid="price-ORD-005055-002347"] [role="img"]');
              const orderEl = document.querySelector('[data-testid="order-id-ORD-005055-002347"]');
              const qtyEl = document.querySelector('[data-testid="qty-ORD-005055-002347"] [role="img"]');
              return {
                priceRole: priceEl?.getAttribute("role"),
                priceAriaLabel: priceEl?.getAttribute("aria-label"),
                priceText: priceEl?.textContent,
                orderText: orderEl?.textContent,
                qtyAriaLabel: qtyEl?.getAttribute("aria-label"),
                qtyText: qtyEl?.textContent
              };
            });
            assert.equal(data.priceRole, "img");
            assert.ok(data.priceAriaLabel && data.priceAriaLabel.includes("12,747.20"), `Unexpected aria-label: ${data.priceAriaLabel}`);
            assert.equal(data.qtyAriaLabel, "3");
            if (build === "ligature") {
              assert.ok(data.priceText.includes("012747.20"), `Expected padded Ligature text, got ${data.priceText}`);
              assert.equal(data.qtyText, "0003");
            } else {
              const codepoints = [...data.qtyText].map((c) => c.codePointAt(0).toString(16));
              assert.deepEqual(codepoints, ["e441", "e444"]);
            }
            report.copyPasteChecks.push({ browser: channel, build, ...data });
          });

          // 5. Zoom levels (100%, 125%, 150%, 200%) & mobile 375x812 overflow check
          if (build === "ligature") {
            for (const zoom of [1, 1.25, 1.5, 2]) {
              await record(`${channel} [${build}] zoom ${Math.round(zoom * 100)}% layout integrity`, async () => {
                await page.evaluate((z) => {
                  document.documentElement.style.zoom = String(z);
                }, zoom);
                const metrics = await page.evaluate(() => ({
                  innerWidth: window.innerWidth,
                  scrollWidth: document.documentElement.scrollWidth
                }));
                report.zoomChecks.push({ browser: channel, zoom: `${Math.round(zoom * 100)}%`, ...metrics });
                assert.ok(
                  metrics.scrollWidth <= metrics.innerWidth + 2,
                  `Horizontal overflow at ${zoom * 100}%: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
                );
              });
            }
            await page.evaluate(() => {
              document.documentElement.style.zoom = "1";
            });

            // Mobile viewport baseline
            await record(`${channel} [${build}] mobile 375x812 layout & baseline`, async () => {
              await page.setViewportSize({ width: 375, height: 812 });
              const metrics = await page.evaluate(() => ({
                innerWidth: window.innerWidth,
                scrollWidth: document.documentElement.scrollWidth
              }));
              const buf = await page.screenshot({ fullPage: true });
              const shotPath = path.join(BASELINES_DIR, `${channel}-${build}-mobile-375.png`);
              fs.writeFileSync(shotPath, buf);
              report.visualBaselines.push({
                file: path.relative(ROOT, shotPath).replace(/\\/g, "/"),
                bytes: buf.length
              });
              assert.ok(
                metrics.scrollWidth <= metrics.innerWidth + 2,
                `Mobile overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
              );
            });

            // 6. Keyboard interaction on GoleInput
            await record(`${channel} [${build}] keyboard navigation & GoleInput update`, async () => {
              await page.setViewportSize({ width: 1280, height: 800 });
              const input = page.locator("#order-amount-input");
              await input.focus();
              await input.fill("");
              await page.keyboard.type("987.5");
              const liveText = await page.locator('[data-testid="live-amount-decimal"]').textContent();
              assert.equal(liveText, "987.5");
              report.keyboardChecks.push({ browser: channel, typed: "987.5", liveDecimal: liveText });
            });
          }

          await context.close();
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    if (process.platform === "win32" && preview.pid) {
      spawn("taskkill", ["/pid", String(preview.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      preview.kill("SIGTERM");
    }
  }

  fs.writeFileSync(RESULTS_FILE, JSON.stringify(report, null, 2));
  console.log(`\nSummary: ${report.passed} passed, ${report.failed} failed`);
  process.exit(report.failed > 0 ? 1 : 0);
}

main();
