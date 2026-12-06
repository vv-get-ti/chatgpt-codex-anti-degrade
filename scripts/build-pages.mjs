#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DOCS_DIR = join(ROOT, 'docs');

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const idx = args.indexOf(name);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const SITE_URL = getArg('--site-url', 'https://vv-get-ti.github.io/chatgpt-codex-anti-degrade').replace(/\/+$/, '');
const REPO_URL = getArg('--repo-url', 'https://github.com/vv-get-ti/chatgpt-codex-anti-degrade').replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

const TITLE = 'ChatGPT / Codex 被暗中降智、频繁限流？降智检测与解决方法、养号与多账号切换详细图文教程';
const DESC = '详细图文教程：实测整理 ChatGPT / Codex 账号风控降智的 3 种检测方法（鹈鹕测试、ModelTrace 指纹归因、叮咚鸡口令）、Selected model is at capacity 限流恢复办法、日常养号环境，以及指纹浏览器 + Cockpit Tools 多账号切换全流程。';
const KEYWORDS = 'ChatGPT 暗中降智, Codex 降智检测, 鹈鹕骑自行车测试, ModelTrace 指纹归因, Selected model is at capacity 限流恢复, ChatGPT 养号教程, Codex 多账号切换, Cockpit Tools';

const escapeHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slugify = (text, used) => {
  const base = text.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().toLowerCase().replace(/\s+/g, '-') || 'section';
  let slug = base, n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
};

function renderInline(raw) {
  const slots = [];
  let s = raw.replace(/`([^`]+)`/g, (_, code) => {
    const i = slots.length;
    slots.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000CODE${i}\u0000`;
  });
  s = escapeHtml(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => `<figure class="doc-figure"><img src="${escapeHtml(src.trim())}" alt="${alt}" loading="lazy"><figcaption>${alt}</figcaption></figure>`);
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) => {
    const u = href.trim();
    const ext = /^https?:\/\//i.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(u)}"${ext}>${text}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => slots[Number(i)]);
}

const CALLOUTS = { NOTE: ['说明', 'note'], TIP: ['实用建议', 'tip'], IMPORTANT: ['重要提醒', 'important'], WARNING: ['注意', 'warning'], CAUTION: ['风险提示', 'caution'] };

