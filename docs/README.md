# Quỷ Xá · Biệt thự đen

Ghi danh, mở lá thư, thoát khỏi căn phòng và lên chuyến xe số 07. Gõ cửa biệt thự đen để vào Quỷ Xá và gặp những người chơi khác trong sảnh.

![Đại sảnh biệt thự Quỷ Xá](sanh-quy-xa.jpg)

[Trang phục toàn thân](trang-phuc.jpg) · [Các nhân vật trong biệt thự](nhan-vat.jpg) · [Người mặc vest](nguoi-mac-vest.jpg) · [Huyết Môn](huyet-mon.jpg)

Ở đoạn mở đầu có bảy hành khách sống sót, gồm bốn nam và ba nữ. Người chơi nhìn qua mắt một hành khách nam, sáu người còn lại xuất hiện trên xe và trong biệt thự. Thiếu niên mở cửa và bốn người bên chậu lửa là những người đã ở trong nhà. Lời cảnh báo bên lửa và dòng chữ trên cửa giới thiệu chuyện sắp xảy ra. Đại sảnh là nơi tập trung trước khi vào thử thách.

Trong sảnh, tự đi lên tầng ba hoặc chọn **Đi tới Huyết Môn**. Nếu muốn nghe lời dặn trước khi đi, nhấn **R** ở tầng một. Đọc chữ trên cửa rồi nhấn **E** để mở. Tự đi trong hành lang đèn đỏ hoặc nhấn **E** để được dẫn bước. Nhấn **R** để ở lại Quỷ Xá khi cửa sau lưng còn mở.

## Huyết Môn I · Khu biệt thự không người

![Bước qua Huyết Môn](loi-vao.jpg)

Ở sân, đi dọc hồ cá tới người đội mũ hoa đỏ. Nghe lời dặn trước khi nhận việc chăm bà trong năm ngày. Hãy nhớ chỗ công tắc đèn và để ý âm thanh qua khe cửa. Bấm **R** khi cần chỉ đường. Nhìn gần một vật chứng có biểu tượng **F** để xoay nó bằng chuột, phím mũi tên hoặc cảm ứng. Bấm **F** hoặc **E** để đặt xuống.

**C** để cúi hoặc đứng lên. Nhìn về cửa hay giường gần mình. **E** chọn thao tác đầu, **Q** chọn thao tác bên cạnh. Khi cúi, thao tác nhìn qua khe cửa hoặc chui xuống gầm giường sẽ được ưu tiên. Bạn vẫn có thể xoay đầu khi nằm hay nấp. Trên điện thoại, vuốt để nhìn và chạm vào tên thao tác. Thử lắng nghe xem tiếng bước chân có khớp với bóng trên sàn không.

[Nhìn qua khe cửa](khe-cua.jpg) · [Nấp dưới gầm giường](gam-giuong.jpg)

Bấm **J** để đọc sổ tay. Hãy để ý tiếng chuông, giọng người bên kia cửa và những gì xảy ra sau khi lên xe. Manh mối nhận ra người sống có thể thay đổi giữa các lượt. Sổ lưu riêng bốn kết thúc đã mở. [Cách mở từng kết và luật chơi theo ngày](huyet-mon-01-phan-nhanh.md).

Phần này chơi đơn. Trò chơi lưu những bước đã hoàn thành theo tên trên máy. Nếu bạn rời giữa lượt, lần sau qua cửa sẽ tiếp tục từ một bước an toàn. Khi bị giết, bạn mất toàn bộ tiến độ của lượt đó và tỉnh dậy ở sân vào ngày đầu. Nhân vật vẫn nhớ giây phút bị bắt. Nếu bị bắt trong căn hộ mở đầu, bạn tỉnh lại trên sofa. Tên và cài đặt được giữ nguyên.

[Ảnh sân trước](san-biet-thu.jpg) · [Phòng khách](phong-khach.jpg) · [Hành lang](hanh-lang.jpg) · [Phòng bà](phong-ba.jpg) · [Từ cửa sổ thư phòng](song-cua.jpg) · [Nhật ký](nhat-ky.jpg) · [Huyết ngọc](huyet-ngoc.jpg) · [Cảnh bị bắt và trùng sinh, có tiếng Việt](trung-sinh.mp4)

Xem [thiết kế nhịp chơi và sơ đồ phân nhánh](huyet-mon-01-nhip-choi.md) để theo dõi cách dựng từ Huyết Môn đến bốn kết. [Kịch bản 23 cảnh](huyet-mon-01.md), [đối chiếu chương truyện](huyet-mon-01-nghien-cuu.md) và [ghi chú dựng màn](huyet-mon-01-dung-man.md) có thêm các ý tưởng mở rộng.

[Đặc tả dựng gameplay cho vòng tiếp theo](huyet-mon-01-thiet-ke-gameplay.md) có hai tuyến điều tra, hai cách cứu Ấu Bình, lựa chọn chuẩn bị đường thoát và tiêu chí thử từng cảnh.

Xem [hệ thống và cách thêm map](system.md) để tìm mã nguồn của từng cảnh, quy tắc đồng bộ với Go và kết quả kiểm tra tải.

## Chạy trên máy phát triển

