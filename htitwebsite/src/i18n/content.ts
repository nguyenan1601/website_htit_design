import { EPORT, EPORT_INVOICE, EPORT_VESSEL, routes, type Lang } from './ui';

/** Terminal key figures. Kept in one place: the 3D hero, About and Home all read from here. */
export const figures = {
  area: { value: '47', unit: 'ha' },
  quay: { value: '750', unit: 'm' },
  dwt: { value: '165.000', valueEn: '165,000', unit: 'DWT' },
  barge: { value: '150', unit: 'm' },
};

export const technology = ['CATOS', 'E-Port', 'SmartGate', 'SAP', 'EAMS', 'AI'];

export const equipment = {
  vi: [
    { qty: '06', name: 'STS', note: 'Cẩu bờ' },
    { qty: '02', name: 'Slewing Portal Cranes', note: 'Cẩu chân đế' },
    { qty: '24', name: 'E-RTG', note: 'Cẩu khung bánh lốp chạy điện' },
    { qty: '02 + 01', name: 'Reach Stackers & Empty Handle Container', note: 'Xe nâng' },
    { qty: '50', name: 'Terminal Truck', note: 'Xe đầu kéo nội bộ' },
  ],
  en: [
    { qty: '06', name: 'STS', note: 'Ship-to-shore cranes' },
    { qty: '02', name: 'Slewing Portal Cranes', note: 'Portal cranes' },
    { qty: '24', name: 'E-RTG', note: 'Electric rubber-tyred gantries' },
    { qty: '02 + 01', name: 'Reach Stackers & Empty Handle Container', note: 'Container handlers' },
    { qty: '50', name: 'Terminal Truck', note: 'Internal tractors' },
  ],
};

export const shippingLines = [
  { name: 'MSC', logo: '/images/home/kh-1.png', url: 'https://www.msc.com/' },
  { name: 'COSCO Shipping', logo: '/images/home/kh-2.png', url: 'https://lines.coscoshipping.com/home' },
  { name: 'ZIM', logo: '/images/home/kh-3.png', url: 'https://www.zim.com/' },
  // The old site linked this OOCL logo to one-line.com; pointed at OOCL here.
  { name: 'OOCL', logo: '/images/home/kh-4.png', url: 'https://www.oocl.com/' },
  { name: 'HMM', logo: '/images/home/kh-5.png', url: 'https://www.hmm21.com/company.do' },
  { name: 'Yang Ming', logo: '/images/home/kh-6.png', url: 'https://www.yangming.com/en' },
];

/** "Dịch vụ khách hàng" quick tools from the old home page. */
export function customerTools(lang: Lang) {
  const vi = lang === 'vi';
  return [
    { id: 'working', icon: 'crane', label: vi ? 'Tàu đang làm hàng' : 'Vessel under operation', desc: vi ? 'Theo dõi các tàu đang xếp dỡ tại cầu bến.' : 'Follow the vessels being worked at the berth.', url: EPORT_VESSEL },
    { id: 'schedule', icon: 'ship', label: vi ? 'Lịch tàu container' : 'Container ship schedule', desc: vi ? 'Lịch tàu đến, rời cảng của các tuyến container.' : 'Arrivals and departures of the container services.', url: EPORT_VESSEL },
    { id: 'productivity', icon: 'gauge', label: vi ? 'Năng suất xếp dỡ' : 'Handling productivity', desc: vi ? 'Năng suất xếp dỡ của từng tàu tại cảng.' : 'Handling rates for each vessel at the terminal.', url: EPORT },
    { id: 'invoice', icon: 'invoice', label: vi ? 'Hóa đơn điện tử' : 'Electronic invoice', desc: vi ? 'Tra cứu và tải hóa đơn điện tử.' : 'Look up and download electronic invoices.', url: EPORT_INVOICE },
    { id: 'customer', icon: 'user', label: vi ? 'Khách hàng' : 'Customer', desc: vi ? 'Đăng nhập ePort để quản lý giao dịch với cảng.' : 'Sign in to ePort to manage your business with the terminal.', url: EPORT },
    { id: 'shift', icon: 'clock', label: vi ? 'Kế hoạch CA' : 'Shift schedule', desc: vi ? 'Kế hoạch ca làm việc tại cảng.' : 'The shift plan at the terminal.', url: EPORT },
    { id: 'tariff', icon: 'tariff', label: vi ? 'Biểu cước' : 'Tariff', desc: vi ? 'Biểu cước các dịch vụ của cảng.' : 'Rates for the terminal’s services.', url: routes.tariffs[lang] },
    { id: 'notice', icon: 'bell', label: vi ? 'Thông báo khách hàng' : 'Customer notification', desc: vi ? 'Thông báo mới nhất dành cho khách hàng.' : 'The latest notices for customers.', url: routes.news[lang] },
  ];
}