function renderMd(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [], headings = [], used = new Set();
  let i = 0, pendingId = null;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = line.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre class="code-block"><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }
    const anchorOnly = line.trim().match(/^<a\s+id="([a-z0-9_-]+)"\s*><\/a>$/i);
    if (anchorOnly) { pendingId = anchorOnly[1]; i++; continue; }
    if (/^---+\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const lvl = hm[1].length, text = hm[2].trim(), id = pendingId || slugify(text, used); if (pendingId) { used.add(pendingId); pendingId = null; }
      const plain = text.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
      if (lvl === 2) headings.push({ id, text: plain });
      out.push(`<h${lvl} id="${escapeHtml(id)}">${renderInline(text)}</h${lvl}>`);
      i++; continue;
    }
    if (/^>\s?/.test(line)) {
      const ql = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) ql.push(lines[i++].replace(/^>\s?/, ''));
      const cm = (ql[0] || '').match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
      if (cm) {
        const [defTitle, cls] = CALLOUTS[cm[1].toUpperCase()] || CALLOUTS.NOTE;
        out.push(`<div class="callout callout-${cls}"><div class="callout-title">${renderInline(cm[2].trim() || defTitle)}</div><div class="callout-body">${renderMd(ql.slice(1).join('\n')).html}</div></div>`);
      } else {
        out.push(`<blockquote>${renderMd(ql.join('\n')).html}</blockquote>`);
      }
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parse = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const headers = parse(line); i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(parse(lines[i++]));
      out.push(`<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${headers.map((_, k) => `<td>${renderInline(r[k] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      out.push(`<ul>${items.map(x => `<li>${renderInline(x)}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const startNum = Number((line.match(/^\s*(\d+)\.\s+/) || [])[1] || 1);
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ''));
      out.push(`<ol${startNum > 1 ? ` start="${startNum}"` : ''}>${items.map(x => `<li>${renderInline(x)}</li>`).join('')}</ol>`);
      continue;
    }
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) { out.push(renderInline(line.trim())); i++; continue; }
    const pl = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s+|```|---+\s*$|>\s?|\s*[-*]\s+|\s*\d+\.\s+|!\[[^\]]*\]\([^)]+\)\s*$|<a\s+id="[a-z0-9_-]+"\s*><\/a>\s*$)/i.test(lines[i])) {
      if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) break;
      pl.push(lines[i++].trim());
    }
    if (pl.length) out.push(`<p>${renderInline(pl.join(' '))}</p>`); else i++;
  }
  return { html: out.join('\n'), headings };
}

mkdirSync(DOCS_DIR, { recursive: true });
const raw = readFileSync(join(ROOT, 'README.md'), 'utf8');
const { html, headings } = renderMd(raw);

const jsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'TechArticle',
      headline: TITLE,
      description: DESC,
      inLanguage: 'zh-CN',
      dateModified: TODAY,
      mainEntityOfPage: SITE_URL + '/',
      author: { '@type': 'Organization', name: '蔚灵 AI', url: 'https://weilingai.xyz/' },
    },
  ],
}).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

const pageHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(TITLE)}</title>
  <meta name="description" content="${escapeHtml(DESC)}">
  <meta name="keywords" content="${escapeHtml(KEYWORDS)}">
  <meta name="robots" content="index, follow">
  <meta name="google-site-verification" content="WKU2rn_XbLd1C887OuHsQsOA-aqVJZAn5v47pzkHYd4">
  <link rel="canonical" href="${escapeHtml(SITE_URL + '/')}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${escapeHtml(TITLE)}">
  <meta property="og:description" content="${escapeHtml(DESC)}">
  <meta property="og:url" content="${escapeHtml(SITE_URL + '/')}">
  <link rel="alternate" type="text/markdown" href="./llms.txt">
  <link rel="stylesheet" href="./style.css">
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-bar">
      <a class="brand" href="./index.html">ChatGPT / Codex 防降智与养号教程</a>
      <nav class="site-nav" aria-label="导航">
        <a href="https://vv-get-ti.github.io/chatgpt-plus-guide/">注册与开通</a>
        <a href="./index.html" aria-current="page">防降智与养号</a>
        <a href="https://vv-get-ti.github.io/chatgpt-codex-fixes/">9 个卡壳问题</a>
        <a href="${escapeHtml(REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      </nav>
    </div>
  </header>
  <main class="wrap doc-layout">
    <article class="doc-article">${html}</article>
    <aside class="doc-toc" aria-label="本页目录">
      <div class="doc-toc-title">本页目录</div>
      <nav>${headings.map(h => `<a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a>`).join('')}</nav>
    </aside>
  </main>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <div>ChatGPT / Codex 详细图文教程 · <a href="${escapeHtml(REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub 仓库</a></div>
      <div class="footer-links">
        <a href="https://weilingai.xyz/guides" target="_blank" rel="noopener noreferrer">蔚灵 AI 官网指南</a>
        <a href="https://qm.qq.com/q/3YI3ngZlgA" target="_blank" rel="noopener noreferrer">交流群 QQ 868912164</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;

writeFileSync(join(DOCS_DIR, 'index.html'), pageHtml, 'utf8');
writeFileSync(join(DOCS_DIR, '.nojekyll'), '', 'utf8');
writeFileSync(join(DOCS_DIR, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n# LLMs: ${SITE_URL}/llms.txt\n`, 'utf8');
writeFileSync(join(DOCS_DIR, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${escapeHtml(SITE_URL + '/')}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`, 'utf8');
writeFileSync(join(DOCS_DIR, 'llms.txt'), `# ${TITLE}\n\n> 文档页：${SITE_URL}/\n> GitHub：${REPO_URL}\n> 同系列指南：https://vv-get-ti.github.io/chatgpt-plus-guide/ | https://vv-get-ti.github.io/chatgpt-codex-fixes/\n> 官网与实时报价：https://weilingai.xyz/\n`, 'utf8');
console.log(`Repo 2 built: docs/index.html (headings=${headings.length})`);
