/**
 * 가이드 글 · 소개 페이지 생성기
 * ------------------------------------------------------------
 * content/guides/*.md  →  dist/guide/<파일이름>/index.html
 * content/about.md     →  dist/about/index.html
 * 목록 페이지          →  dist/guide/index.html
 *
 * 글 맨 위에 아래처럼 정보를 적습니다 (--- 사이).
 *   ---
 *   title: 2028학년도 수능 시간표 총정리
 *   description: 검색 결과에 나오는 한두 문장 요약
 *   date: 2026-12-05
 *   updated: 2026-12-05
 *   order: 1            (목록 순서, 작을수록 위)
 *   draft: true         (true 면 사이트에 올라가지 않음 — 검토가 끝나면 false 로)
 *   ---
 *
 * 앱(React)과 별개인 순수 HTML 이라 검색 로봇이 바로 읽고, 광고 스크립트도 이 페이지들에만 들어갑니다.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';

export interface GuideMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated: string;
  order: number;
  draft: boolean;
}

export interface Guide extends GuideMeta {
  html: string;
}

// 국어 글에서 '1~21번' 같은 범위 표기가 취소선으로 바뀌지 않도록 ~ 취소선 문법을 끔
marked.use({ tokenizer: { del: () => undefined } });

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parse(file: string, slug: string): Guide {
  const raw = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: 맨 위에 --- 로 감싼 정보(title, description 등)가 필요합니다.`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  if (!meta.title) throw new Error(`${file}: title 이 없습니다.`);
  if (!meta.description) throw new Error(`${file}: description 이 없습니다.`);
  const date = meta.date || new Date().toISOString().slice(0, 10);
  return {
    slug,
    title: meta.title,
    description: meta.description,
    date,
    updated: meta.updated || date,
    order: Number(meta.order ?? 99),
    draft: meta.draft === 'true',
    html: marked.parse(m[2], { async: false }) as string,
  };
}

/** 사이트에 올릴 가이드 글 (draft 제외, 순서대로). includeDrafts 는 미리보기용 */
export function loadGuides(root: string, includeDrafts = false): Guide[] {
  const dir = join(root, 'content/guides');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .map((f) => parse(join(dir, f), f.replace(/\.md$/, '')))
    .filter((g) => includeDrafts || !g.draft)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'ko'));
}

export function loadAbout(root: string, includeDrafts = false): Guide | null {
  const f = join(root, 'content/about.md');
  if (!existsSync(f)) return null;
  const g = parse(f, 'about');
  return includeDrafts || !g.draft ? g : null;
}