export const home = {
  vi: {
    title: 'Cảng Quốc tế TIL Cảng Hải Phòng (HTIT)',
    heroLead: 'Cảng container nước sâu tại Lạch Huyện, Cát Hải – cửa ngõ chiến lược của xuất nhập khẩu miền Bắc Việt Nam.',
    heroLinks: { about: 'Tổng quan về Cảng HTIT', library: 'Thư viện', news: 'Tin tức' },
    scrollHint: 'Cuộn để đi dọc bến cảng',
    stations: [
      {
        k: 'quay',
        title: 'Cầu bến chính dài 750 m',
        body: 'Sáu cẩu bờ STS phục vụ tàu mẹ cỡ lớn với năng lực tiếp nhận tàu đến 165.000 DWT.',
      },
      {
        k: 'barge',
        title: 'Bến sà lan dài 150 m',
        body: 'Kết nối hàng hóa bằng đường thủy nội địa với khu bến cảng Lạch Huyện.',
      },
      {
        k: 'yard',
        title: 'Tổng diện tích 47 ha',
        body: '24 E-RTG chạy điện và 50 xe đầu kéo nội bộ vận hành bãi container.',
      },
      {
        k: 'gate',
        title: 'Cổng Smart Gate & ePort',
        body: 'Nhận diện biển số, mã container và camera AI – xe ra vào cảng tự động.',
      },
    ],
    intro: [
      'HTIT là cảng container nước sâu tại khu vực Lạch Huyện, Cát Hải – cửa ngõ chiến lược của hoạt động xuất nhập khẩu miền Bắc Việt Nam.',
      'Được thành lập trên cơ sở liên doanh giữa Cảng Hải Phòng và Terminal Investment Limited (TIL) – nhà khai thác cảng hàng đầu thế giới thuộc Tập đoàn MSC, HTIT cung cấp dịch vụ khai thác container hiệu suất cao với hệ thống cẩu bờ hiện đại, mô hình vận hành tối ưu và hạ tầng linh hoạt đáp ứng các tàu mẹ kích cỡ lớn.',
      'Kết hợp kinh nghiệm hơn một thế kỷ trong khai thác cảng của Cảng Hải Phòng với năng lực quản trị và chuyên môn toàn cầu của TIL, HTIT hướng đến xây dựng một cảng nước sâu hiện đại, an toàn, tin cậy và hiệu quả, tạo ra chuỗi giá trị logistics vượt trội cho khách hàng trong nước và quốc tế.',
    ],
    aboutCta: 'Về công ty chúng tôi',
    toolsTitle: 'Dịch vụ khách hàng',
    toolsLead: 'Tra cứu lịch tàu, hóa đơn, biểu cước và thông báo – mở thẳng trên ePort.',
    opsYear: '2025',
    opsYearLabel: 'Chính thức hoạt động',
    techTitle: 'Công nghệ thông tin',
    equipTitle: 'Phương tiện thiết bị',
    locationTitle: 'Cảng cửa ngõ',
    location:
      'HTIT tọa lạc tại khu bến cảng Lạch Huyện, đặc khu Cát Hải, thành phố Hải Phòng – vị trí chiến lược giữ vai trò cửa ngõ xuất nhập khẩu hàng hóa miền Bắc. Với cơ sở hạ tầng hiện đại, công nghệ tiên tiến và đội ngũ nhân sự chuyên nghiệp, HTIT cung cấp dịch vụ xếp dỡ container, lưu kho bãi và logistics chất lượng cao, đáp ứng nhu cầu ngày càng lớn của khách hàng trong nước và quốc tế.',
    mapAlt: 'Bản đồ vị trí Cảng HTIT tại Lạch Huyện, Hải Phòng',
    openMap: 'Xem bản đồ',
    linesTitle: 'Hãng tàu đối tác',
    newsTitle: 'Tin tức & Sự kiện',
    newsLead:
      'Khám phá blog của chúng tôi để tìm hiểu những góc nhìn và chiến lược chuyên sâu trong ngành cảng biển – logistics – vận tải – chính sách.',
  },
  en: {
    title: 'Haiphong Port TIL International Terminal (HTIT)',
    heroLead: 'A deep-water container terminal at Lach Huyen, Cat Hai — the strategic gateway for Northern Vietnam’s import–export activities.',
    heroLinks: { about: 'Overview of HTIT', library: 'Library', news: 'News' },
    scrollHint: 'Scroll to travel along the quay',
    stations: [
      {
        k: 'quay',
        title: 'A 750 m main berth',
        body: 'Six STS quay cranes serve large mainline vessels, with capacity for ships up to 165,000 DWT.',
      },
      {
        k: 'barge',
        title: 'A 150 m barge berth',
        body: 'Inland-waterway connections into the Lach Huyen port area.',
      },
      {
        k: 'yard',
        title: '47 ha of terminal',
        body: '24 electric RTGs and 50 terminal trucks run the container yard.',
      },
      {
        k: 'gate',
        title: 'Smart Gate & ePort',
        body: 'Number-plate and container-code recognition with AI cameras let trucks pass the gate automatically.',
      },
    ],
    intro: [
      'HTIT is a deep-water container terminal located in Lach Huyen, Cat Hai — the strategic gateway for Northern Vietnam’s import–export activities.',
      'Established as a joint venture between Port of Hai Phong Joint Stock Company and Terminal Investment Limited (TIL) — a leading global port operator under the MSC Group, HTIT delivers high-performance container handling through state-of-the-art quay cranes, optimized yard operations and scalable infrastructure designed to accommodate large mainline vessels.',
      'By combining Port of Hai Phong century-long operational experience with TIL’s global expertise and management excellence, HTIT is committed to providing a modern, safe, reliable and highly efficient terminal that creates superior logistics value for both domestic and international customers.',
    ],
    aboutCta: 'About us',
    toolsTitle: 'Customer services',
    toolsLead: 'Vessel schedules, invoices, tariffs and notices — straight from ePort.',
    opsYear: '2025',
    opsYearLabel: 'Official operation',
    techTitle: 'Information technology',
    equipTitle: 'Equipment & machinery',
    locationTitle: 'Gateway port',
    location:
      'Situated at the Lach Huyen port complex in the Cat Hai Special Zone of Hai Phong City, HTIT occupies a strategic position as a major gateway for cargo import and export in Northern Vietnam. Equipped with modern infrastructure, advanced technology, and a highly skilled workforce, HTIT delivers high-quality container handling, warehousing, and logistics services to meet the increasing needs of domestic and international clients.',
    mapAlt: 'Map of HTIT’s location at Lach Huyen, Hai Phong',
    openMap: 'View map',
    linesTitle: 'Shipping line partners',
    newsTitle: 'News & Events',
    newsLead: 'Explore our news and updates for insights into port operations and terminal performance.',
  },
};

