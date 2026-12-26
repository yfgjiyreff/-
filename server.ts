import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_CHARS = 40000;
const MAX_FETCH_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12000;

const VALID_STYLES = new Set<string>([
  'xianxia',
  'dark_fantasy',
  'litrpg',
  'royal_romance',
  'mystery_horror',
  'modern_web',
]);

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function extractRequestHost(req: Request): string {
  const forwarded = req.headers['x-forwarded-host'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded || req.headers.host || '';
  return raw.split(',')[0].trim().toLowerCase();
}

function isSameOriginStudioRequest(req: Request): boolean {
  if (req.headers['x-midad-client'] !== 'studio') return false;
  const host = extractRequestHost(req);
  if (!host) return false;

  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.referer;
  if (typeof referer === 'string' && referer.length > 0) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === host;
    } catch {
      return false;
    }
  }

  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (family === 6) {
    const norm = ip.toLowerCase();
    if (norm === '::1' || norm === '::') return true;
    if (norm.startsWith('fc') || norm.startsWith('fd') || norm.startsWith('fe80')) return true;
    if (norm.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(norm.slice(7));
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('رابط URL غير صالح.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('يُسمح فقط بروابط http أو https.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new Error('غير مسموح بالوصول إلى عناوين محلية أو داخلية.');
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('غير مسموح بالوصول إلى عنوان IP خاص أو محلي.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('تعذّر العثور على النطاق المطلوب.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('النطاق يشير إلى شبكة داخلية غير مسموح بها.');
    }
  }
  return parsed;
}

async function safePublicFetchText(
  initialUrl: string,
  acceptHeader = 'text/html,text/plain,application/json;q=0.9,*/*;q=0.5'
): Promise<{ finalUrl: string; contentType: string; body: string }> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop < 4; hop++) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: globalThis.Response;
    try {
      response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'AghilasReader/1.0 (+https://aghilas.app)',
          Accept: acceptHeader,
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get('location');
      if (!loc) throw new Error('إعادة توجيه غير صالحة من الخادم البعيد.');
      currentUrl = new URL(loc, safeUrl).toString();
      continue;
    }

    if (!response.ok) {
      throw new Error(`الخادم البعيد أرجع رمز خطأ HTTP ${response.status}.`);
    }

    const contentLength = Number(response.headers.get('content-length') || '0');
    if (contentLength > MAX_FETCH_BYTES) {
      throw new Error('حجم الصفحة يتجاوز الحد المسموح به (2 ميجابايت).');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('تعذّر قراءة محتوى الصفحة.');
    }
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_FETCH_BYTES) {
        await reader.cancel();
        throw new Error('حجم المحتوى يتجاوز الحد المسموح به (2 ميجابايت).');
      }
      chunks.push(value);
    }
    const merged = Buffer.concat(chunks);
    return {
      finalUrl: safeUrl.toString(),
      contentType: (response.headers.get('content-type') || '').toLowerCase(),
      body: merged.toString('utf8'),
    };
  }
  throw new Error('عدد عمليات إعادة التوجيه تجاوز الحد المسموح.');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    });
}

function extractNavLink(html: string, baseUrl: string, kind: 'next' | 'prev'): string | undefined {
  const relRegex = new RegExp(
    `<a[^>]+rel=["'][^"']*\\b${kind}\\b[^"']*["'][^>]+href=["']([^"']+)["']|<a[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*\\b${kind}\\b[^"']*["']`,
    'i'
  );
  const relMatch = html.match(relRegex);
  const candidate = relMatch?.[1] || relMatch?.[2];
  if (candidate) {
    try {
      return new URL(decodeHtmlEntities(candidate), baseUrl).toString();
    } catch {
      return undefined;
    }
  }

  const labelPattern =
    kind === 'next'
      ? /(?:next\s*chapter|next\s*page|^next$|الفصل التالي|التالي)/i
      : /(?:prev(?:ious)?\s*chapter|prev(?:ious)?\s*page|^prev(?:ious)?$|الفصل السابق|السابق)/i;
  const anchorRegex = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{1,120}?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null) {
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (text && labelPattern.test(text)) {
      try {
        const resolved = new URL(decodeHtmlEntities(match[1]), baseUrl);
        if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
          return resolved.toString();
        }
      } catch {
        // Ignore invalid anchor URL
      }
    }
  }
  return undefined;
}