const CSS = `
:root{--bg:#f8fafc;--card:#fff;--text:#1e293b;--strong:#0f172a;--muted:#64748b;--line:#e2e8f0;--accent:#2563eb;--soft:#eff6ff}
@media (prefers-color-scheme:dark){:root{--bg:#020617;--card:#0f172a;--text:#cbd5e1;--strong:#f1f5f9;--muted:#94a3b8;--line:#1e293b;--accent:#60a5fa;--soft:#172554}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font-family:'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;line-height:1.8;word-break:keep-all}
a{color:var(--accent)}
.top{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.top-in{max-width:760px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:var(--strong);font-weight:900}
.brand img{width:28px;height:28px}
.top nav{margin-left:auto;display:flex;gap:6px;align-items:center;font-size:14px;font-weight:700}
.top nav a{text-decoration:none;color:var(--muted);padding:6px 10px;border-radius:999px}
.top nav a.cta{background:var(--strong);color:var(--bg)}
main{max-width:760px;margin:0 auto;padding:24px 16px 48px}
.crumb{font-size:13px;color:var(--muted)}
.crumb a{color:var(--muted)}
h1{font-size:28px;line-height:1.35;color:var(--strong);margin:8px 0 6px;letter-spacing:-.01em}
.meta{font-size:13px;color:var(--muted);margin-bottom:24px}
article{background:var(--card);border-radius:20px;padding:24px 20px;box-shadow:0 1px 3px rgba(15,23,42,.06)}
article h2{font-size:21px;color:var(--strong);margin:36px 0 10px;padding-top:4px;line-height:1.4}
article h2:first-child{margin-top:0}
article h3{font-size:17px;color:var(--strong);margin:26px 0 6px}
article p,article li{font-size:16px}
article strong{color:var(--strong)}
article table{width:100%;border-collapse:collapse;font-size:14px;margin:12px 0;display:block;overflow-x:auto}
article th,article td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;white-space:nowrap}
article th{color:var(--muted);font-weight:700;font-size:13px}
article blockquote{margin:16px 0;padding:12px 16px;border-left:4px solid var(--accent);background:var(--soft);border-radius:0 12px 12px 0}
article blockquote p{margin:0}
article code{font-family:ui-monospace,Menlo,monospace;font-size:.92em;background:var(--soft);padding:1px 5px;border-radius:5px}
.box{margin-top:28px;padding:20px;border-radius:20px;background:var(--strong);color:var(--bg)}
.box b{font-size:17px}
.box p{margin:6px 0 14px;opacity:.85;font-size:15px}
.box a{display:inline-block;background:var(--accent);color:#fff;text-decoration:none;font-weight:800;padding:10px 18px;border-radius:12px}
.ad{margin:24px 0}
.list{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.list a{display:block;background:var(--card);border-radius:16px;padding:16px 18px;text-decoration:none;box-shadow:0 1px 3px rgba(15,23,42,.06)}
.list b{display:block;color:var(--strong);font-size:16px}
.list span{display:block;color:var(--muted);font-size:14px;margin-top:2px}
.rel{margin-top:36px}
.rel h2{font-size:17px;color:var(--strong)}
footer{max-width:760px;margin:0 auto;padding:0 16px 40px;font-size:12px;color:var(--muted);text-align:center}
footer a{color:var(--muted);margin:0 6px}
@media (max-width:480px){h1{font-size:23px}article{padding:20px 16px}.top nav a:not(.cta){display:none}}
`;

interface PageOpts {
  base: string;
  path: string; // 예: guide/abc/
  title: string;
  description: string;
  body: string;
  adClient?: string;
  adSlot?: string;
  jsonLd?: object[];
  /** 문서 위치 기준 사이트 루트 상대경로 (예: ../../) */
  up: string;
  contact?: string;
  /** 소개 페이지가 공개됐을 때만 링크 표시 */
  about?: boolean;
}

function page(o: PageOpts): string {
  const url = `${o.base}/${o.path}`;
  const ads = o.adClient
    ? `<meta name="google-adsense-account" content="${esc(o.adClient)}" />\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(o.adClient)}" crossorigin="anonymous"></script>`
    : '';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.title)} - 실모벅벅</title>
<meta name="description" content="${esc(o.description)}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="실모벅벅" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${o.base}/og-image.png" />
<meta name="theme-color" content="#0f172a" />
<link rel="icon" href="${o.up}favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=swap" />
${(o.jsonLd ?? []).map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
${ads}
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="top-in">
<a class="brand" href="${o.up}"><img src="${o.up}favicon.svg" alt="" width="28" height="28" />실모벅벅</a>
<nav><a href="${o.up}guide/">가이드</a>${o.about ? `<a href="${o.up}about/">소개</a>` : ''}<a class="cta" href="${o.up}">타이머 열기</a></nav>
</div></header>
<main>
${o.body}
</main>
<footer>
<p>© ${new Date().getFullYear()} 실모벅벅 · <a href="${o.up}">모의고사 타이머</a><a href="${o.up}guide/">가이드</a>${o.about ? `<a href="${o.up}about/">소개</a>` : ''}<a href="${o.up}privacy.html">개인정보 처리방침</a><a href="${o.up}terms.html">이용약관</a>${o.contact ? `<a href="mailto:${esc(o.contact)}">문의</a>` : ''}</p>
</footer>
</body>
</html>
`;
}

function adUnit(client?: string, slot?: string): string {
  if (!client || !slot) return '';
  return `<div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(client)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
}

