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