export const about = {
  vi: {
    title: 'Về chúng tôi',
    tabs: ['Giới thiệu', 'Tầm nhìn – Sứ mệnh & Giá trị cốt lõi', 'Bộ máy công ty'],
    profileTitle: 'Thông tin công ty',
    profileHeadline:
      'Cảng Quốc tế TIL Cảng Hải Phòng – Cảng nước sâu tại Lạch Huyện, một cửa ngõ quan trọng của xuất nhập khẩu miền Bắc',
    profile: [
      'Công ty TNHH Cảng Quốc tế TIL Cảng Hải Phòng (HTIT) được thành lập trên cơ sở liên doanh giữa Công ty Cổ phần Cảng Hải Phòng – doanh nghiệp khai thác cảng biển lớn nhất miền Bắc Việt Nam, và Terminal Investment Limited SA (TIL) – công ty con của hãng tàu MSC, tập đoàn vận tải container lớn nhất thế giới.',
      'TIL là đơn vị chuyên đầu tư và vận hành hệ thống cảng container toàn cầu, giữ vai trò quan trọng trong chuỗi logistics quốc tế của MSC. Sự kết hợp giữa bề dày kinh nghiệm khai thác cảng của Cảng Hải Phòng với tiềm lực tài chính, công nghệ và mạng lưới toàn cầu của TIL đã tạo nên một thương hiệu cảng nước sâu hiện đại, hội nhập quốc tế ngay tại khu vực Hải Phòng.',
      'HTIT tọa lạc tại khu bến cảng Lạch Huyện, đặc khu Cát Hải, thành phố Hải Phòng – vị trí chiến lược giữ vai trò cửa ngõ xuất nhập khẩu hàng hóa miền Bắc. Với cơ sở hạ tầng hiện đại, công nghệ tiên tiến và đội ngũ nhân sự chuyên nghiệp, HTIT cung cấp dịch vụ xếp dỡ container, lưu kho bãi và logistics chất lượng cao, đáp ứng nhu cầu ngày càng lớn của khách hàng trong nước và quốc tế.',
    ],
    milestonesTitle: 'Cột mốc',
    milestones: [
      {
        date: '14/11/2024',
        text: 'Nhận Giấy chứng nhận đăng ký đầu tư từ Ban Quản lý Khu kinh tế Hải Phòng, đánh dấu sự khởi đầu của liên doanh.',
        img: '/images/about/img_about1.png',
      },
      {
        date: '20/12/2024',
        text: 'Chính thức được cấp Giấy chứng nhận đăng ký doanh nghiệp từ Sở Tài chính thành phố Hải Phòng, thành lập Công ty TNHH Cảng Quốc tế TIL Cảng Hải Phòng.',
        img: '/images/about/img_about2.png',
      },
      {
        date: '05/04/2025',
        text: 'Đón chuyến tàu đầu tiên – GREENVILLE của hãng tàu MSC, sự kiện quan trọng khẳng định năng lực khai thác và vận hành cảng nước sâu.',
        img: '/images/about/img_about3.png',
      },
      {
        date: '13/05/2025',
        text: 'Tổ chức lễ khánh thành bến cảng container số 3 và 4 Lạch Huyện, mở ra giai đoạn phát triển mới, nâng cao khả năng tiếp nhận tàu trọng tải lớn và thu hút nhiều tuyến dịch vụ quốc tế.',
        img: '/images/about/img_about4.png',
      },
    ],
    visionTitle: 'Tầm nhìn – Sứ mệnh & Giá trị cốt lõi',
    visionLead:
      'Cảng HTIT không chỉ đặt mục tiêu trở thành một điểm đến logistics hàng đầu tại khu vực mà còn khẳng định vị thế trên bản đồ cảng biển quốc tế. Chúng tôi định hướng phát triển bền vững thông qua việc mở rộng mạng lưới toàn cầu, nâng cao chất lượng dịch vụ và tối ưu hiệu quả hoạt động. Với chiến lược này, HTIT mong muốn đem lại những giá trị lâu dài, vững chắc cho khách hàng, đối tác và cộng đồng.',
    journeyTitle: 'Hành trình chinh phục thành công và khẳng định tên tuổi',
    figureLabels: { area: 'Tổng diện tích', quay: 'Chiều dài cầu bến chính', dwt: 'Năng lực tiếp nhận tàu', barge: 'Chiều dài bến sà lan' },
    values: [
      {
        title: 'Khát vọng phát triển toàn cầu',
        text: 'HTIT luôn tìm kiếm và nắm bắt cơ hội để mở rộng thị trường, gia tăng năng lực cạnh tranh và mang lại lợi ích tối ưu cho khách hàng. Chúng tôi coi sự hài lòng và thành công của khách hàng là thước đo quan trọng nhất cho sự phát triển.',
      },
      {
        title: 'Minh bạch và trách nhiệm',
        text: 'Với một đội ngũ nhân sự giàu kinh nghiệm, tận tâm và đáng tin cậy, HTIT xây dựng văn hóa làm việc minh bạch, đề cao tinh thần trách nhiệm và sự chuyên nghiệp. Chúng tôi luôn cam kết đồng hành cùng khách hàng và đối tác trên nền tảng niềm tin và uy tín.',
      },
      {
        title: 'Xuất sắc và đổi mới',
        text: 'HTIT không ngừng đổi mới công nghệ, cải tiến quy trình và nâng cao năng lực quản trị để cung cấp những dịch vụ chất lượng cao nhất. Sự xuất sắc chính là mục tiêu, còn đổi mới là động lực thúc đẩy chúng tôi bứt phá và khẳng định vị thế trên thị trường quốc tế.',
      },
    ],
    visionLabel: 'Tầm nhìn',
    vision:
      'Cảng HTIT không chỉ đặt mục tiêu trở thành một điểm đến logistics hàng đầu tại khu vực mà còn khẳng định vị thế trên bản đồ cảng biển quốc tế. Chúng tôi định hướng phát triển bền vững thông qua việc mở rộng mạng lưới toàn cầu, nâng cao chất lượng dịch vụ và tối ưu hiệu quả hoạt động. Với chiến lược này, HTIT mong muốn đem lại những giá trị lâu dài, vững chắc cho khách hàng, đối tác và cộng đồng.',
    missionLabel: 'Sứ mệnh',
    mission:
      'HTIT hoạt động với triết lý “tập trung toàn cầu, thấu hiểu địa phương”. Điều đó có nghĩa, chúng tôi luôn nắm bắt xu hướng phát triển của ngành hàng hải thế giới, đồng thời am hiểu đặc thù của thị trường và khách hàng tại Việt Nam. Sự xuất sắc trong từng dịch vụ, tinh thần đổi mới không ngừng và mục tiêu lợi nhuận bền vững chính là kim chỉ nam cho mọi hoạt động. HTIT cam kết phục vụ khách hàng bằng sự tận tâm, mang lại những trải nghiệm vượt trên mong đợi, đồng hành cùng đối tác trong mọi hành trình.',
    structureTitle: 'Bộ máy công ty',
    orgAlt: 'Sơ đồ bộ máy công ty HTIT',
    gatewayTitle: 'Cảng cửa ngõ quốc tế Hải Phòng',
    gateway:
      'HTIT tọa lạc tại khu bến cảng Lạch Huyện, đặc khu Cát Hải, thành phố Hải Phòng – vị trí chiến lược giữ vai trò cửa ngõ xuất nhập khẩu hàng hóa miền Bắc. Với cơ sở hạ tầng hiện đại, công nghệ tiên tiến và đội ngũ nhân sự chuyên nghiệp, HTIT cung cấp dịch vụ xếp dỡ container, lưu kho bãi và logistics chất lượng cao, đáp ứng nhu cầu ngày càng lớn của khách hàng trong nước và quốc tế.',
    locationLabel: 'Vị trí của chúng tôi',
    logisticsHeadline:
      'HTIT luôn hướng tới mục tiêu trở thành điểm đến logistics hàng đầu tại khu vực, khẳng định vị thế trên bản đồ cảng biển quốc tế',
    logisticsLabel: 'Logistics của chúng tôi',
    logistics:
      'Sự kết hợp giữa bề dày kinh nghiệm khai thác cảng của Cảng Hải Phòng với tiềm lực tài chính, công nghệ và mạng lưới toàn cầu của TIL đã tạo nên một thương hiệu cảng nước sâu hiện đại, hội nhập quốc tế ngay tại khu vực Hải Phòng.',
    allServices: 'Xem tất cả dịch vụ',
    commitment: 'HTIT cam kết vận hành an toàn, minh bạch, hiệu quả!',
    support: 'Liên hệ hỗ trợ',
  },
  en: {
    title: 'About us',
    tabs: ['Introduction', 'Vision – Mission & Core values', 'Organizational structure'],
    profileTitle: 'Company profile',
    profileHeadline:
      'TIL International Port of Hai Phong – A Deep-Sea Port at Lach Huyen, a Key Gateway for Northern Vietnam’s Import and Export Activities',
    profile: [
      'TIL Hai Phong International Terminal Company Limited (HTIT) was established as a joint venture between Hai Phong Port Joint Stock Company – the largest seaport operator in Northern Vietnam – and Terminal Investment Limited SA (TIL), a subsidiary of MSC, the world’s largest container shipping group.',
      'TIL is a specialized investor and operator of a global container terminal network, playing a vital role in MSC’s international logistics chain. The combination of Hai Phong Port’s extensive experience in port operations with TIL’s financial strength, advanced technology, and global network has created a modern deep-sea port brand with international integration right in the Hai Phong area.',
      'Located at the Lach Huyen port complex in the Cat Hai Special Zone of Hai Phong City, HTIT occupies a strategic position as a major gateway for cargo import and export in Northern Vietnam. Equipped with modern infrastructure, advanced technology, and a highly skilled workforce, HTIT delivers high-quality container handling, warehousing, and logistics services to meet the increasing needs of domestic and international clients.',
    ],
    milestonesTitle: 'Milestones',
    milestones: [
      {
        date: '14/11/2024',
        text: 'Investment Registration Certificate issued by the Hai Phong Economic Zone Authority, marking the start of the joint venture.',
        img: '/images/about/img_about1.png',
      },
      {
        date: '20/12/2024',
        text: 'Enterprise Registration Certificate issued by the Hai Phong Department of Finance, marking the establishment of TIL Hai Phong International Terminal Company Limited.',
        img: '/images/about/img_about2.png',
      },
      {
        date: '05/04/2025',
        text: 'The arrival of the first vessel, MSC GREENVILLE, marked a major milestone, demonstrating the terminal’s capability to operate and handle deep-sea port operations effectively.',
        img: '/images/about/img_about3.png',
      },
      {
        date: '13/05/2025',
        text: 'The inauguration of Lach Huyen Container Terminals No. 3 and 4 marked a new development phase, significantly enhancing the terminal’s capacity to receive large-tonnage vessels and attract additional international shipping services.',
        img: '/images/about/img_about4.png',
      },
    ],
    visionTitle: 'Vision – Mission & Core values',
    visionLead:
      'HTIT Port aspires not only to be a leading regional logistics destination but also to strengthen its position on the global seaport map. Guided by a sustainable development strategy, we focus on expanding our global network, improving service quality, and optimizing operational efficiency, thereby delivering lasting and sustainable value to our customers, partners, and the wider community.',
    journeyTitle: 'A journey of success and brand recognition',
    figureLabels: { area: 'Total land area', quay: 'Main berth length', dwt: 'Vessel capacity', barge: 'Barge berth length' },
    values: [
      {
        title: 'Aspiration for global development',
        text: 'HTIT consistently pursues and capitalizes on opportunities to expand its market presence, strengthen competitiveness, and deliver optimal value to customers. We consider customer satisfaction and success to be the ultimate benchmarks of our sustainable development.',
      },
      {
        title: 'Transparency and accountability',
        text: 'Backed by a team of highly experienced, dedicated, and trustworthy professionals, HTIT cultivates a transparent work culture that upholds strong accountability and professionalism. We are firmly committed to working alongside our customers and partners, built on a foundation of trust and reputation.',
      },
      {
        title: 'Excellence and innovation',
        text: 'HTIT remains committed to continuous technological innovation, process improvement, and enhanced management capabilities to deliver services of the highest quality. While excellence is our ultimate objective, innovation serves as the driving force enabling us to advance and affirm our position in the global marketplace.',
      },
    ],
    visionLabel: 'Vision',
    vision:
      'HTIT Port aspires not only to be a leading regional logistics destination but also to strengthen its position on the global seaport map. Guided by a sustainable development strategy, we focus on expanding our global network, improving service quality, and optimizing operational efficiency, thereby delivering enduring value to our customers, partners, and the wider community.',
    missionLabel: 'Mission',
    mission:
      'HTIT operates based on the philosophy of “global focus, local insight,” whereby we closely follow global maritime industry developments while maintaining a deep understanding of the local market and customer needs in Vietnam. Excellence in service delivery, continuous innovation, and the pursuit of sustainable profitability guide all our activities. HTIT is dedicated to serving customers with commitment, exceeding expectations, and standing alongside our partners in every endeavor.',
    structureTitle: 'Company structure',
    orgAlt: 'HTIT organizational chart',
    gatewayTitle: 'Hai Phong international gateway port',
    gateway:
      'Situated at the Lach Huyen port complex in the Cat Hai Special Zone of Hai Phong City, HTIT occupies a strategic position as a major gateway for cargo import and export in Northern Vietnam. Equipped with modern infrastructure, advanced technology, and a highly skilled workforce, HTIT delivers high-quality container handling, warehousing, and logistics services to meet the increasing needs of domestic and international clients.',
    locationLabel: 'Our location',
    logisticsHeadline:
      'HTIT strives to establish itself as a leading regional logistics hub while strengthening its position on the global seaport map.',
    logisticsLabel: 'Our logistics',
    logistics:
      'The synergy between Hai Phong Port’s long-standing operational expertise and TIL’s strong financial capacity, advanced technology, and extensive global network has given rise to a modern deep-sea port brand with a high level of international integration in the Hai Phong area.',
    allServices: 'View all services',
    commitment: 'HTIT is committed to safe, transparent, and efficient operations!',
    support: 'Customer support',
  },
};

