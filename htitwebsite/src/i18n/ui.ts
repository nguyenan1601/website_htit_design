export type Lang = 'vi' | 'en';

export const EPORT = 'https://eport.htit.com.vn/';
export const EPORT_VESSEL = 'https://eport.htit.com.vn/search?item=vessel';
export const EPORT_INVOICE = 'https://eport.htit.com.vn/search?item=invoice';
export const EPORT_CONTAINER = 'https://eport.htit.com.vn/search?item=container';

export const contact = {
  email: 'htit@htit.com.vn',
  hotlineOps: { display: '0822 569 158', tel: '0822569158' },
  hotlineCommercial: { display: '02253 933 888', tel: '02253933888' },
  zalo: 'https://zalo.me/0823612958',
  facebook: 'https://www.facebook.com/profile.php?id=61574435700445',
  linkedin: 'https://www.linkedin.com/company/hai-phong-port-til-international-terminal/posts/?feedView=all',
  youtube: 'https://www.youtube.com/@htit_port',
  mapEmbed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3728.690276225322!2d106.8833035!3d20.7971206!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f10!3m3!1m2!1s0x314a69f2dd461e49%3A0xd55f12264bbea20d!2zQ8O0bmcgdHkgVE5ISCBj4bqhbmcgUXXhu5FjIHRlIFRJTCAtIEjDoGkgUGjDsm5nIFBvcnQ!5e0!3m2!1svi!2s!4v1739583333333!5m2!1svi!2s',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=20.7971206,106.8833035',
};

/** Page routes per language. Keys are stable ids used across the site. */
export const routes = {
  home: { vi: '/', en: '/en/' },
  about: { vi: '/gioi-thieu/', en: '/en/about/' },
  services: { vi: '/dich-vu/', en: '/en/services/' },
  news: { vi: '/tin-tuc-su-kien/', en: '/en/news/' },
  library: { vi: '/thu-vien/', en: '/en/library/' },
  guides: { vi: '/tai-lieu-huong-dan/', en: '/en/instruct/' },
  tariffs: { vi: '/tra-cuu-bieu-cuoc/', en: '/en/tariffs/' },
  contact: { vi: '/lien-he/', en: '/en/contact/' },
  careers: { vi: '/tuyen-dung/', en: '/en/careers/' },
  reports: { vi: '/bao-cao-tai-chinh/', en: '/en/financial-reports/' },
} as const;
export type RouteId = keyof typeof routes;

export const serviceBase = { vi: '/dich-vu/', en: '/en/services/' } as const;

export const ui = {
  vi: {
    siteName: 'Cảng Quốc tế TIL Cảng Hải Phòng',
    siteShort: 'HTIT',
    tagline: 'Cảng nước sâu tại Lạch Huyện, một cửa ngõ quan trọng của xuất nhập khẩu miền Bắc',
    address:
      'Bến số 3&4 Cảng nước sâu Lạch Huyện, khu phố Đôn Lương, Đặc khu Cát Hải, Thành phố Hải Phòng, Việt Nam',
    nav: {
      home: 'Trang chủ',
      about: 'Về chúng tôi',
      services: 'Dịch vụ',
      library: 'Thư viện',
      guides: 'Hướng dẫn',
      news: 'Tin tức',
      support: 'Hỗ trợ khách hàng',
      contact: 'Liên hệ',
      careers: 'Tuyển dụng',
      reports: 'Báo cáo tài chính',
    },
    support: {
      vessel: 'Lịch tàu',
      invoice: 'Tra cứu hóa đơn điện tử',
      tariff: 'Tra cứu biểu cước',
      container: 'Tra cứu vị trí container',
    },
    groups: {
      maritime: 'Dịch vụ hàng hải',
      wharf: 'Dịch vụ cầu bến',
      yard: 'Dịch vụ kho bãi',
      gate: 'Dịch vụ cổng',
    },
    eport: 'ePort',
    menu: 'Menu',
    close: 'Đóng',
    skip: 'Bỏ qua đến nội dung',
    langSwitch: 'English',
    langSwitchShort: 'EN',
    hotlineOps: 'Hotline Phòng Khai Thác',
    hotlineCommercial: 'Hotline Phòng Thương Vụ',
    email: 'Email',
    addressLabel: 'Địa chỉ',
    social: 'Mạng xã hội',
    contactNow: 'Liên hệ ngay',
    hours: 'Thời gian khai thác',
    hoursValue: 'Chúng tôi luôn sẵn sàng phục vụ 24/7!',
    footerAbout:
      'Tọa lạc tại khu bến cảng Lạch Huyện, đặc khu Cát Hải, thành phố Hải Phòng – vị trí chiến lược giữ vai trò cửa ngõ xuất nhập khẩu hàng hóa miền Bắc.',
    copyright: 'Bản quyền © 2025 HTIT. Bảo lưu mọi quyền.',
    readMore: 'Đọc tiếp',
    allNews: 'Xem tất cả bài viết',
    breadcrumbHome: 'Trang chủ',
    viewPdf: 'Xem PDF',
    watchVideo: 'Xem video',
    download: 'Tải về',
    view: 'Xem',
    published: 'Ngày đăng',
    backToNews: 'Quay lại Tin tức',
    relatedNews: 'Tin liên quan',
    share: 'Chia sẻ',
    floatingContact: 'Liên hệ nhanh',
    callZalo: 'Nhắn Zalo',
  },
  en: {
    siteName: 'Haiphong Port TIL International Terminal',
    siteShort: 'HTIT',
    tagline: 'A deep-water container terminal at Lach Huyen, the gateway for Northern Vietnam’s trade',
    address:
      'Berths No. 3 & 4, Lach Huyen Deep-Water Port, Don Luong Area, Cat Hai Special Zone, Hai Phong City, Vietnam',
    nav: {
      home: 'Home',
      about: 'About us',
      services: 'Services',
      library: 'Library',
      guides: 'Guides',
      news: 'News',
      support: 'Customer support',
      contact: 'Contact',
      careers: 'Careers',
      reports: 'Financial reports',
    },
    support: {
      vessel: 'Vessel schedule',
      invoice: 'E-invoice lookup',
      tariff: 'Tariff lookup',
      container: 'Container location',
    },
    groups: {
      maritime: 'Maritime services',
      wharf: 'Wharf services',
      yard: 'Warehouse & yard services',
      gate: 'Gateway services',
    },
    eport: 'ePort',
    menu: 'Menu',
    close: 'Close',
    skip: 'Skip to content',
    langSwitch: 'Tiếng Việt',
    langSwitchShort: 'VI',
    hotlineOps: 'Operations Department Hotline',
    hotlineCommercial: 'Commercial Department Hotline',
    email: 'Email',
    addressLabel: 'Address',
    social: 'Social media',
    contactNow: 'Contact us now',
    hours: 'Operating hours',
    hoursValue: 'We are ready to serve you 24/7!',
    footerAbout:
      'Located in Lach Huyen, Cat Hai Special Zone, Hai Phong — the strategic gateway for Northern Vietnam’s import–export activities.',
    copyright: 'Copyright © 2025 HTIT. All rights reserved.',
    readMore: 'Read more',
    allNews: 'View all posts',
    breadcrumbHome: 'Home',
    viewPdf: 'View PDF',
    watchVideo: 'Watch video',
    download: 'Download',
    view: 'View',
    published: 'Published',
    backToNews: 'Back to News',
    relatedNews: 'More news',
    share: 'Share',
    floatingContact: 'Quick contact',
    callZalo: 'Chat on Zalo',
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

export function href(id: RouteId, lang: Lang) {
  return routes[id][lang];
}
