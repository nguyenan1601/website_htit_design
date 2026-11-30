# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three audiences, deliberately equal in priority (confirmed, not inferred):

- **Business customers** — cargo owners, freight forwarders, shipping lines and their agents. They check tariffs, schedules, procedures and notices, then move into ePort to do the actual work.
- **Partners and institutions** — strategic partners, port authorities, press. They need proof of capability and credibility.
- **Existing customers in support** — they arrive with a specific question (a tariff, a document, a hotline) and want it answered without a phone call.

## Product Purpose

Official public site of Haiphong Port TIL International Terminal (HTIT). It exists to do two jobs at once, with self-service lookup ranked first: let customers find tariffs, schedules, documents and notices themselves, and give partners and institutions a credible account of the terminal. Success means fewer routine calls and emails reaching the operations and commercial desks, and a terminal that reads as a first-tier deep-water gateway rather than a local berth.

## Positioning

A deep-water container terminal at Lach Huyen, Cat Hai, Hai Phong — a joint venture of Port of Hai Phong (over a century of port operations) and Terminal Investment Limited (TIL), MSC Group's terminal operator. The combination is the claim: local operating depth plus global terminal management, positioned as the strategic gateway for Northern Vietnam's import-export trade.

## Operating Context

- The terminal runs 24/7; visitors arrive from desktop and mobile, often at a desk or on a phone between other tasks.
- Real workflows the site serves: checking a tariff before quoting a customer, finding a procedure document, reading a customer notice, confirming a vessel call, then leaving for ePort (external system) to transact.
- Content is published by the terminal's own team through WordPress; the public site is the reading surface, not the authoring tool.
- Vietnamese is the operating language; English serves international shipping lines and partners.
- Published contact channels: htit@htit.com.vn, operations hotline 0822 569 158, commercial hotline 02253 933 888.

## Capabilities and Constraints

- Astro static build (`htitwebsite`), deployed to htit.com.vn; no server runtime on the public site.
- Bilingual VI/EN routes; VI is the default and both languages carry the same facts.
- Sections: home, about, services (with detail pages), tariff lookup, news/events (with post pages), library, guides, careers, financial reports, contact, 404.
- Data lives in `src/data/*.json` (posts, services, tariffs, guides, library, images) and `src/i18n/*.ts`; figures are centralised in `src/i18n/content.ts` and reused by the 3D hero, About and Home.
- External ePort links are entry points, not integrations: the site does not read or write ePort data.
- WordPress is the confirmed content source. The sync mechanism (build-time export vs. runtime API) is an open decision and must not be assumed.
- No invented IMO numbers, capacities, certifications, testimonials or benchmark claims. Only figures already published by HTIT may appear.

## Brand Commitments

- Official name: Haiphong Port TIL International Terminal, abbreviated HTIT; joint-venture lockup with Port of Hai Phong and TIL/MSC partner marks already in the site header and preloader.
- Voice: official, factual, calm; Vietnamese first.
- The hero-branded vessel is MSC KALINA and must stay exactly that — no other vessel identity or unverified ship facts.

## Evidence on Hand

- Real published content: `src/data/posts.json` (news and events), `services.json`, `tariffs.json`, `guides.json`, `library.json`.
- Terminal facts in use: 47 ha yard, 750 m main quay (berths 3 & 4), vessels up to 165,000 DWT, 150 m barge berth, 6 STS cranes, 24 E-RTG, 50 terminal trucks, 2 + 1 reach stackers, 24/7 operations.
- Partner and project imagery under `public/images/`.
- Absences future work must not fill in: no customer testimonials, no pricing or SLA commitments, no certifications, no traffic or volume statistics beyond those already published.

## Product Principles

1. Answer before asking — the tariff, the document, the notice should be reachable in one or two moves, without a form or a call.
2. One set of facts, two languages — never let VI and EN drift apart; both must state the same numbers and contacts.
3. Prove, don't claim — capability is shown with the terminal's own figures and assets, never with invented benchmarks.
4. Official does not mean inert — the site is the public face of a 24/7 operation and should feel like a working terminal, not a brochure.
5. Leave transactions to ePort — the site routes people to the system that owns the transaction and never pretends to be it.