/** Org chart rebuilt from the old image (typos "Accouting"/"Excutive" corrected). */
export const orgChart = {
  top: ['CEO', 'Deputy CEO'],
  staff: ['Internal Controller', 'Executive Assistant'],
  divisions: [
    { head: 'COO', managers: ['Operation Manager', 'Technical Manager', 'IT Manager', 'HSSE Manager'], staff: [] },
    { head: 'CCO', managers: ['Billings Manager', 'Sales Manager', 'Marketing Manager'], staff: [] },
    {
      head: 'CFO',
      managers: ['Senior Financial Manager'],
      staff: ['Accounting & Tax Manager', 'Procurement Manager', 'Treasurer'],
    },
    {
      head: 'CHRO',
      managers: ['Admin Manager', 'Recruitment & Engagement Manager'],
      staff: ['CnB Specialist', 'Training Specialist'],
    },
    { head: 'Legal Manager', managers: [], staff: ['Claim Executive', 'Risk & Insurance Executive'] },
  ],
};

export const servicePage = {
  vi: {
    title: 'Dịch vụ',
    lead: '11 dịch vụ khai thác container tại cảng nước sâu Lạch Huyện, vận hành 24/7 – từ lai dắt tàu đến cổng tự động.',
    list: 'Danh sách dịch vụ',
    description: 'Mô tả dịch vụ',
    supportCenter: 'Trung tâm hỗ trợ',
    contact: 'Liên hệ',
    ctaTitle: 'Cửa ngõ vươn ra thế giới',
    ctaText: 'Nền tảng cho dòng chảy thương mại bền vững!',
    ctaButton: 'Liên hệ hỗ trợ',
    next: 'Dịch vụ tiếp theo',
  },
  en: {
    title: 'Services',
    lead: 'Eleven container terminal services at the Lach Huyen deep-water port, running 24/7 – from towage to the automated gate.',
    list: 'Our services',
    description: 'Service description',
    supportCenter: 'Support center',
    contact: 'Contact',
    ctaTitle: 'Your gateway to the world',
    ctaText: 'A foundation for sustainable trade flows!',
    ctaButton: 'Customer support',
    next: 'Next service',
  },
};

