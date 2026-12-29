# Dự án ma V2

[Bản web chính thức](https://du-an-ma-29b49.web.app) cho nhóm bạn ở xa. PWA dùng React, TypeScript, Tailwind, Supabase và Firebase Hosting. Google OAuth đã chuyển sang In production cho người dùng External. [Chính sách quyền riêng tư](https://du-an-ma-29b49.web.app/privacy.html) được liên kết từ màn hình đăng nhập và hồ sơ.

## Sử dụng V2

- Chọn dự án trên thanh đầu. Trên điện thoại, mở menu bên trái. Trong Hồ sơ, chọn một thành phố chung cho mọi dự án, hoặc xóa tên thành phố để ngừng chia sẻ.
- Tạo hạng mục, thêm hoạt động rồi đưa vào một hoặc nhiều công trình. Khi tạo lịch, có thể thêm hoạt động dùng riêng hoặc lưu luôn vào hạng mục. Giờ hiển thị theo từng thành viên. Khi chỉnh sửa đồng thời, bản lưu thành công cuối cùng được ưu tiên.
- Trong công trình, nghiệm thu từng mục hoặc đóng toàn bộ với lựa chọn đã làm, bỏ qua và chuyển sang lịch khác. Chọn người tham gia riêng nếu cần. Mở Hồ sơ nghiệm thu để thêm đánh giá hoặc xem Biên bản. Thành phố tự phát triển từ Nhật ký.
- Match và Bốc thăm chỉ hiển thị cho nhóm đã chọn. Phiếu Match của từng người không được gửi cho thành viên khác. Khi tạo công trình từ kết quả, cả dự án sẽ thấy lịch. Lượt bốc không lặp trong phiên và hết hạn sau 30 phút không hoạt động.
- Chủ thầu có thể phá dỡ vĩnh viễn dự án bằng cách giữ nút 3 giây. Dữ liệu cá nhân, Bằng khen và đồ đã mở khóa vẫn còn. Người cuối cùng không thể dùng thao tác Rời dự án để xóa nhầm.
- Ảnh thử nghiệm [desktop](docs/desktop.png), [điện thoại](docs/mobile.png), [tablet](docs/tablet.png) và [thành phố](docs/town.png).

## Bản thử trên máy

Cần Node.js 22.13+ và PostgreSQL 14+ trong PATH. Dùng macOS hoặc Linux, chạy từ thư mục dự án.

```sh
npm ci
npm run demo
```

Mở http://127.0.0.1:5173 trong hai tab rồi chọn Huy và Mây ở góc trên. Mỗi tab nhớ người dùng riêng. An là tài khoản thứ ba để thử link mời. Chọn tên dự án để tạo hoặc đổi dự án. Mở Kho bảo hộ để thay đồ và Hồ sơ để chọn thành phố.

Bản thử dùng PostgreSQL riêng tại .testdb qua Unix socket, dữ liệu mẫu, đăng nhập mô phỏng và Server-Sent Events. Chỉ sử dụng trên localhost với dữ liệu thử. Không chia sẻ máy chủ Vite qua mạng. Tắt Vite bằng Ctrl+C và dừng PostgreSQL thử nghiệm bằng `npm run db -- stop`. Bản thử không chuyển dữ liệu sang Supabase.

## Kết nối thật

Sau khi clone, sao chép `.env.example` thành `.env.development.local` cho `npm run dev` hoặc `.env.production.local` cho `npm run build`. Điền hai biến trong bản sao và giữ `.env.example` trống. Chỉ đưa URL và khóa publishable vào trình duyệt. Không dùng secret hay service_role. Dùng Node 22.13+ và chạy `npm run build` rồi `npm run preview` để xem bản build.

Dự án Supabase US West ở Oregon đã chạy các tệp 001, 002, 003 và 004 trong supabase/migrations. Khi tạo cơ sở dữ liệu trống, chạy các tệp đó theo thứ tự rồi chạy `supabase/account.sql` để bật chức năng xóa tài khoản. Khi cập nhật hàm trong môi trường thử nghiệm, có thể chạy riêng phần CREATE OR REPLACE tương ứng. Giữ ma và ma_rpc ngoài danh sách schema công khai. Trình duyệt gọi public.ghost với phiên đăng nhập, nhận tín hiệu thay đổi riêng từ public.ma_updates rồi đọc lại dữ liệu được phép. Mỗi lần tải lại đang đọc toàn bộ dự án đang mở, nên cần theo dõi băng thông khi Nhật ký và số phòng Match tăng.

### Google và Firebase

1. Chọn dự án Firebase gói Spark, sử dụng Firebase Hosting tĩnh với tên miền mặc định. Không liên kết thanh toán. Cấu hình hosting nằm trong firebase.json.
2. Theo [hướng dẫn Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google), tạo OAuth client Web trong Google Cloud. Dùng origin HTTPS của trang web. Thêm URL callback do Supabase cung cấp vào Authorized redirect URIs. Callback có dạng `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Nhập ID và secret vào mục Authentication → Providers → Google trên Supabase. Chỉ đặt secret trong dashboard. Đặt Site URL và Redirect URLs đúng tên miền Hosting. Nếu thử trên máy, cho phép origin và URL quay lại tương ứng với địa chỉ preview. Nếu Google OAuth ở chế độ thử, thêm tài khoản thử được phép.
4. Xác minh bằng `npm run check`. Build và dùng [Firebase CLI](https://firebase.google.com/docs/hosting/quickstart) đã đăng nhập để triển khai `npx firebase deploy --only hosting --project du-an-ma-29b49`. Chỉ xuất bản dist.
5. Thử hai tài khoản Google trên hai thiết bị. Kiểm tra đăng nhập qua link, thu hồi quyền, sửa mục, quay chung, chọn người tham gia, mất mạng và hai người xác nhận cùng lúc. Trên iPhone dùng Safari → Chia sẻ → Thêm vào Màn hình chính → Mở dưới dạng ứng dụng web. Kiểm tra lại đăng nhập từ biểu tượng. Ứng dụng cần mạng để ghi dữ liệu. Service worker chỉ giữ tài nguyên tĩnh.

Supabase Free có thể tạm dừng sau 7 ngày ít hoạt động. Giữ cả hai dịch vụ ở gói miễn phí. Tài khoản hạ tầng cần theo dõi hạn mức và khôi phục dự án nếu bị tạm dừng.

## Kiểm thử

- `npm run db && npm test` kiểm tra quyền, lời mời, tính trùng, múi giờ, khoảng cách và rời dự án.
- Khi bản thử đang chạy trên máy có Chrome, `node tests/browser.mjs`, `node tests/flows.mjs`, `node tests/ux.mjs` và `node --experimental-strip-types tests/visual.mjs` thao tác bằng các tài khoản mẫu. Chỉ chạy với dữ liệu mẫu. Các bài thử có thay đổi trạng thái của tài khoản thử và ghi ảnh vào thư mục tạm trên macOS.
- `npm run check` thử trạng thái Google, quyền khách và kết nối Realtime. Kiểm tra kênh không thay thế thử nghiệm đăng nhập bằng hai tài khoản.
- Ảnh giao diện thực tế trong docs được chụp từ Chrome theo kích thước mô phỏng.

## Tài nguyên

`npm run art` tạo lại cảnh pixel, bản đồ từ world-atlas (Natural Earth), icon và chỉ mục tọa độ từ city-timezones. Phông chữ cục bộ do Fontsource cung cấp. Biểu tượng giao diện dùng Lucide.

### Lịch và trang phục

- Trang chủ cho phép tạo lịch nhanh. Trong Công trình thi công, chọn Lịch tháng để xem lịch theo múi giờ cá nhân. Khi đổi lịch chung, kiểm tra giờ cũ và giờ mới trước khi dời các hoạt động.
- Trong Hồ sơ cá nhân, tìm tên thành phố kèm bang hoặc quốc gia. Chọn kết quả để cập nhật múi giờ. Nếu phải ghim gần đúng, hãy kiểm tra lại múi giờ. Có thể ẩn vị trí theo dự án.
- Thành phố dự án phản ánh Nhật ký chung. Thành phố cá nhân chỉ đếm các hoạt động bạn tham gia trên mọi dự án. Dữ liệu cá nhân dùng số đếm, không sao chép thông tin từ dự án khác.
- Kho bảo hộ có 12 lớp, màu cơ thể và 6 ô lưu bộ đồ. Bản nháp nằm trong phiên trình duyệt. Khi bấm Lưu trang phục, các thành viên sẽ thấy bộ đồ mới trong dự án đang mở.
- Bốc thăm hết hạn sau 30 phút không hoạt động. Kết quả gần đây lấy từ các phiên được cập nhật trong 7 ngày qua. Lưu trữ phiên chỉ ẩn phiên đó cho người thao tác.