Dùng Node.js 22.12 trở lên và Go 1.23 trở lên. Chạy từ thư mục gốc.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Mở địa chỉ Vite in ra, mặc định là [localhost:5173](http://localhost:5173). Vite khởi động Go tại cổng 8080 và chuyển tiếp `/ws`, `/healthz` và `/api/stats`. Đặt `QX_HOST=127.0.0.1` để chỉ mở Vite trên máy hiện tại. Có thể chạy riêng bằng `dev:fe` và `dev:be`.

Lần đầu ghi danh sẽ bắt đầu phần truyện. Trình duyệt lưu tên và cài đặt trên máy. Mỗi lần chọn **Bắt đầu**, bạn tỉnh dậy trong căn hộ và phải tới cửa biệt thự để vào sảnh.

| Thao tác | Máy tính | Màn hình cảm ứng |
|---|---|---|
| Di chuyển | WASD, giữ Shift để chạy | Cần bên trái |
| Nhìn quanh | Chuột hoặc phím mũi tên | Vuốt màn hình |
| Tương tác hoặc đi theo chỉ dẫn | E hoặc nút hành động | Chạm nút hành động |
| Nghe lời dặn trong sảnh | R | Nghe lời dặn |
| Định hướng trong Huyết Môn | R | Định hướng |
| Đổi mục tiêu đang ở gần | T | Đổi mục tiêu |
| Mở và đóng sổ tay, lật trang | J, A/D, ↑/↓ để cuộn | Biểu tượng quyển sách, chạm để lật, vuốt để cuộn |
| Gõ tín hiệu khi được nhắc | 1 ngắn, 2 dài | Ngắn, Dài |
| Xoay vật chứng | F rồi di chuột hoặc dùng phím mũi tên | Xem gần rồi vuốt |
| Chạy trong Huyết Môn | Giữ Shift | Chạy, tự chạy khi bị truy đuổi |
| Tạm dừng ở đại sảnh hoặc Huyết Môn | Esc hoặc P | Nút tạm dừng |

Trong **Cài đặt**, kéo **Độ nét 3D** từ 60% đến 150%. Mốc 100% ưu tiên độ phân giải màn hình. Tăng lên 125% hoặc 150% để làm mịn các cạnh khi máy còn dư hiệu năng. Nếu chuyển động bị giật, bật **Tự giảm độ nét khi giật** hoặc kéo thanh xuống. Cả hai thiết lập được lưu trên trình duyệt.

## Đóng gói

```sh
npm --prefix frontend run build
npm --prefix frontend run preview
```

Go phục vụ bản web tại [localhost:8080](http://localhost:8080). Dừng phiên `dev` trước khi dùng `preview` nếu hai lệnh dùng cùng cổng. Khi triển khai, dùng `npm --prefix frontend run build:web` để tạo riêng bản web. Go đọc nội dung từ `frontend/dist`. Nếu đổi thư mục đầu ra bằng `QX_OUT_DIR`, hãy truyền đường dẫn tương ứng cho cờ `-static` của Go.

Bản ngoại tuyến nằm ở `frontend/dist/Quy-Xa.html`. Có thể tạo riêng bằng `npm --prefix frontend run build:offline`. Mở tệp trực tiếp trong trình duyệt hỗ trợ WebGL 2 để chơi một mình. Tệp đã nhúng hình ảnh, phông chữ và âm thanh. Khi mở qua HTTP, ứng dụng kết nối sảnh trực tuyến.

Chrome chọn GPU mà trình duyệt và hệ điều hành cấp cho WebGL 2. Khi WebGL 2 không khả dụng, game dựng cảnh 3D bằng bộ dựng CPU WebAssembly và đưa ảnh lên canvas. Chế độ CPU dùng lại bản đồ, camera, nhân vật và điều khiển, với ánh sáng và vật liệu được giản lược. Khi cả hai cách khởi tạo thất bại, game hiện hướng dẫn bật tăng tốc đồ họa và cho phép quay về menu.

## Kiểm tra

| Lệnh | Phạm vi |
|---|---|
| `npm --prefix frontend run typecheck` | Kiểm tra kiểu TypeScript trong `src` |
| `npm --prefix frontend test` | Kiểm tra kiểu, va chạm, năm ngày, bốn kết thúc, trùng sinh, các mốc thoại và kiểm thử Go với bộ phát hiện race |
| `npm --prefix frontend run test:load -- -clients 128 -duration 10s` | Đo độ trễ xác nhận lệnh qua WebSocket trên máy cục bộ |

Kiểm thử trình duyệt chạy tạm bên ngoài dự án. Khi sửa luồng chơi, kiểm tra ghi danh, chạy thoát và trùng sinh trên sofa, lên xe, cúi tránh, gõ cửa, vào sảnh, nghe lời thoại, di chuyển trên cầu thang, qua cửa, bị bắt khi bật đèn trong gió và trở lại sân ngày một. Chơi tới xe và kiểm tra lần về sảnh. Dùng hai cửa sổ trình duyệt để kiểm tra chuyển động của người khác. Mở bản HTML qua `file:` để thử chế độ ngoại tuyến.

Chạy Chrome với `--disable-webgl` để kiểm thử đường WebAssembly khi WebGL bị từ chối. Bản CPU có `data-renderer="cpu"` trên canvas `#world`. Có thể kiểm thử riêng WebGL bằng SwiftShader trong một phiên Chrome cô lập với `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader` và bản game tin cậy. [Tài liệu Chromium](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)

Sau khi sửa nhân raster, chạy `bash frontend/scripts/build-cpu-raster.sh` với Clang và linker WebAssembly, rồi chạy `npm --prefix frontend run test:render`. Các bản build web và ngoại tuyến dùng tệp WASM đã biên dịch trong repo.

Xem số đo Full HD và tiêu chí so sánh WebGL 2, WebGPU và upscale trong [nghiên cứu đồ họa web](nghien-cuu-do-hoa-web.md).

Xem [nguồn hình ảnh](ART.md). Bối cảnh lấy cảm hứng từ truyện *Quỷ Xá* của Dạ Lai Phong Vũ Thanh. Three.js dùng giấy phép MIT. Be Vietnam Pro và Barlow Condensed dùng SIL Open Font License. Bản HTML ngoại tuyến có kèm thông tin giấy phép.
