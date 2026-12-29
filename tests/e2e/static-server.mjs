import { readFile, stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

/**
 * Strip only `upgrade-insecure-requests` for plain HTTP localhost testing
 * while preserving every other strict CSP directive from vercel.json verbatim.
 */
export function stripUpgradeInsecureRequests(cspValue) {
  return cspValue
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && part.toLowerCase() !== 'upgrade-insecure-requests')
    .join('; ');
}

function extractHeadersForSource(rules, source, stripUpgrade) {
  const rule = rules.find((entry) => entry.source === source);
  /** @type {Record<string, string>} */
  const headers = {};

  if (rule && Array.isArray(rule.headers)) {
    for (const entry of rule.headers) {
      if (typeof entry.key !== 'string' || typeof entry.value !== 'string') {
        continue;
      }
      if (stripUpgrade && entry.key.toLowerCase() === 'content-security-policy') {
        headers[entry.key] = stripUpgradeInsecureRequests(entry.value);
      } else {
        headers[entry.key] = entry.value;
      }
    }
  }

  return headers;
}

/**
 * Load global HTTP headers from vercel.json's `/(.*)` rule.
 * @param {string} vercelConfigPath
 * @param {{ stripUpgrade?: boolean }} [options]
 * @returns {Promise<Record<string, string>>}
 */
export async function loadVercelHeaders(vercelConfigPath, { stripUpgrade = true } = {}) {
  const raw = await readFile(vercelConfigPath, 'utf8');
  const config = JSON.parse(raw);
  const rules = Array.isArray(config.headers) ? config.headers : [];
  return extractHeadersForSource(rules, '/(.*)', stripUpgrade);
}

/**
 * Load global `/(.*)` and content-hashed `/_astro/(.*)` headers from vercel.json.
 * @param {string} vercelConfigPath
 * @param {{ stripUpgrade?: boolean }} [options]
 * @returns {Promise<{ globalHeaders: Record<string, string>; astroHeaders: Record<string, string> }>}
 */
export async function loadVercelHeaderSets(vercelConfigPath, { stripUpgrade = true } = {}) {
  const raw = await readFile(vercelConfigPath, 'utf8');
  const config = JSON.parse(raw);
  const rules = Array.isArray(config.headers) ? config.headers : [];
  return {
    globalHeaders: extractHeadersForSource(rules, '/(.*)', stripUpgrade),
    astroHeaders: extractHeadersForSource(rules, '/_astro/(.*)', stripUpgrade),
  };
}

async function isFile(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile();
  } catch {
    return false;
  }
}

function isInsideRoot(rootDir, targetPath) {
  const relative = path.relative(rootDir, targetPath);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * Resolve a request pathname against dist/ using Vercel cleanUrls=true, trailingSlash=false semantics,
 * enforcing strict path-traversal containment.
 */
export async function resolveStaticPath(distDir, requestPathname) {
  const rootDir = path.resolve(distDir);
  const fallback404 = path.join(rootDir, '404.html');

  if (typeof requestPathname !== 'string' || requestPathname.startsWith('//')) {
    return { filePath: fallback404, statusCode: 404 };
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestPathname);
  } catch {
    return { filePath: fallback404, statusCode: 404 };
  }

  if (decodedPath.includes('\0')) {
    return { filePath: fallback404, statusCode: 404 };
  }

  const normalized = decodedPath.replace(/\\/g, '/');
  const trimmed = normalized.replace(/^\/+/, '');

  const candidates = [];
  if (trimmed === '') {
    candidates.push(path.join(rootDir, 'index.html'));
  } else {
    const direct = path.resolve(rootDir, trimmed);
    if (!isInsideRoot(rootDir, direct)) {
      return { filePath: fallback404, statusCode: 404 };
    }
    candidates.push(direct);
    if (!path.extname(trimmed)) {
      const cleanHtml = path.resolve(rootDir, `${trimmed}.html`);
      const indexHtml = path.resolve(rootDir, trimmed, 'index.html');
      if (isInsideRoot(rootDir, cleanHtml)) candidates.push(cleanHtml);
      if (isInsideRoot(rootDir, indexHtml)) candidates.push(indexHtml);
    }
  }

  for (const candidate of candidates) {
    if (await isFile(candidate)) {
      return { filePath: candidate, statusCode: 200 };
    }
  }

  return { filePath: fallback404, statusCode: 404 };
}

export async function startStaticServer({
  distDir = path.resolve(process.cwd(), 'dist'),
  vercelConfigPath = path.resolve(process.cwd(), 'vercel.json'),
  port = Number(process.env.PORT ?? 4321),
  host = process.env.HOST ?? '127.0.0.1',
} = {}) {
  const { globalHeaders: securityHeaders, astroHeaders } = await loadVercelHeaderSets(
    vercelConfigPath,
    { stripUpgrade: true },
  );

  const server = http.createServer(async (req, res) => {
    try {
      const method = req.method ?? 'GET';
      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { ...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }

      const rawUrl = req.url ?? '/';
      let filePath;
      let statusCode;
      let isAstroAsset = false;

      if (rawUrl.startsWith('//')) {
        filePath = path.join(path.resolve(distDir), '404.html');
        statusCode = 404;
      } else {
        const url = new URL(rawUrl, `http://${host}:${port}`);
        ({ filePath, statusCode } = await resolveStaticPath(distDir, url.pathname));
        isAstroAsset = statusCode === 200 && url.pathname.startsWith('/_astro/');
      }

      if (!(await isFile(filePath))) {
        res.writeHead(404, { ...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
      const body = await readFile(filePath);
      const responseHeaders = isAstroAsset
        ? { ...securityHeaders, ...astroHeaders }
        : securityHeaders;

      res.writeHead(statusCode, {
        ...responseHeaders,
        'Content-Type': contentType,
        'Content-Length': String(body.byteLength),
      });

      if (method === 'HEAD') {
        res.end();
      } else {
        res.end(body);
      }
    } catch {
      res.writeHead(500, { ...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
    }
  });

  await new Promise((resolve) => {
    server.listen(port, host, resolve);
  });

  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  const url = `http://${host}:${actualPort}`;

  return {
    server,
    url,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  const { url } = await startStaticServer();
  console.log(`[static-server] Serving dist/ with vercel.json CSP headers at ${url}`);
}
