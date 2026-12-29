import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { startStaticServer } from '../tests/e2e/static-server.mjs';

export const DEFAULT_ROUTES = [
  '/',
  '/projects/kedai-paradise-pos',
  '/projects/kharismart-android-pos',
  '/projects/mediaverse',
  '/projects/slinga-flood-ews',
  '/projects/k24klik-flutter-redesign',
  '/projects/godot-gamedev-exhibition',
  '/id',
  '/ar',
  '/id/projects/slinga-flood-ews',
  '/ar/projects/slinga-flood-ews',
];

export const DEFAULT_THRESHOLDS = {
  performance: 95,
  accessibility: 95,
  bestPractices: 95,
  seo: 95,
  maxCls: 0,
};

/**
 * Reserve an ephemeral free TCP port on 127.0.0.1.
 * @returns {Promise<number>}
 */
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

/**
 * Wait until Chromium's CDP HTTP endpoint responds on localhost.
 * @param {number} port
 * @param {number} timeoutMs
 */
async function waitForCdpReady(port, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  const endpoint = `http://127.0.0.1:${port}/json/version`;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) {
        return;
      }
    } catch {
      // Browser still starting up
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out waiting for Chromium CDP on port ${port}`);
}

/**
 * Launch Playwright's bundled Chromium directly with an isolated temp profile for Lighthouse.
 */
async function launchLighthouseBrowser() {
  const port = await getFreePort();
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-lh-profile-'));
  const executablePath = chromium.executablePath();

  const child = spawn(
    executablePath,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-sandbox',
    ],
    {
      stdio: 'ignore',
      windowsHide: true,
    },
  );

  try {
    await waitForCdpReady(port);
  } catch (error) {
    child.kill();
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
    throw error;
  }

  return {
    port,
    close: async () => {
      if (!child.killed) {
        child.kill();
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 2_000);
          child.once('exit', () => {
            clearTimeout(timer);
            resolve();
          });
        });
      }
      await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
    },
  };
}

function toScore(category) {
  return Math.round((category?.score ?? 0) * 100);
}

/**
 * Run Lighthouse Mobile & Desktop audits against the strict-CSP static server.
 * @param {{
 *   routes?: readonly string[],
 *   presets?: readonly ('mobile' | 'desktop')[],
 *   thresholds?: typeof DEFAULT_THRESHOLDS,
 * }} [options]
 */
export async function runLighthouseAudit({
  routes = DEFAULT_ROUTES,
  presets = ['mobile', 'desktop'],
  thresholds = DEFAULT_THRESHOLDS,
} = {}) {
  const server = await startStaticServer({ port: 0, host: '127.0.0.1' });
  const browser = await launchLighthouseBrowser();
  /** @type {Array<{
   *   route: string,
   *   preset: 'mobile' | 'desktop',
   *   performance: number,
   *   accessibility: number,
   *   bestPractices: number,
   *   seo: number,
   *   cls: number,
   *   passed: boolean,
   *   failures: string[],
   * }>} */
  const rows = [];

  try {
    for (const preset of presets) {
      for (const route of routes) {
        const targetUrl = `${server.url}${route}`;
        const flags = {
          port: browser.port,
          output: 'json',
          logLevel: 'error',
          onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        };

        const config = preset === 'desktop' ? desktopConfig : undefined;
        const result = await lighthouse(targetUrl, flags, config);
        if (!result?.lhr) {
          throw new Error(`Lighthouse returned empty LHR for ${preset} ${route}`);
        }

        const { categories, audits } = result.lhr;
        const performance = toScore(categories.performance);
        const accessibility = toScore(categories.accessibility);
        const bestPractices = toScore(categories['best-practices']);
        const seo = toScore(categories.seo);
        const clsRaw = audits['cumulative-layout-shift']?.numericValue ?? 1;
        const cls = Number(clsRaw.toFixed(4));

        /** @type {string[]} */
        const failures = [];
        if (performance < thresholds.performance) {
          failures.push(`Perf ${performance} < ${thresholds.performance}`);
        }
        if (accessibility < thresholds.accessibility) {
          failures.push(`A11y ${accessibility} < ${thresholds.accessibility}`);
        }
        if (bestPractices < thresholds.bestPractices) {
          failures.push(`BP ${bestPractices} < ${thresholds.bestPractices}`);
        }
        if (seo < thresholds.seo) {
          failures.push(`SEO ${seo} < ${thresholds.seo}`);
        }
        if (cls > thresholds.maxCls) {
          failures.push(`CLS ${cls} > ${thresholds.maxCls}`);
        }

        // Capture failing non-1.0 audits for actionable diagnostics if any threshold fails
        if (failures.length > 0) {
          for (const [id, audit] of Object.entries(audits)) {
            if (audit && typeof audit.score === 'number' && audit.score < 0.9) {
              failures.push(`audit:${id}=${audit.score.toFixed(2)}`);
            }
          }
        }

        rows.push({
          route,
          preset,
          performance,
          accessibility,
          bestPractices,
          seo,
          cls,
          passed: failures.length === 0,
          failures,
        });
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  return {
    rows,
    passed: rows.every((row) => row.passed),
  };
}

async function runCli() {
  const customRoutes = process.argv.slice(2).filter((arg) => arg.startsWith('/'));
  const routes = customRoutes.length > 0 ? customRoutes : DEFAULT_ROUTES;

  console.log(`\nRunning Lighthouse Audit (Mobile & Desktop) across ${routes.length} routes...`);
  const { rows, passed } = await runLighthouseAudit({ routes });

  console.log(
    '\nPreset   Route                                 Perf  A11y   BP   SEO    CLS     Status',
  );
  console.log(
    '---------------------------------------------------------------------------------------',
  );
  for (const row of rows) {
    const status = row.passed ? 'PASS' : 'FAIL';
    console.log(
      `${row.preset.padEnd(8)} ${row.route.padEnd(37)} ${String(row.performance).padStart(4)}  ${String(row.accessibility).padStart(4)}  ${String(row.bestPractices).padStart(4)}  ${String(row.seo).padStart(4)}  ${row.cls.toFixed(3).padStart(6)}  ${status}`,
    );
    if (!row.passed) {
      console.error(`         -> ${row.failures.join(' | ')}`);
    }
  }
  console.log(
    '---------------------------------------------------------------------------------------',
  );

  if (!passed) {
    console.error('[FAIL] One or more Lighthouse thresholds (95-100 / CLS = 0.000) failed.\n');
    process.exitCode = 1;
    return;
  }

  console.log(
    '[PASS] All routes met Lighthouse 95-100 across all 4 categories with CLS = 0.000.\n',
  );
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  await runCli();
}