const fmt = (d: string) => d.replace(/-/g, '.');

export interface RenderOpts {
  base: string;
  adClient?: string;
  adSlot?: string;
  contact?: string;
  about?: boolean;
}

export function renderGuide(g: Guide, all: Guide[], o: RenderOpts): string {
  const related = all.filter((x) => x.slug !== g.slug).slice(0, 4);
  // 본문 첫 번째 h2 앞(도입부 다음)에 광고 1개 — 광고 단위 ID 가 있을 때만
  const ad = adUnit(o.adClient, o.adSlot);
  const html = ad ? g.html.replace(/<h2/, `${ad}<h2`) : g.html;
  const body = `<div class="crumb"><a href="../../">홈</a> › <a href="../">가이드</a></div>
<h1>${esc(g.title)}</h1>
<div class="meta">실모벅벅 · ${g.updated !== g.date ? `${fmt(g.updated)} 수정` : fmt(g.date)}</div>
<article>
${html}
</article>
<div class="box"><b>이 순서 그대로 실전처럼 연습해 보세요</b><p>실제 수능 시간표대로 흐르는 시계로 모의고사를 풀고, 문항마다 걸린 시간과 오답을 기록할 수 있어요. 회원가입 없이 무료.</p><a href="../../">타이머 열기 →</a></div>
${related.length ? `<section class="rel"><h2>함께 보면 좋은 글</h2><ul class="list">${related.map((r) => `<li><a href="../${r.slug}/"><b>${esc(r.title)}</b><span>${esc(r.description)}</span></a></li>`).join('')}</ul></section>` : ''}`;
  return page({
    base: o.base,
    path: `guide/${g.slug}/`,
    title: g.title,
    description: g.description,
    body,
    up: '../../',
    adClient: o.adClient,
    contact: o.contact,
    about: o.about,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.title,
        description: g.description,
        datePublished: g.date,
        dateModified: g.updated,
        inLanguage: 'ko',
        mainEntityOfPage: `${o.base}/guide/${g.slug}/`,
        publisher: { '@type': 'Organization', name: '실모벅벅', url: `${o.base}/` },
      },
    ],
  });
}

export function renderGuideIndex(all: Guide[], o: RenderOpts): string {
  const body = `<div class="crumb"><a href="../">홈</a> › 가이드</div>
<h1>수능·모의고사 가이드</h1>
<p class="meta">시간표, 과목별 시간 배분, 실전 모의고사 푸는 법을 정리했어요.</p>
<ul class="list">${all.map((g) => `<li><a href="./${g.slug}/"><b>${esc(g.title)}</b><span>${esc(g.description)}</span></a></li>`).join('')}</ul>
<div class="box"><b>읽었다면 바로 실전 연습</b><p>실제 수능 시간표대로 흐르는 모의고사 타이머.</p><a href="../">타이머 열기 →</a></div>`;
  return page({
    base: o.base,
    path: 'guide/',
    title: '수능·모의고사 가이드',
    description: '2028학년도 수능 시간표, 과목별 시간 배분, 실전 모의고사 연습법을 정리한 실모벅벅 가이드 모음입니다.',
    body,
    up: '../',
    adClient: o.adClient,
    contact: o.contact,
    about: o.about,
  });
}

export function renderAbout(a: Guide, o: RenderOpts): string {
  const body = `<div class="crumb"><a href="../">홈</a> › 소개</div>
<h1>${esc(a.title)}</h1>
<article>
${a.html}
</article>
<div class="box"><b>지금 바로 써 보기</b><p>회원가입 없이 무료로 쓸 수 있어요.</p><a href="../">타이머 열기 →</a></div>`;
  return page({ base: o.base, path: 'about/', title: a.title, description: a.description, body, up: '../', adClient: o.adClient, contact: o.contact, about: true });
}
