import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const MAX_TOTAL_GZIP_BYTES = 10_240; // 10 KiB strict client JS budget (docs/SPEC.md)

/**
 * Recursively list all .js and .mjs files inside a directory.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function listJsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  /** @type {string[]} */
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listJsFiles(fullPath)));
    } else if (entry.isFile() && /\.(?:m?js)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

/**
 * Measure raw and gzipped (level 9) client JS budgets across a built static directory.
 * @param {string} distDir
 * @param {{ maxGzipBytes?: number }} [options]
 */
export async function measureDistJsBudgets(distDir, { maxGzipBytes = MAX_TOTAL_GZIP_BYTES } = {}) {
  const resolvedDir = path.resolve(distDir);
  const info = await stat(resolvedDir).catch(() => null);
  if (!info?.isDirectory()) {
    throw new Error(`Build output directory not found: ${resolvedDir}`);
  }

  const jsPaths = await listJsFiles(resolvedDir);
  /** @type {Array<{ relativePath: string, rawBytes: number, gzipBytes: number }>} */
  const files = [];

  for (const filePath of jsPaths) {
    const content = await readFile(filePath);
    const gzipBytes = gzipSync(content, { level: 9 }).byteLength;
    files.push({
      relativePath: path.relative(resolvedDir, filePath).replace(/\\/g, '/'),
      rawBytes: content.byteLength,
      gzipBytes,
    });
  }

  files.sort((a, b) => b.gzipBytes - a.gzipBytes || a.relativePath.localeCompare(b.relativePath));

  const totalRawBytes = files.reduce((sum, item) => sum + item.rawBytes, 0);
  const totalGzipBytes = files.reduce((sum, item) => sum + item.gzipBytes, 0);
  const passed = files.length > 0 && totalGzipBytes < maxGzipBytes;

  return {
    files,
    totalRawBytes,
    totalGzipBytes,
    maxGzipBytes,
    passed,
  };
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(2)} KiB`;
}

async function runCli() {
  const targetDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), 'dist');

  try {
    const report = await measureDistJsBudgets(targetDir);

    console.log(`\nClient JS Budget Audit (${targetDir})`);
    console.log('------------------------------------------------------------------------');
    for (const item of report.files) {
      console.log(
        `  ${item.relativePath.padEnd(54)} ${String(item.rawBytes).padStart(6)} B raw | ${String(item.gzipBytes).padStart(5)} B gz`,
      );
    }
    console.log('------------------------------------------------------------------------');
    console.log(
      `  TOTAL (${report.files.length} files): ${formatKiB(report.totalRawBytes)} raw | ${formatKiB(report.totalGzipBytes)} (${report.totalGzipBytes} B) gz / limit < ${formatKiB(report.maxGzipBytes)} (${report.maxGzipBytes} B)`,
    );

    if (report.files.length === 0) {
      console.error('[FAIL] No client JS files found in target directory (is dist/ built?).');
      process.exitCode = 1;
      return;
    }

    if (!report.passed) {
      console.error(
        `[FAIL] Total gzipped client JS (${report.totalGzipBytes} B) reached or exceeded budget (${report.maxGzipBytes} B).`,
      );
      process.exitCode = 1;
      return;
    }

    const headroom = report.maxGzipBytes - report.totalGzipBytes;
    console.log(`[PASS] Client JS budget respected with ${formatKiB(headroom)} headroom.\n`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[FAIL] ${message}`);
    process.exitCode = 1;
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  await runCli();
}
