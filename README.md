# Website Cảng Quốc tế TIL Cảng Hải Phòng (HTIT)

Giao diện mới cho https://htit.com.vn, build tĩnh bằng [Astro](https://docs.astro.build). Trang chủ có cảnh 3D cảng Lạch Huyện dựng bằng Three.js; chuyển động cuộn dùng GSAP ScrollTrigger + Lenis.

## Chạy

```sh
npm install
npx astro dev --background   # http://localhost:4321  (astro dev stop | status | logs)
npm run build                # xuất ra dist/
npm run preview              # xem bản build
```

Kết quả `dist/` là HTML tĩnh: chép lên bất kỳ máy chủ web nào (Nginx, Apache, IIS, Cloudflare Pages…).

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/pages/` | Định tuyến. Tiếng Việt ở gốc, tiếng Anh dưới `/en/`. Bài viết giữ nguyên URL cũ (`/[slug]/`). |
| `src/pages/[...legacy].astro` | Trang chuyển hướng cho URL cũ (`gioi-thieu.html`, `maritime-services.html`, `/news/`, `/bieu-cuoc/…`, `/huong-dan/…`, `/category/…`). |
| `src/views/` | Giao diện từng trang, nhận `lang` để dùng chung cho hai ngôn ngữ. |
| `src/i18n/ui.ts` | Hotline, email, mạng xã hội, đường dẫn ePort, menu và nhãn giao diện. |
| `src/i18n/content.ts` | Nội dung tĩnh: giới thiệu, cột mốc, thiết bị, hãng tàu, sơ đồ tổ chức, trang chủ. |
| `src/data/*.json` | Tin tức, biểu cước, tài liệu hướng dẫn, thư viện, dịch vụ. |
| `src/scripts/port-scene.ts` | Cảnh 3D (cầu bến, cẩu STS, RTG, xe đầu kéo, tàu, cổng). |
| `public/` | Ảnh, PDF, video, giữ nguyên đường dẫn của site cũ (`/wp-content/uploads/…`, `/images/…`). |

## Cập nhật nội dung từ WordPress

Tin tức, biểu cước, hướng dẫn và thư viện vẫn được nhập trên WordPress cũ. Đồng bộ về site mới:

```sh
python scripts/sync-content.py              # cập nhật JSON + tải ảnh/PDF mới
python scripts/sync-content.py --no-assets  # chỉ cập nhật JSON
python scripts/make-variants.py             # tạo ảnh WebP 640/1280/1920 px cho ảnh mới
npm run build
```

`make-variants.py` (cần Pillow) ghi kích thước ảnh và các bản thu nhỏ vào `src/data/images.json`; component `src/components/Img.astro` đọc file này để sinh `srcset`, nên điện thoại chỉ tải ảnh 640 px. Ảnh chưa có trong manifest vẫn hiển thị bình thường, chỉ không có bản thu nhỏ.

Cần Python 3 với `requests` và `beautifulsoup4`. Script đọc REST API `/wp-json/wp/v2/…` và các trang danh sách, đổi link tài nguyên về đường dẫn nội bộ, rồi bỏ qua file đã có.

Dịch vụ (`services.json`) và nội dung trong `src/i18n/` được sửa trực tiếp trong code.

## Form liên hệ

Form gửi tới Contact Form 7 (form #259) của WordPress hiện tại:

```
https://htit.com.vn/wp-json/contact-form-7/v1/contact-forms/259/feedback
```

Đổi địa chỉ bằng biến môi trường lúc build: `PUBLIC_CF7_ENDPOINT=… npm run build`.

Nếu site mới và WordPress khác tên miền, WordPress phải cho phép CORS từ tên miền mới; nếu không trình duyệt sẽ chặn và form hiện thông báo lỗi kèm email htit@htit.com.vn.

## Kiểm tra giao diện

Cần Google Chrome đã cài trên máy.

```sh
node scripts/shot.mjs / out/home 1440 900 0 0.25 0.5   # chụp hero ở các mốc cuộn
node scripts/shot.mjs /gioi-thieu/ out/about 390 844   # chụp toàn trang
node scripts/check-overflow.mjs /lien-he/              # tìm phần tử tràn ngang ở 390px
```

Mặc định các script trỏ tới dev server `http://localhost:4321`; đặt `BASE=http://localhost:4400` (hoặc địa chỉ khác) để kiểm tra bản build.

Đo độ mượt khi cuộn (dùng GPU thật của máy):

```sh
npm run build && npx astro preview --port 4400
BASE=http://localhost:4400 STEPS=60 DPR=1 node scripts/perf.mjs / 1440 900
```

Script in thời gian khung hình (median, p95, max), số khung hình > 33 ms và các long task lúc tải trang. Thêm `?perf` vào URL trang chủ rồi gọi `__sceneInfo()` trong console để xem số draw call, tam giác và shader của cảnh 3D.

## Hiệu năng và trợ năng

- Cảnh 3D chỉ render khi hero hiển thị trên màn hình; máy yếu hoặc màn hình hẹp dùng chế độ nhẹ.
- Cảnh được dựng sau khi trang tải xong, chia nhỏ từng bước để không khóa thao tác; shader biên dịch song song, bóng đổ tính một lần, độ phân giải tự hạ khi máy không theo kịp 60 fps.
- Cuộn mượt (Lenis), ScrollTrigger và cảnh 3D chạy chung một nhịp khung hình của GSAP, tránh giật do lệch nhịp.
- Máy không có WebGL thấy ảnh tĩnh thay thế.
- `prefers-reduced-motion` tắt cuộn mượt, ghim trang và hoạt cảnh.

## Triển khai

Push lên `main` — Vercel tự build và phát hành tại https://htit-redesign.vercel.app. Kiểm tra deployment ở trạng thái READY và URL trả 200 trước khi báo hoàn tất.