function extractCleanChapterFromHtml(html: string, finalUrl: string): {
  title: string;
  paragraphs: string[];
  nextUrl?: string;
  prevUrl?: string;
} {
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeHtmlEntities(
    ((h1Match?.[1] || titleMatch?.[1] || 'فصل مستورد').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim()
  ).slice(0, 140);

  const nextUrl = extractNavLink(html, finalUrl, 'next');
  const prevUrl = extractNavLink(html, finalUrl, 'prev');

  let cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<(nav|footer|header|aside|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const articleMatch = cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (articleMatch && articleMatch[1].length > 300) {
    cleaned = articleMatch[1];
  } else {
    const mainMatch = cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (mainMatch && mainMatch[1].length > 300) {
      cleaned = mainMatch[1];
    }
  }

  const pMatches = cleaned.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
  let paragraphs = pMatches
    .map((p) =>
      decodeHtmlEntities(p.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ')).trim()
    )
    .filter((line) => line.length >= 2);

  if (paragraphs.length < 3) {
    const blockText = decodeHtmlEntities(
      cleaned
        .replace(/<(br|\/p|\/div|\/li|\/h[1-6])[^>]*>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
    );
    paragraphs = blockText
      .split(/\n+/)
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter((line) => line.length >= 10);
  }

  return {
    title,
    paragraphs: paragraphs.slice(0, 600),
    nextUrl,
    prevUrl,
  };
}

function splitPlainTextIntoChapters(rawText: string, maxChars = 14000): {
  title: string;
  paragraphs: string[];
  truncated: boolean;
} {
  let text = rawText.replace(/\r\n/g, '\n');
  const startMarker = text.search(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (startMarker >= 0) {
    const lineEnd = text.indexOf('\n', startMarker);
    if (lineEnd > 0) text = text.slice(lineEnd + 1);
  }
  const endMarker = text.search(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (endMarker > 0) {
    text = text.slice(0, endMarker);
  }

  text = text.trim();
  const truncated = text.length > maxChars;
  if (truncated) {
    const cutAt = text.lastIndexOf('\n\n', maxChars);
    text = text.slice(0, cutAt > 2000 ? cutAt : maxChars);
  }

  const paragraphs = text
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return {
    title: paragraphs[0]?.slice(0, 80) || 'نص مستورد',
    paragraphs: paragraphs.slice(0, 500),
    truncated,
  };
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Live Open Library + Project Gutenberg open-source public domain repository catalog
app.get('/api/sources/catalog', async (req: Request, res: Response) => {
  const q = sanitizeString(req.query.q, 100);
  const topic = sanitizeString(req.query.topic, 60);
  const pageRaw = Number(req.query.page || '1');
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 && pageRaw <= 50 ? Math.floor(pageRaw) : 1;

  const clauses = ['id_project_gutenberg:*'];
  if (topic) {
    clauses.push(`subject:"${topic.replace(/"/g, '')}"`);
  }
  if (q) {
    clauses.push(`(${q.replace(/"/g, '')})`);
  }

  const params = new URLSearchParams();
  params.set('q', clauses.join(' AND '));
  params.set('limit', '18');
  params.set('page', String(page));
  params.set('fields', 'key,title,author_name,subject,language,cover_i,id_project_gutenberg,edition_count');

  try {
    const fetched = await safePublicFetchText(
      `https://openlibrary.org/search.json?${params.toString()}`,
      'application/json'
    );
    const data = JSON.parse(fetched.body) as {
      numFound?: number;
      docs?: Array<{
        key?: string;
        title?: string;
        author_name?: string[];
        subject?: string[];
        language?: string[];
        cover_i?: number;
        id_project_gutenberg?: string[];
        edition_count?: number;
      }>;
    };

    const items = (data.docs || [])
      .filter((doc) => Array.isArray(doc.id_project_gutenberg) && doc.id_project_gutenberg.length > 0)
      .slice(0, 18)
      .map((doc) => {
        const rawGutenbergId = (doc.id_project_gutenberg || [])[0] || '';
        const cleanId = rawGutenbergId.replace(/[^0-9]/g, '');
        const textUrl = cleanId ? `https://www.gutenberg.org/cache/epub/${cleanId}/pg${cleanId}.txt` : '';
        const epubUrl = cleanId ? `https://www.gutenberg.org/ebooks/${cleanId}.epub.images` : '';
        const coverUrl =
          typeof doc.cover_i === 'number' && doc.cover_i > 0
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : '';

        return {
          id: cleanId || (doc.key || '').replace(/\W+/g, ''),
          title: sanitizeString(doc.title, 180) || 'بدون عنوان',
          author:
            (doc.author_name || [])
              .slice(0, 2)
              .map((a) => sanitizeString(a, 80))
              .filter(Boolean)
              .join('، ') || 'مؤلف غير محدد',
          subjects: (doc.subject || []).slice(0, 3),
          languages: (doc.language || ['en']).slice(0, 2).map((l) => (l === 'eng' ? 'en' : l.slice(0, 2))),
          downloadCount: doc.edition_count || 0,
          coverUrl,
          textUrl,
          epubUrl,
        };
      });

    res.json({
      source: 'openlibrary-gutenberg',
      count: data.numFound || items.length,
      page,
      hasNext: page * 18 < (data.numFound || 0),
      items,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'تعذّر الاتصال بمستودع الكتب المفتوح حالياً.',
      code: 'SOURCE_UNAVAILABLE',
    });
  }
});

// Safe SSRF-protected web chapter & text extractor
app.post('/api/sources/fetch-url', async (req: Request, res: Response) => {
  if (!isSameOriginStudioRequest(req)) {
    res.status(403).json({ error: 'هذا المسار مخصص لواجهة تطبيق أغيلاس.', code: 'FORBIDDEN' });
    return;
  }

  const rawUrl = sanitizeString((req.body || {}).url, 1000);
  if (!rawUrl) {
    res.status(400).json({ error: 'يرجى إدخال رابط URL صالح للفصل.', code: 'INVALID_URL' });
    return;
  }

  try {
    const fetched = await safePublicFetchText(rawUrl);
    if (fetched.contentType.includes('text/plain')) {
      const parsed = splitPlainTextIntoChapters(fetched.body, 22000);
      res.json({
        url: fetched.finalUrl,
        title: parsed.title,
        paragraphs: parsed.paragraphs,
        content: parsed.paragraphs.join('\n\n'),
        truncated: parsed.truncated,
      });
      return;
    }

    const extracted = extractCleanChapterFromHtml(fetched.body, fetched.finalUrl);
    if (extracted.paragraphs.length === 0) {
      res.status(422).json({
        error: 'لم يتم العثور على فقرات قابلة للقراءة في هذه الصفحة.',
        code: 'NO_CONTENT',
      });
      return;
    }
    res.json({
      url: fetched.finalUrl,
      title: extracted.title,
      paragraphs: extracted.paragraphs,
      content: extracted.paragraphs.join('\n\n'),
      nextUrl: extracted.nextUrl,
      prevUrl: extracted.prevUrl,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'تعذّر جلب الصفحة المطلوبة.',
      code: 'FETCH_FAILED',
    });
  }
});

// Safe custom JSON repository catalog fetcher
app.post('/api/sources/fetch-repo', async (req: Request, res: Response) => {
  if (!isSameOriginStudioRequest(req)) {
    res.status(403).json({ error: 'هذا المسار مخصص لواجهة تطبيق أغيلاس.', code: 'FORBIDDEN' });
    return;
  }

  const rawUrl = sanitizeString((req.body || {}).url, 1000);
  if (!rawUrl) {
    res.status(400).json({ error: 'يرجى إدخال رابط مستودع JSON صالح.', code: 'INVALID_URL' });
    return;
  }

  try {
    const fetched = await safePublicFetchText(rawUrl, 'application/json');
    const json = JSON.parse(fetched.body) as {
      name?: string;
      description?: string;
      version?: string;
      books?: Array<{
        id?: string;
        title?: string;
        author?: string;
        summary?: string;
        language?: string;
        style?: string;
        chapters?: Array<{ title?: string; url?: string; content?: string }>;
      }>;
    };

    if (!Array.isArray(json.books)) {
      res.status(422).json({
        error: 'ملف المستودع لا يحتوي على قائمة books صالحة.',
        code: 'INVALID_REPO_SCHEMA',
      });
      return;
    }

    const books = json.books.slice(0, 50).map((b, idx) => ({
      id: sanitizeString(b.id, 80) || `repo-book-${idx}`,
      title: sanitizeString(b.title, 180) || 'رواية بدون عنوان',
      author: sanitizeString(b.author, 100) || 'مؤلف غير محدد',
      summary: sanitizeString(b.summary, 400),
      language: sanitizeString(b.language, 16) || 'en',
      style: typeof b.style === 'string' && VALID_STYLES.has(b.style) ? b.style : 'xianxia',
      chapters: Array.isArray(b.chapters)
        ? b.chapters.slice(0, 200).map((ch, cIdx) => ({
            title: sanitizeString(ch.title, 140) || `الفصل ${cIdx + 1}`,
            url: sanitizeString(ch.url, 1000) || undefined,
            content: sanitizeString(ch.content, MAX_TEXT_CHARS) || undefined,
          }))
        : [],
    }));

    res.json({
      name: sanitizeString(json.name, 100) || 'مستودع مخصص',
      description: sanitizeString(json.description, 260),
      version: sanitizeString(json.version, 24) || '1.0',
      books,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'تعذّر قراءة المستودع المخصص.',
      code: 'REPO_FETCH_FAILED',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aghilas Reader server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Aghilas server:', err);
  process.exit(1);
});
