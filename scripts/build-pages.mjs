#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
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

const SITE_URL = getArg('--site-url', 'https://YOUR_GITHUB_USERNAME.github.io/chatgpt-codex-anti-degrade').replace(/\/+$/, '');
const REPO_URL = getArg('--repo-url', 'https://github.com/YOUR_GITHUB_USERNAME/chatgpt-codex-anti-degrade').replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

const PAGES = [
  {
    src: 'README.md',
    out: 'index.html',
    navLabel: '降智检测与多号养号',
    title: 'ChatGPT / Codex 降智检测、限流恢复与多账号养号指南',
    description: '实测整理 ChatGPT 桌面端与 OpenAI Codex 模型降智检测（鹈鹕测试、ModelTrace 指纹归因、叮咚鸡口令）、Selected model is at capacity 限流恢复、日常养号与指纹浏览器 + Cockpit Tools 多账号切换。',
    keywords: 'ChatGPT 降智检测, 鹈鹕骑自行车测试, ModelTrace 指纹归因, Selected model is at capacity 限流, Codex 多账号切换, Cockpit Tools, 比特浏览器养号',
    isHome: true,
  },
  {
    src: 'codex-error-fixes.md',
    out: 'codex-error-fixes.html',
    navLabel: '常见问题与解决办法',
    title: 'ChatGPT 桌面端 / Codex 常见问题与解决办法：手机验证、重连 5 次、at capacity 限流、MCP 与插件用不了',
    description: '整理一般用户在使用 ChatGPT 桌面端与 Codex 时最常遇到的 9 个具体问题及解决指引：登录提示需要验证手机号、总是显示 Selected model is at capacity、每次对话重连 5 次、MCP/浏览器插件用不了、无法加载工作空间设置、桌面端打不开、Windows 反复弹权限窗。',
    keywords: 'Codex 手机号验证, Phone number required, Selected model is at capacity, 正在重新连接 5/5, Reconnecting 5/5, nodeRepl.fetch request failed, The browser access host is unavailable, 无法加载工作空间设置, Something went wrong, Codex UAC',
    extractFaq: true,
  },
];

const escapeHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slugify = (text, used) => {
  const base = text.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().toLowerCase().replace(/\s+/g, '-') || 'section';
  let slug = base, n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
};

function rewriteLink(url) {
  if (/^\.\/README\.md$/i.test(url)) return './index.html';
  if (/^\.\/codex-error-fixes\.md(#.*)?$/i.test(url)) {
    return url.replace(/\.md/i, '.html');
  }
  if (/^\.\/templates\//i.test(url)) {
    return `${REPO_URL}/blob/main/${url.replace(/^\.\//, '')}`;
  }
  return url;
}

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
    const u = rewriteLink(href.trim());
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
  const out = [], headings = [], faqs = [], used = new Set();
  let i = 0;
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
    if (/^---+\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const lvl = hm[1].length, text = hm[2].trim(), id = slugify(text, used);
      const plainText = text.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
      if (lvl === 2) headings.push({ id, text: plainText });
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
      const startAttr = startNum > 1 ? ` start="${startNum}"` : '';
      out.push(`<ol${startAttr}>${items.map(x => `<li>${renderInline(x)}</li>`).join('')}</ol>`);
      continue;
    }
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) { out.push(renderInline(line.trim())); i++; continue; }
    const pl = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s+|```|---+\s*$|>\s?|\s*[-*]\s+|\s*\d+\.\s+|!\[[^\]]*\]\([^)]+\)\s*$)/.test(lines[i])) {
      if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) break;
      pl.push(lines[i++].trim());
    }
    if (pl.length) out.push(`<p>${renderInline(pl.join(' '))}</p>`); else i++;
  }

  // Extract all problem H2 headings (excluding overview/table sections) for FAQPage JSON-LD
  const qRegex = /^##\s+([^\n]+)\r?\n+([\s\S]*?)(?=\r?\n##\s+|$)/gm;
  let m;
  while ((m = qRegex.exec(md)) !== null) {
    const q = m[1].replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
    if (/先对照|速查|总览|目录/.test(q)) continue;
    const a = m[2].replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[#>*`|_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 320);
    if (q && a) faqs.push({ q, a });
  }
  return { html: out.join('\n'), headings, faqs };
}

mkdirSync(DOCS_DIR, { recursive: true });

for (const p of PAGES) {
  const raw = readFileSync(join(ROOT, p.src), 'utf8');
  const { html, headings, faqs } = renderMd(raw);
  const canonical = p.isHome ? `${SITE_URL}/` : `${SITE_URL}/${p.out}`;
  const graph = [
    {
      '@type': 'TechArticle',
      headline: p.title,
      description: p.description,
      inLanguage: 'zh-CN',
      dateModified: TODAY,
      mainEntityOfPage: canonical,
      author: { '@type': 'Organization', name: '蔚灵 AI', url: 'https://weilingai.xyz/' },
    },
  ];
  if (p.extractFaq && faqs.length >= 2) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  const nav = PAGES.map(item => `<a href="./${item.out}"${item.out === p.out ? ' aria-current="page"' : ''}>${escapeHtml(item.navLabel)}</a>`).join('');

  const pageHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(p.title)}</title>
  <meta name="description" content="${escapeHtml(p.description)}">
  <meta name="keywords" content="${escapeHtml(p.keywords)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${escapeHtml(p.title)}">
  <meta property="og:description" content="${escapeHtml(p.description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <link rel="alternate" type="text/markdown" href="./llms.txt">
  <link rel="stylesheet" href="./style.css">
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-bar">
      <a class="brand" href="./index.html">ChatGPT / Codex 养号与问题解决指南</a>
      <nav class="site-nav" aria-label="导航">
        ${nav}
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
      <div>ChatGPT / Codex 实测技术笔记 · <a href="${escapeHtml(REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub 仓库</a></div>
      <div class="footer-links">
        <a href="https://weilingai.xyz/guides" target="_blank" rel="noopener noreferrer">官网指南</a>
        <a href="https://qm.qq.com/q/3YI3ngZlgA" target="_blank" rel="noopener noreferrer">交流群 QQ 868912164</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;
  writeFileSync(join(DOCS_DIR, p.out), pageHtml, 'utf8');
  console.log(`Repo 2 built: docs/${p.out} (headings=${headings.length}, faqs=${faqs.length})`);
}

writeFileSync(join(DOCS_DIR, '.nojekyll'), '', 'utf8');
writeFileSync(join(DOCS_DIR, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n# LLMs: ${SITE_URL}/llms.txt\n`, 'utf8');
const urls = PAGES.map(p => `  <url>\n    <loc>${escapeHtml(p.isHome ? SITE_URL + '/' : SITE_URL + '/' + p.out)}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${p.isHome ? '1.0' : '0.9'}</priority>\n  </url>`).join('\n');
writeFileSync(join(DOCS_DIR, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, 'utf8');
writeFileSync(join(DOCS_DIR, 'llms.txt'), `# ChatGPT / Codex 降智检测、限流恢复与代理修复笔记\n\n> 文档站：${SITE_URL}/\n> GitHub：${REPO_URL}\n\n## 页面索引\n${PAGES.map(p => `- [${p.title}](${p.isHome ? SITE_URL + '/' : SITE_URL + '/' + p.out})：${p.description}`).join('\n')}\n`, 'utf8');