/** Where each service stage happens and what it covers; shared by the services list and detail pages. */
export const serviceStages = {
  vi: {
    zone: { maritime: 'Trên luồng và vùng nước', wharf: 'Tại cầu bến', yard: 'Trong bãi', gate: 'Tại cổng cảng' },
    lead: {
      maritime: 'Lai dắt, neo đậu và buộc/cởi dây đưa tàu cập cầu bến an toàn.',
      wharf: 'Cẩu bờ và đội công nhân đưa container qua mạn tàu, đúng nhịp tàu chạy.',
      yard: 'Bãi xếp dỡ, đóng rút và các nghiệp vụ gia tăng giữ hàng luôn trong tầm kiểm soát.',
      gate: 'Cổng thông minh, cân và thủ tục phương tiện — container rời cảng không chờ giấy tờ.',
    },
  },
  en: {
    zone: { maritime: 'In the fairway', wharf: 'At the quay', yard: 'In the yard', gate: 'At the gate' },
    lead: {
      maritime: 'Towage, mooring and line handling bring the vessel safely alongside.',
      wharf: 'Quay cranes and gangs move the container across the ship’s rail, in step with the vessel.',
      yard: 'Storage, stuffing and value-added work keep every box under control on the yard.',
      gate: 'Smart gate, weighing and vehicle clearance — boxes leave without waiting on paper.',
    },
  },
};
