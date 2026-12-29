# Quỷ Xá · Biệt thự đen

Ghi danh, mở lá thư, thoát khỏi căn phòng và lên chuyến xe số 07. Gõ cửa biệt thự đen để vào Quỷ Xá, gặp những người chơi khác trong sảnh và nghe lời cảnh báo về Huyết Môn trên tầng ba.

![Đại sảnh biệt thự Quỷ Xá](sanh-quy-xa.jpg)

[Trang phục toàn thân](trang-phuc.jpg) · [Các nhân vật trong biệt thự](nhan-vat.jpg) · [Người mặc vest](nguoi-mac-vest.jpg) · [Huyết Môn](huyet-mon.jpg)

Ở đoạn mở đầu có bảy hành khách sống sót, gồm bốn nam và ba nữ. Người chơi nhìn qua mắt một hành khách nam, sáu người còn lại xuất hiện trên xe và trong biệt thự. Thiếu niên mở cửa và bốn người bên chậu lửa là những người đã ở trong nhà. Lời cảnh báo bên lửa và dòng chữ trên cửa giới thiệu chuyện sắp xảy ra. Biệt thự không có thử thách sinh tồn.

Sau cuộc trò chuyện, nhân vật tự đi lên cầu thang. Nhấn **E** để dừng hoặc đi tiếp. Khi Huyết Môn mở, chọn **Ở lại Quỷ Xá** để tự do khám phá biệt thự. Đây là điểm cuối của phần chơi hiện tại.

Xem [hệ thống và cách thêm map](system.md) để tìm mã nguồn của từng cảnh, quy tắc đồng bộ với Go và kết quả kiểm tra tải.

## Chạy trên máy phát triển

Dùng Node.js 22.12 trở lên và Go 1.23 trở lên. Chạy từ thư mục gốc.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Mở địa chỉ Vite in ra, mặc định là [localhost:5173](http://localhost:5173). Vite khởi động Go tại cổng 8080 và chuyển tiếp `/ws`, `/healthz` và `/api/stats`. Đặt `QX_HOST=127.0.0.1` để chỉ mở Vite trên máy hiện tại. Có thể chạy riêng bằng `dev:fe` và `dev:be`.

Lần đầu ghi danh sẽ bắt đầu phần truyện. Trình duyệt lưu tên và cài đặt trên máy. Lần sau chọn **Vào Quỷ Xá** để vào sảnh ngay hoặc **Mở đầu** để chơi lại.

| Thao tác | Máy tính | Màn hình cảm ứng |
|---|---|---|
| Di chuyển | WASD, giữ Shift để chạy | Cần bên trái |
| Nhìn quanh | Chuột hoặc phím mũi tên | Vuốt màn hình |
| Tương tác hoặc đi theo chỉ dẫn | E hoặc nút hành động | Chạm nút hành động |
| Bỏ qua mở đầu | Q | Bỏ qua |
| Xem lại cuộc trò chuyện khi có lời nhắc | R | Nghe lại |
| Menu đại sảnh | Esc hoặc P | Nút tạm dừng |

Trong **Cài đặt**, kéo **Độ nét 3D** từ 60% đến 150%. Mốc 100% ưu tiên độ phân giải màn hình. Tăng lên 125% hoặc 150% để làm mịn các cạnh khi máy còn dư hiệu năng. Nếu chuyển động bị giật, bật **Tự giảm độ nét khi giật** hoặc kéo thanh xuống. Cả hai thiết lập được lưu trên trình duyệt.

## Đóng gói

```sh
npm --prefix frontend run build
npm --prefix frontend run preview
```

Go phục vụ bản web tại [localhost:8080](http://localhost:8080). Dừng phiên `dev` trước khi dùng `preview` nếu hai lệnh dùng cùng cổng. Khi triển khai, dùng `npm --prefix frontend run build:web` để tạo riêng bản web. Go đọc nội dung từ `frontend/dist`. Nếu đổi thư mục đầu ra bằng `QX_OUT_DIR`, hãy truyền đường dẫn tương ứng cho cờ `-static` của Go.

Bản ngoại tuyến nằm ở `frontend/dist/Quy-Xa.html`. Có thể tạo riêng bằng `npm --prefix frontend run build:offline`. Mở tệp trực tiếp trong trình duyệt hỗ trợ WebGL 2 để chơi một mình. Tệp đã nhúng hình ảnh, phông chữ và âm thanh. Khi mở qua HTTP, ứng dụng kết nối sảnh trực tuyến.

## Kiểm tra

| Lệnh | Phạm vi |
|---|---|
| `npm --prefix frontend run typecheck` | Kiểm tra kiểu TypeScript trong `src` |
| `npm --prefix frontend test` | Kiểm tra kiểu và chạy kiểm thử Go với bộ phát hiện race |
| `npm --prefix frontend run test:load -- -clients 128 -duration 10s` | Đo độ trễ xác nhận lệnh qua WebSocket trên máy cục bộ |

Kiểm thử trình duyệt chạy tạm bên ngoài dự án. Khi sửa luồng chơi, kiểm tra ghi danh, chạy thoát và thử lại, lên xe, cúi tránh, gõ cửa, vào sảnh, nghe lời thoại, di chuyển trên cầu thang, về menu và vào lại. Dùng hai cửa sổ trình duyệt để kiểm tra chuyển động của người khác. Mở bản HTML qua `file:` để thử chế độ ngoại tuyến.

Xem [nguồn hình ảnh](ART.md). Bối cảnh lấy cảm hứng từ truyện *Quỷ Xá* của Dạ Lai Phong Vũ Thanh. Three.js dùng giấy phép MIT. Be Vietnam Pro và Barlow Condensed dùng SIL Open Font License. Bản HTML ngoại tuyến có kèm thông tin giấy phép.
