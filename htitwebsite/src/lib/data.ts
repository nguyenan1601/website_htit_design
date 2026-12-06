import postsJson from '../data/posts.json';
import tariffsJson from '../data/tariffs.json';
import guidesJson from '../data/guides.json';
import libraryJson from '../data/library.json';
import servicesJson from '../data/services.json';
import type { Lang } from '../i18n/ui';

export type Post = (typeof postsJson)[number];
export type Tariff = (typeof tariffsJson)[number];
export type Guide = (typeof guidesJson)[number];
export type Service = (typeof servicesJson)[number];
export type ServiceGroup = 'maritime' | 'wharf' | 'yard' | 'gate';

export const posts: Post[] = postsJson;
export const tariffs: Tariff[] = tariffsJson;
export const guides: Guide[] = guidesJson;
export const services = servicesJson as Service[];
export const groups: ServiceGroup[] = ['maritime', 'wharf', 'yard', 'gate'];

/** VI listing = everything not EN-only; EN listing = posts tagged "Tin tức En". */
export function postsFor(lang: Lang) {
  return lang === 'en' ? posts.filter((p) => p.categories.includes('tin-tuc-en')) : posts.filter((p) => p.lang === 'vi');
}

export function postUrl(p: Post) {
  return `/${p.slug}/`;
}

