import JSZip from 'jszip';
import type { NovelBook, NovelChapter } from '../types';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function htmlToCleanParagraphs(html: string): { title: string; content: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, nav, head').forEach((el) => el.remove());

  const h = doc.querySelector('h1, h2, h3');
  const title = h?.textContent?.replace(/\s+/g, ' ').trim() || '';

  const pNodes = Array.from(doc.querySelectorAll('p, li, blockquote'));
  let lines = pNodes
    .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    lines = (doc.body?.textContent || '')
      .split(/\n+/)
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter((l) => l.length > 0);
  }

  return {
    title: title.slice(0, 120),
    content: lines.join('\n\n'),
  };
}

function resolveRelativePath(baseFile: string, target: string): string {
  const cleanTarget = target.split('#')[0];
  if (cleanTarget.startsWith('/')) return cleanTarget.slice(1);
  const parts = baseFile.split('/').slice(0, -1);
  for (const seg of cleanTarget.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
}

export async function importEpubFile(file: File): Promise<NovelBook> {
  const zip = await JSZip.loadAsync(file);
  const containerXml = await zip.file('META-INF/container.xml')?.async('string');
  if (!containerXml) {
    throw new Error('ملف EPUB غير صالح (ملف container.xml مفقود).');
  }

  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerXml, 'application/xml');
  const rootfilePath = containerDoc.querySelector('rootfile')?.getAttribute('full-path');
  if (!rootfilePath) {
    throw new Error('تعذّر تحديد مسار فهرس الكتاب داخل ملف EPUB.');
  }

  const opfXml = await zip.file(rootfilePath)?.async('string');
  if (!opfXml) {
    throw new Error('ملف OPF الداخلي للكتاب مفقود.');
  }
  const opfDoc = parser.parseFromString(opfXml, 'application/xml');

  const bookTitle =
    opfDoc.querySelector('metadata > title, dc\\:title, title')?.textContent?.trim() ||
    file.name.replace(/\.epub$/i, '');
  const bookAuthor =
    opfDoc.querySelector('metadata > creator, dc\\:creator, creator')?.textContent?.trim() ||
    'مؤلف غير محدد';

  const manifestMap = new Map<string, string>();
  opfDoc.querySelectorAll('manifest > item').forEach((item) => {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) manifestMap.set(id, decodeURIComponent(href));
  });

  const spineIds = Array.from(opfDoc.querySelectorAll('spine > itemref'))
    .map((ref) => ref.getAttribute('idref'))
    .filter((v): v is string => Boolean(v));

  const chapters: NovelChapter[] = [];
  for (let i = 0; i < spineIds.length && chapters.length < 150; i++) {
    const href = manifestMap.get(spineIds[i]);
    if (!href) continue;
    const fullPath = resolveRelativePath(rootfilePath, href);
    const entry = zip.file(fullPath);
    if (!entry) continue;
    const rawHtml = await entry.async('string');
    const parsed = htmlToCleanParagraphs(rawHtml);
    if (parsed.content.trim().length < 40) continue;
    chapters.push({
      id: `epub-ch-${chapters.length + 1}`,
      title: parsed.title || `الفصل ${chapters.length + 1}`,
      content: parsed.content,
    });
  }

  if (chapters.length === 0) {
    throw new Error('لم يتم العثور على فصول نصية قابلة للقراءة داخل ملف EPUB.');
  }

  return {
    id: `book-epub-${Date.now()}`,
    title: bookTitle.slice(0, 140),
    author: bookAuthor.slice(0, 100),
    sourceName: 'ملف EPUB محلي',
    sourceType: 'epub',
    style: 'xianxia',
    sourceLang: 'auto',
    chapters,
    lastChapterIndex: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function importTextFile(file: File): Promise<NovelBook> {
  const raw = (await file.text()).replace(/\r\n/g, '\n').trim();
  if (!raw) {
    throw new Error('الملف النصي فارغ.');
  }

  // Split by common chapter headings or fixed comfortable chunks
  const headingSplit = raw.split(/\n(?=(?:Chapter\s+\d+|CHAPTER\s+\d+|الفصل\s+\d+|الباب\s+\d+)[^\n]*\n)/);
  let chapters: NovelChapter[] = [];

  if (headingSplit.length > 1) {
    chapters = headingSplit
      .map((block, idx) => {
        const trimmed = block.trim();
        const firstLineEnd = trimmed.indexOf('\n');
        const title = firstLineEnd > 0 ? trimmed.slice(0, firstLineEnd).trim() : `الفصل ${idx + 1}`;
        const body = firstLineEnd > 0 ? trimmed.slice(firstLineEnd + 1).trim() : trimmed;
        return {
          id: `txt-ch-${idx + 1}`,
          title: title.slice(0, 100),
          content: body,
        };
      })
      .filter((ch) => ch.content.length > 20)
      .slice(0, 200);
  } else {
    const chunkSize = 10000;
    let cursor = 0;
    let idx = 0;
    while (cursor < raw.length && idx < 120) {
      let end = Math.min(cursor + chunkSize, raw.length);
      if (end < raw.length) {
        const breakIdx = raw.lastIndexOf('\n\n', end);
        if (breakIdx > cursor + 2000) end = breakIdx;
      }
      const chunk = raw.slice(cursor, end).trim();
      if (chunk) {
        chapters.push({
          id: `txt-ch-${idx + 1}`,
          title: `الجزء ${idx + 1}`,
          content: chunk,
        });
        idx++;
      }
      cursor = end;
    }
  }

  return {
    id: `book-txt-${Date.now()}`,
    title: file.name.replace(/\.(txt|md)$/i, '').slice(0, 140),
    author: 'ملف محلي',
    sourceName: 'استيراد نصي محلي',
    sourceType: 'txt',
    style: 'xianxia',
    sourceLang: 'auto',
    chapters,
    lastChapterIndex: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function exportBookToEpub(book: NovelBook, preferTranslated: boolean): Promise<Blob> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  zip.file(
    'OEBPS/style.css',
    `body { font-family: "Amiri", "Traditional Arabic", serif; direction: rtl; text-align: right; line-height: 1.95; padding: 1em; color: #111827; }
h1 { font-size: 1.5em; margin-bottom: 1em; }
p { margin: 0 0 1em 0; }`
  );

  const manifestItems: string[] = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="css" href="style.css" media-type="text/css"/>',
  ];
  const spineItems: string[] = [];
  const navLinks: string[] = [];

  book.chapters.forEach((chapter, index) => {
    const fileName = `chapter-${index + 1}.xhtml`;
    const id = `ch${index + 1}`;
    const bodyText =
      preferTranslated && chapter.translatedContent?.trim()
        ? chapter.translatedContent.trim()
        : chapter.content.trim();
    const isArabic = /[\u0600-\u06FF]/.test(bodyText);
    const dir = isArabic ? 'rtl' : 'ltr';
    const lang = isArabic ? 'ar' : 'en';
    const paragraphsHtml = bodyText
      .split(/\n\s*\n+/)
      .map((p) => `<p>${escapeXml(p.trim()).replace(/\n/g, '<br/>')}</p>`)
      .join('\n');

    zip.file(
      `OEBPS/${fileName}`,
      `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${lang}" lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8"/>
  <title>${escapeXml(chapter.title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body dir="${dir}">
  <h1>${escapeXml(chapter.title)}</h1>
  ${paragraphsHtml}
</body>
</html>`
    );

    manifestItems.push(`<item id="${id}" href="${fileName}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="${id}"/>`);
    navLinks.push(`<li><a href="${fileName}">${escapeXml(chapter.title)}</a></li>`);
  });

  zip.file(
    'OEBPS/nav.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ar" lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8"/>
  <title>الفهرس</title>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>فهرس الفصول</h1>
    <ol>
      ${navLinks.join('\n      ')}
    </ol>
  </nav>
</body>
</html>`
  );

  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${escapeXml(book.id)}</dc:identifier>
    <dc:title>${escapeXml(book.title)}</dc:title>
    <dc:creator>${escapeXml(book.author)}</dc:creator>
    <dc:language>ar</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine>
    ${spineItems.join('\n    ')}
  </spine>
</package>`
  );

  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
}

export function exportBookToTxt(book: NovelBook, preferTranslated: boolean): Blob {
  const sections = book.chapters.map((chapter) => {
    const body =
      preferTranslated && chapter.translatedContent?.trim()
        ? chapter.translatedContent.trim()
        : chapter.content.trim();
    return `${chapter.title}\n${'─'.repeat(24)}\n\n${body}`;
  });
  return new Blob([`${book.title}\n${book.author}\n\n${sections.join('\n\n\n')}`], {
    type: 'text/plain;charset=utf-8',
  });
}
