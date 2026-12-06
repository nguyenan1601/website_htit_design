/**
 * The services in route order (fairway → quay → yard → gate), shared by the services overview and
 * every service page: one numbering, one short name per service, one photograph per stage.
 */
import type { Lang } from '../i18n/ui';
import { groups, services, type Service, type ServiceGroup } from './data';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** every service in route order, with its stage index and code (stage.order) */
export const route = groups.flatMap((g, gi) =>
  services
    .filter((x) => x.group === g)
    .map((x, xi) => ({ x, g, stage: gi, code: `${pad2(gi + 1)}.${pad2(xi + 1)}` })),
);
export type RouteStop = (typeof route)[number];

/** short stage names, as the journey rail prints them */
export const stageName: Record<Lang, Record<ServiceGroup, string>> = {
  vi: { maritime: 'Hàng hải', wharf: 'Cầu bến', yard: 'Kho bãi', gate: 'Cổng' },
  en: { maritime: 'Maritime', wharf: 'Quay', yard: 'Yard', gate: 'Gate' },
};

/** the photograph that stands for each stage */
export const stagePhoto: Record<ServiceGroup, string> = {
  maritime: '/images/laidattau.jpg',
  wharf: '/images/docontainer.jpg',
  yard: '/images/dich-vu-luu-bai.jpg',
  gate: '/images/dich-vu-cong.jpg',
};

/** the service's name without the "Dịch vụ … / … Services" wrapper every title carries */
export function shortTitle(s: Service, lang: Lang) {
  const t = s.title[lang].replace(/^Dịch vụ\s+/i, '').replace(/\s+Services?$/i, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** the first sentence of a service's opening paragraph */
export function remark(s: Service, lang: Lang, max = 150) {
  const first = s.body[lang][0] ?? '';
  const m = first.match(/^.+?[.!?](?=\s|$)/);
  const line = (m ? m[0] : first).trim();
  return line.length > max ? line.slice(0, line.lastIndexOf(' ', max)) + '…' : line;
}

/** the shared-element name that carries a service's photograph from card to page */
export const photoName = (s: Service) => `svc-${s.slug.en}`;