export function formatDate(iso: string, lang: Lang) {
  const d = new Date(iso);
  return d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export const categoryLabel: Record<string, { vi: string; en: string }> = {
  'tin-tuc': { vi: 'Tin tức', en: 'News' },
  'tin-tuc-en': { vi: 'Tin tức', en: 'News' },
  'cong-bo-thong-tin': { vi: 'Công bố thông tin', en: 'Disclosure' },
  logistic: { vi: 'Logistics', en: 'Logistics' },
  'chua-phan-loai': { vi: 'Thông báo', en: 'Notice' },
};

/** Which family a post belongs to, for colour-coding its tag: invitations, notices, everything else. */
/* invitations and notices are usually a scanned letter, which reads badly as a backdrop: those
   open on a photograph of the terminal instead, picked steadily per story */
const PORT_PHOTOS = ['/images/neodau.jpg', '/images/about/img-about-company-berth.jpg', '/images/daochuyencontainer.jpg', '/images/laidattau.jpg', '/images/buocdaytau.jpg'];
export function postBackdrop(p: Post) {
  if (p.image && postTone(p) === 'news') return p.image;
  return PORT_PHOTOS[[...String(p.id)].reduce((n, c) => n + c.charCodeAt(0), 0) % PORT_PHOTOS.length];
}

/**
 * A story's marking, set like a container number: the HTIT owner prefix, the publishing date as
 * YYMMDD and one check digit (the digit sum of the full publishing time, mod 10), so two stories of
 * the same day still carry different markings.
 */
export function postCode(p: Post) {
  const d = new Date(p.date);
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const check = [...p.date.replace(/\D/g, '')].reduce((n, c) => n + Number(c), 0) % 10;
  return { ymd, check: String(check) };
}

/** The submission deadline an invitation states in its body ("Thời hạn … Trước 17:00 ngày 22/11/2026"), as ISO, or undefined. */
export function postDeadline(p: Post): string | undefined {
  if (postTone(p) !== 'invite') return undefined;
  const text = p.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const m = text.match(/(?:thời hạn|deadline|trước|before|no later than)[^.]{0,60}?(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
  if (!m) return undefined;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}T17:00:00+07:00`;
}

export function postTone(p: Post): 'invite' | 'notice' | 'news' {
  const title = p.title.toLowerCase();
  if (/thư mời|invitation for expression/.test(title)) return 'invite';
  if (/thông báo|notice|announcement/.test(title)) return 'notice';
  return 'news';
}

export function postKind(p: Post, lang: Lang) {
  const title = p.title.toLowerCase();
  if (/thư mời|invitation for expression/.test(title)) return lang === 'vi' ? 'Thư mời quan tâm' : 'Expression of interest';
  if (/thông báo/.test(title)) return lang === 'vi' ? 'Thông báo' : 'Notice';
  const c = p.categories.find((c) => categoryLabel[c] && c !== 'tin-tuc' && c !== 'tin-tuc-en');
  return c ? categoryLabel[c][lang] : categoryLabel['tin-tuc'][lang];
}

export type LibraryVideo = { title: string; youtube: string | null; embed: string; thumb: string | null };
export const library = libraryJson as {
  videos: { vi: LibraryVideo[]; en: LibraryVideo[] };
  images: { vi: { src: string; full: string }[]; en: { src: string; full: string }[] };
  slides: { title: string; file: string; thumb: string }[];
};

/**
 * Library videos as shown. The old VI page carried a WordPress test item ("Tiêu đề thư viện") and a
 * malformed YouTube id for the MSC Makalu III video; the EN page has the working id for the same video.
 */
export function videosFor(lang: Lang): LibraryVideo[] {
  const en = library.videos.en;
  if (lang === 'en') return en;
  return library.videos.vi
    .filter((v) => v.title !== 'Tiêu đề thư viện')
    .map((v) => (v.youtube ? v : { ...v, youtube: en[0]?.youtube ?? null, embed: en[0]?.embed ?? v.embed }));
}

export function serviceUrl(s: Service, lang: Lang) {
  return (lang === 'vi' ? '/dich-vu/' : '/en/services/') + s.slug[lang] + '/';
}

export function youtubeId(url: string) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** First sentence of a service's opening paragraph, truncated at a word boundary. */
export function serviceSummary(s: Service, lang: Lang, max = 150) {
  const first = s.body[lang][0] ?? '';
  const m = first.match(/^.+?[.!?](?=\s|$)/);
  const line = (m ? m[0] : first).trim();
  if (line.length <= max) return line;
  const cut = line.lastIndexOf(' ', max);
  return (cut > 0 ? line.slice(0, cut) : line.slice(0, max)) + '…';
}

/** Service name without the leading "Dịch vụ …" / trailing "… Services" wrapper. */
export function serviceShortTitle(s: Service, lang: Lang) {
  const label = s.title[lang].replace(/^Dịch vụ\s+/i, '').replace(/\s+Services?$/i, '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function servicesIn(g: ServiceGroup): Service[] {
  return services.filter((s) => s.group === g);
}

/** All services in terminal route order (maritime → wharf → yard → gate). */
export const serviceOrder: Service[] = groups.flatMap(servicesIn);

const SERVICE_GUIDE_RULES: Record<string, RegExp> = {
  'nang-ha-container': /nâng container|hạ container/,
  'dong-rut-container': /đóng rút/,
  'smart-gate': /cổng tự động|app tài xế/,
  'xep-do-container': /hãng tàu/,
};

/** Matching user guides for a service, videos before PDFs. */
export function serviceGuides(s: Service): Guide[] {
  const rule = SERVICE_GUIDE_RULES[s.slug.vi];
  if (!rule) return [];
  const matched = guides.filter((g) => rule.test(g.title.toLowerCase()));
  return [...matched.filter((g) => g.kind === 'video'), ...matched.filter((g) => g.kind !== 'video')];
}

function dmyKey(date: string) {
  const [d = '0', m = '0', y = '0'] = date.split('/');
  return `${y.padStart(4, '0')}${m.padStart(2, '0')}${d.padStart(2, '0')}`;
}

/** Most recent published tariffs for `lang`, sorted by effective date (dd/mm/yyyy) descending. */
export function currentTariffs(lang: Lang, n = 3): Tariff[] {
  return tariffs
    .filter((t) => t.lang === lang)
    .sort((a, b) => dmyKey(b.effective).localeCompare(dmyKey(a.effective)))
    .slice(0, n);
}
