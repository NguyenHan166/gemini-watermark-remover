# Triển khai HanSYS lên Cloudflare Pages

HanSYS là website tĩnh: ảnh và video được xử lý trên thiết bị của người dùng. Cloudflare Pages phục vụ giao diện, mã JavaScript, model và WASM; không cần backend hoặc R2 cho chức năng hiện tại. Video cần trình duyệt hỗ trợ WebCodecs và hiệu năng phụ thuộc thiết bị.

## 1. Kiểm tra trên máy

Yêu cầu: Git, Node.js **24.17.0** (được ghim trong `.node-version`) và pnpm **10.11.0** (khai báo trong `package.json`). Trong thư mục repo, chạy:

```powershell
pnpm install --frozen-lockfile
pnpm run build:pages
node --test tests/project/cloudflarePagesBuild.test.js tests/project/videoWebgpuRuntimeAssets.test.js
git status --short
```

`build:pages` tạo bản production trong `dist/` và kiểm tra tệp ảnh/video, model, WASM, giấy phép và giới hạn 25 MiB mỗi file của Pages. Bản production không chứa `ort-wasm-simd-threaded.jsep.wasm`; bản gốc vẫn ở `public/`. Nếu lệnh báo lỗi, đọc tên file trong thông báo và sửa lỗi trước khi triển khai. `dist/` là đầu ra tạo tự động và đã được Git bỏ qua.

## 2. Đưa thay đổi lên GitHub

Xem `git status` và `git diff` để rà soát thay đổi của bạn. Commit các thay đổi muốn triển khai rồi push nhánh dự kiến dùng làm production. Ví dụ nếu đang ở nhánh `main`:

```powershell
git status
git diff
git add .node-version build.js package.json scripts/check-cloudflare-pages.js tests/project/cloudflarePagesBuild.test.js docs/DEPLOY_CLOUDFLARE_PAGES_VI.md
git commit -m "Prepare Cloudflare Pages build"
git push origin main
```

Lệnh trên chỉ stage các tệp chuẩn bị deploy; nếu bạn còn thay đổi khác muốn công bố, hãy tự rà soát và stage chúng. Không push nếu bạn chưa muốn đưa chúng lên GitHub. Bạn có thể dùng GitHub Desktop thay các lệnh Git.

## 3. Tạo dự án Pages trong Dashboard

1. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → tạo ứng dụng/dự án **Pages** bằng **Connect to Git**. Giao diện Dashboard có thể thay đổi theo thời gian.
2. Kết nối GitHub và cấp quyền đọc repository `NguyenHan166/gemini-watermark-remover`.
3. Chọn repository và nhánh production bạn đã push, ví dụ `main`. Đặt tên dự án theo ý bạn.
4. Cấu hình build:

   | Mục | Giá trị |
   | --- | --- |
   | Framework preset | None / không chọn framework |
   | Root directory | Thư mục gốc repository (để trống nếu mặc định là root) |
   | Build command | `pnpm run build:pages` |
   | Build output directory | `dist` |
   | Build system | Version 3 |
   | Environment variable `PNPM_VERSION` | `10.11.0` |
   | Node.js | `.node-version` trong repo chỉ định `24.17.0` |

   Nếu Dashboard yêu cầu cấu hình Node bằng biến môi trường, đặt `NODE_VERSION` thành `24.17.0`. Không đặt `NODE_ENV=production` cho bước cài dependency: esbuild và các gói build nằm trong `devDependencies`.
5. Bắt đầu build/deploy. Một deployment production thành công sẽ có thể truy cập công khai qua địa chỉ `pages.dev`; kiểm tra trước khi chia sẻ rộng rãi. Mỗi lần push lên nhánh production có thể kích hoạt deployment mới.

Nếu Cloudflare không tải đúng pnpm hoặc không tìm thấy esbuild, kiểm tra `PNPM_VERSION`, phiên bản Node, nhánh GitHub và log cài dependency. Nếu kiểm tra tệp thất bại, xem phần cuối build log để biết tệp nào bị thiếu hoặc quá lớn.

## 4. Kiểm tra sau triển khai

- Mở trang gốc và `/video-preview.html`; logo, CSS và liên kết Ảnh/Video phải hiển thị.
- Dùng ảnh Gemini mẫu để xử lý và tải PNG; so sánh vùng watermark.
- Dùng video Gemini/Veo ngắn có âm thanh để xuất MP4, tải xuống, kiểm tra hình và âm thanh. Đọc cảnh báo độ tin cậy/âm thanh nếu có.
- Kiểm tra trong Chrome hoặc Edge, sau đó thử thiết bị/trình duyệt mục tiêu. Nếu video chạy chậm hoặc không tương thích, kiểm tra hỗ trợ WebCodecs và tài nguyên thiết bị.
- Trong Network/Console, kiểm tra JavaScript, worker, model và WASM không lỗi 404; kiểm tra kết quả thực tế của cả WebGPU và WASM dự phòng trên các thiết bị hỗ trợ trước khi công bố rộng rãi.
- Kiểm tra `https://<ten-du-an>.pages.dev/LICENSE` và `onnxruntime/ThirdPartyNotices.txt` có thể truy cập.

Sau khi kiểm tra, bạn có thể thêm tên miền trong **Custom domains** của dự án Pages và làm theo hướng dẫn DNS trên Dashboard. Nếu thay tên miền, kiểm tra lại HTTPS, tải model và video trên tên miền đó.

## Tài liệu chính thức

- [Git integration cho Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Build image và ghim phiên bản](https://developers.cloudflare.com/pages/configuration/build-image/)
- [Giới hạn Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)
