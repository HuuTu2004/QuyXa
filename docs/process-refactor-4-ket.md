# Process refactor 4 kết · Huyết Môn I

[Luật của bản đang chơi](huyet-mon-01-phan-nhanh.md) · [Kịch bản 23 cảnh](huyet-mon-01.md) · [Dựng màn](huyet-mon-01-dung-man.md) · [Kiến trúc game](system.md)

**Bản triển khai 30/12/2026.** Cửa xe đầu khóa ở giây 10. Nếu còn trên xe, cảnh kết giả chạy đến giây 28 rồi tự đưa người chơi về sân ngày 1. Cả bốn kết đã dùng các cảnh riêng và có lời thoại tiếng Việt. Bàn tay giữ huyết ngọc khi chạy và trong khoang xe dùng chung một mẫu 3D. Tài liệu có tiết lộ cả bốn kết.

## 1. Hướng đã chốt

Giữ bốn kết và những lựa chọn tích lũy trong năm ngày. Thay đổi lớn nhất nằm ở **Ghế số bảy**. Ngoài cổng chỉ có một chiếc xe đang chờ. Người chơi lên xe trong tâm thế vừa thoát chết. Quyết định quan trọng xảy ra **bên trong khoang xe, trước khi bánh xe lăn**.

- Cửa đóng, mưa nhỏ dần. Thừa Phong thở phào. Cho người chơi vài giây tin rằng mình đã sống sót.
- Khi xe vẫn đứng yên, **tiếng động cơ xe buýt và tiếng còi từ xa tiến lại gần**. **Huyết ngọc trong tay phát sáng đỏ**. Người chơi phải tự nhận ra và xuống ngay.
- Nếu còn trên xe lúc khởi hành, người chơi sẽ chết. Dành **20–30 giây tính từ lúc lên xe** để đi hết cảnh giả. Giữ quyền tự quay đầu tìm người vừa gọi, khoảnh khắc sáu hành khách cùng nhìn thẳng vào mình và cảnh biệt thự trở lại ngoài cửa kính.
- Tài xế nói đúng câu **“Đến nơi rồi. Mời bảy vị xuống xe.”** Sau đó người chơi tự tỉnh lại ở sân ngày đầu, mang theo ký ức và kết đã mở.

**Phương án để chơi thử lần đầu** dùng chiếc xe đầu tiên làm bẫy trong mọi lượt. Xuống kịp thì thấy xe ấy khuất trong mưa, sau đó chiếc xe phát ra tiếng còi mới tiến đến. Cách này cho phép người chơi kiểm chứng điều mình vừa suy luận. Quy luật xuất hiện xe, phím bấm, câu thoại phụ và các mốc giây dưới đây đều có thể chỉnh sau khi chơi thử.

## 2. Bốn kết và cái giá của từng lựa chọn

| Kết | Điều kiện trong bản đề xuất | Khoảnh khắc cần nhớ | Sau cảnh cuối |
|---|---|---|---|
| **Thường · Hai người trở về** (`normal`) | Xuống kịp, lên xe thật cùng Thừa Phong. Không cứu được Ấu Bình. | Nửa vé trên ghế trống | Về sảnh cùng Thừa Phong |
| **Ẩn · Sợi chỉ thứ ba** (`hidden`) | Cứu Ấu Bình, xuống kịp và lên xe thật cùng cô | Ba cổ tay buộc chung một sợi chỉ, tiếng gõ dưới ghế | Cả ba về sảnh |
| **Xấu · Chiếc chuông câm** (`bad`) | Bỏ lỡ một lần chăm bà vào ngày 1, 2 hoặc 4 | Hai tiếng chuông ngắn rồi im bặt | Trùng sinh ngày 1 |
| **Giả · Ghế số bảy** (`false`) | Vẫn ở trong xe mồi khi xe lăn bánh, kể cả khi đã cứu Ấu Bình | Vũ Ngưng ngồi sau lưng, cả sáu người quay lại | Chết trên xe, tự trùng sinh ngày 1 |

Các lần chết do tháo ngọc sớm, bị quỷ bắt hoặc hết giờ chạy vẫn là thất bại giữa lượt. Sổ giữ đúng bốn ô.

### Kết thường · Sống sót nhưng day dứt

**Đề xuất 12–15 giây trên xe thật.** Dành nhịp đầu cho tiếng thở và năm chỗ trống. Thừa Phong nhìn qua từng hàng ghế rồi nói câu đang có, *“Bảy người tới. Chỉ hai người lên xe.”* Anh xé vé làm đôi, đặt một nửa lên ghế cạnh cửa.

Qua cửa kính, nữ quỷ đứng yên dưới mưa trong khi chiếc xe đi xa dần. Người chơi mở tay, miếng ngọc còn ấm và đập nhẹ một nhịp. Ngón tay siết nhẹ, ánh đỏ báo nguy dành riêng cho xe mồi. Khi về sảnh, bên chậu lửa chỉ có Thừa Phong đi cùng.

### Kết ẩn · Đã cứu được cô ấy, còn ai theo về?

Giữ nguyên chuỗi ngày 1–3. Học nhịp chuông của bà, lấy khuyên tai và chỉ đỏ ở phòng G, nhận đúng Ấu Bình qua gương, bện dây rèm và gõ **ngắn – ngắn – dài**. Sai lần đầu còn được sửa. Sai lần hai làm đứt dây, vẫn còn đường về theo kết thường.

**Đề xuất 15–18 giây trên xe thật.** Cho thấy cả ba người cùng kéo căng sợi chỉ trên cổ tay. Ấu Bình chạm vào chiếc khuyên tai rồi nhìn xuống khoảng tối dưới ghế.

> **Ấu Bình** — Thu Thủy… lúc cậu kéo dây lên, cậu có thấy ai đứng sau tôi không?

Hai tiếng gõ ngắn. Một tiếng dài. Lần này tiếng gõ **từ gầm ghế**. Để một khoảng lặng trước khi chuyển cảnh. Giữ chi tiết chỉ đỏ khi cả ba trở về sảnh. Nếu chọn cách dựng này, sửa lời kết trong sổ cho khớp với nguồn tiếng gõ mới.

### Kết xấu · Mình đã nghe bà gọi

Giữ thời hạn chăm bà hiện có, lần lượt **150, 180 và 120 giây**. Ngày 4 vẫn có cơ hội cứu bà bằng ngụm cuối nếu đã đưa nước qua khe cửa. Đồng hồ còn tối đa 18 giây sau sai lầm đó.

**Đề xuất 10–12 giây.** Chuông yếu dần. Bà gõ được hai tiếng ngắn. Giữ im lặng đúng chỗ người chơi đã quen chờ tiếng dài. Chuông tuột tay, rơi và lăn nghiêng. Giữ cảnh rơi đang có ở cả phòng bà và thư phòng.

Ánh đèn tắt dần theo từng vị trí đồng đội. Trên Huyết Môn, từng tên bị gạch đi, tên người chơi sau cùng. Đợi tới lúc đó mới hiện lời phán của lá thư. Nếu người chơi đang dưới bếp lúc hết giờ, vẫn cắt về đúng chỗ bà nằm trước khi hiện cánh cửa.

## 3. Ghế số bảy · Dựng thử trong 28 giây

**Điểm gieo manh mối.** Đầu game cho người chơi nghe rõ tiếng còi 07 trên đường đến Quỷ Xá. Ngày 1 giữ lời Vũ Ngưng ngại đi một mình về phòng G khi tắt đèn. Ngày 2 người chơi đã nhận diện cô qua chiếc khuyên tai. Đến ngày 5, một câu nhắc chuyện để đèn có thể khiến người chơi nhận ra giọng cô trước khi thấy mặt.

### Từ thư phòng ra cổng

Giữ khoảnh khắc bà Vương tự nguyện hy sinh, khoảng chờ **6,7 giây** đến khi dao nĩa hạ xuống và cuộc chạy **34 giây** sau khi gỡ ngọc. Tăng dần tiếng chân, hơi thở, tiếng móng tay quệt tường theo khoảng cách thật của nữ quỷ. Tiếng còi ngoài sân là điểm để tìm đường.

Từ cửa sổ tới cổng chỉ thấy **một xe 07**. Thừa Phong và Ấu Bình nếu còn sống đều chạy về cùng một điểm. Nút tương tác chỉ ghi **Lên xe**. Bỏ xe 70, đèn xanh, lời thoại “Có hai xe”, hướng dẫn nhớ màu đèn và đáp án trong sổ. Mảnh vé tìm được khi vượt hành lang lặp có thể gợi nhớ tiếng còi lúc đến.

### Từ khi đặt chân lên xe

| Thời gian đề xuất | Khung hình và âm thanh | Người chơi có thể làm gì |
|---|---|---|
| 0–1,5 giây | Cửa xếp khép lại. Tiếng mưa lùi sau kính. Động cơ trong xe chạy không tải, cảnh ngoài kính đứng yên. | Nhìn quanh. Nhả phím đã dùng để lên xe. |
| 1,5–3 giây | Thừa Phong tựa lưng, thở ra. *“Thoát rồi… Tôi cứ tưởng mình chết trong đó.”* Chỉ thấy những đồng đội thực sự còn sống. | Tay mở cửa vẫn ở cạnh ghế. Có thể **Xuống xe**. |
| 3–6 giây | Một động cơ khác vọng tới từ xa. Tiếng còi đầu tiên còn đục. Ngọc trong tay bắt đầu đỏ lên, hắt sáng lên các ngón tay. | Tự đối chiếu tiếng xe ngoài đường với khoang xe đứng yên. |
| 6–8 giây | Tiếng còi thứ hai gần và rõ hơn. Ánh đỏ lan tới cổ tay, phản lên kính. Thừa Phong ngừng cười. | Vẫn xuống được. Giữ nút ở vị trí cũ. |
| 8–10 giây | Từ ghế sau, một giọng quen thuộc gọi *“Thu Thủy… cậu để đèn cho tôi với.”* Phụ đề chỉ ghi *Giọng phía sau*. | Tự quay đầu bằng chuột, phím mũi tên hoặc vuốt. Vẫn có thể xuống ngay cả khi đang nhìn ra sau. |
| **10 giây** | Chốt cửa bật xuống. Bánh xe lăn, tiếng xe thật lùi xa. | **Hết cơ hội xuống.** Ghi nhận kết giả một lần. |
| 10–14 giây | Người ngồi phía sau nghiêng đầu. Ánh đèn lướt qua chiếc khuyên tai. Đó là Vũ Ngưng, người đã chết ở phòng G. | Tiếp tục tự nhìn. Tiếng ghế và bóng trong gương hậu gợi người chơi quay đầu. |
| 14–19 giây | Đèn trần chớp một lần. Trở về góc nhìn dọc lối đi. Từng người bắt đầu xoay đầu, lệch nhau một nhịp nhỏ. **Cả sáu cùng dừng lại, nhìn thẳng vào người chơi.** | Để khung hình đứng yên đủ lâu cho người chơi đếm ra sáu gương mặt. |
| 19–22 giây | Xe giảm tốc. Qua kính chắn gió, cổng và mặt tiền biệt thự vừa chạy thoát hiện trở lại trong mưa. | Khoảng lặng trước lời tài xế. |
| 22–25 giây | Từ phía vô lăng, tài xế nói **“Đến nơi rồi. Mời bảy vị xuống xe.”** | Giữ trọn câu thoại và phụ đề. |
| 25–28 giây | Một tiếng phanh. Góc nhìn đổ xuống, mạch tắt, ngọc tối hẳn. Hiện ngắn tên kết **Ghế số bảy** trên nền đen. | Tự tỉnh ở sân ngày 1. Không cần bấm xác nhận. |

**Nếu xuống kịp.** Nhấn **E** hoặc chạm **Xuống xe** để kéo tay mở cửa khi xe còn đứng yên. Cửa bật ra, tiếng mưa trở lại. Cả nhóm còn sống xuống cùng người chơi. Xe mồi đi khuất. Tiếng còi vừa nghe nối liền với chiếc xe thật đang tiến vào cổng. Ánh đỏ tắt. Khi xe dừng, người chơi chủ động lên lần nữa. Giữ kết quả cứu Ấu Bình, dừng cuộc truy đuổi cũ và tránh để một lần nhấn kích hoạt cả hai lượt lên xuống.

**Để người chơi tự hiểu.** Ẩn tên Vũ Ngưng cho tới lúc nhận diện. Không hiện cảnh báo “xe giả”, đếm ngược hoặc tên kết trong lúc còn lựa chọn. Khi tắt âm, dùng phụ đề *“Tiếng còi ngoài đường đang gần dần…”*, ánh ngọc và cảnh vật đứng yên. Chế độ giảm chuyển động giữ đủ dấu hiệu bằng thay đổi ánh sáng từ từ, hạn chế rung và xoay máy tự động.

## 4. Kiến trúc triển khai đề xuất

Bản trước refactor ghi kết ngay khi chọn một trong hai xe. Bản hiện tại có một xe ở cổng và cho phép điều khiển góc nhìn trong khoang. Mốc khởi hành chốt kết giả, còn quyết định xuống kịp mở đường tới xe thật. [Trạng thái truyện](../frontend/src/estate/story.ts) · [Điều khiển cảnh](../frontend/src/estate/scene.ts) · [Khoang xe](../frontend/src/estate/ride.ts)

```text
Chăm bà quá hạn ───────────────────────────────────────────► bad
Ngày 5 · gỡ ngọc đúng lúc
  └─ escape · chạy ra một xe duy nhất
       └─ onboard · đang đỗ, chưa ghi kết
            ├─ Xuống xe trước lúc khởi hành
            │    └─ transfer · xe mồi rời đi, xe thật tới
            │         └─ Lên xe thật
            │              ├─ đã cứu Ấu Bình ─────────────► hidden
            │              └─ còn hai người ──────────────► normal
            └─ Xe lăn bánh khi người chơi còn trên xe ────► false
                 └─ quay đầu, trở lại biệt thự, chết, ngày 1
```

Hai trạng thái `onboard` và `transfer` có mốc lưu riêng. `aboard` chiếu cảnh sau khi đã chốt kết. Thứ tự các trạng thái sau `escape` cho phép giữ ngày 5 và kết quả cứu Ấu Bình xuyên suốt cả hai lượt lên xe.

| Nơi sửa | Trách nhiệm |
|---|---|
| [story.ts](../frontend/src/estate/story.ts) · [branches.ts](../frontend/src/estate/branches.ts) | Quản lý thời gian, quyền xuống, kết quả cứu người và thời điểm ghi kết. Bỏ mục tiêu `decoy` và cách chọn bên xe bằng `busSide`. |
| [garden.ts](../frontend/src/estate/garden.ts) · [world.ts](../frontend/src/estate/world.ts) · [crew.ts](../frontend/src/estate/crew.ts) | Dùng một điểm đỗ, một xe trong tầm nhìn. Đồng bộ người sống, đèn, vị trí đồng đội và lối vào. |
| [scene.ts](../frontend/src/estate/scene.ts) · [estate.css](../frontend/src/estate/estate.css) | Vẽ khoang từ lúc lên xe. Khóa di chuyển chân nhưng vẫn nhận góc nhìn và nút xuống. Loại tương tác còn sót từ vật chứng, cửa phòng, cúi và đổi mục tiêu. |
| [ride.ts](../frontend/src/estate/ride.ts) · [cabin.ts](../frontend/src/intro/bus/cabin.ts) · [road.ts](../frontend/src/intro/bus/road.ts) | Dùng lại nhân vật và khoang mở đầu. Tách chuyển động đường khỏi rung khi máy nổ. Dựng góc nhìn sau lưng, sáu ánh mắt, biệt thự ngoài kính, vé và chỉ đỏ. Giữ nguyên cảnh mở đầu khi dùng chung tài nguyên. |
| [heirlooms.ts](../frontend/src/estate/heirlooms.ts) · [people.ts](../frontend/src/estate/people.ts) · [apparitions.ts](../frontend/src/estate/apparitions.ts) | Dùng lại huyết ngọc và bàn tay. Dựng ánh hắt, chuông rơi, người biến mất theo nhịp. Đối chiếu [Huyết Môn ở sảnh](../frontend/src/lobby/blooddoor.ts) khi dựng cảnh gạch tên. |
| [sound.ts](../frontend/src/estate/sound.ts) · [echoes.ts](../frontend/src/estate/echoes.ts) · [dubbing.ts](../frontend/src/audio/dubbing.ts) | Tách tiếng máy chạy không tải trong xe và máy đang tới ngoài đường. Tăng dần âm lượng, độ rõ, hướng tiếng còi. Đặt giọng Vũ Ngưng sau lưng, tài xế phía trước. |
| [journal.ts](../frontend/src/estate/journal.ts) · [arrivals.ts](../frontend/src/lobby/arrivals.ts) · [hall.ts](../frontend/src/lobby/hall.ts) | Đồng bộ manh mối, lời kết, ký ức và người về sảnh. Giữ các đích `returned` và `reunited`. |

### Thời gian, đầu vào và lưu lượt

1. Dùng một đồng hồ cảnh xe tính từ khi lên xe. Đồng bộ hình, tiếng, nút xuống và mốc khóa cửa bằng thời gian game. Khi `finish()` đặt lại `age`, giữ được vị trí trên dòng thời gian. Thay các mốc chung 5,62 và 6 giây trong HUD bằng thời lượng mỗi cảnh. Kiểm tra cả `canLeave`.
2. Cho phép xuống khi tay mở cửa đã sẵn sàng và thời gian còn **nhỏ hơn** mốc khởi hành. Hết hạn thì khóa thao tác đúng một lần. Dừng thời gian và thoại khi tạm dừng hoặc ẩn tab. Đóng sổ khi lên xe, tránh để giao diện che tín hiệu.
3. Khi còn được xuống, chưa ghi `false`, chưa xóa tiến độ và chưa tăng lượt. Sau khi xuống nên lưu mốc an toàn chờ xe thật. Kiểm tra danh sách `safe` và khôi phục đúng vị trí nếu thêm mốc lưu này.
4. Khi xe mồi khởi hành, ghi `false` và lưu sẵn ngày 1 của lượt tiếp theo. Khi cảnh chết xong chỉ khôi phục mốc đó. Tránh gọi thêm đường chết thông thường gây tăng lượt hai lần hoặc chèn cảnh bị cắn vào câu tài xế.
5. Giữ lịch sử riêng theo `qx-estate-v1:<tên>:endings`. Chỉ `normal` và `hidden` trở về sảnh. Thu hồi âm thanh, đèn, mô hình và trạng thái camera khi rời xe hoặc trùng sinh.

## 5. Thứ tự triển khai

- [x] **Bước 1 · Kiểm tra các nhánh xe.** Thử xuống kịp, đúng hạn chót, ở lại sau khi cứu Ấu Bình, tải lại và tự về ngày 1. [Kiểm thử phân nhánh](../frontend/test/branches.test.mjs)
- [x] **Bước 2 · Ghép với năm ngày và đường chạy.** Cập nhật điểm lên xe, đường đi của những người còn sống và thao tác trong khoang. [Kiểm thử năm ngày](../frontend/test/estate.test.mjs) · [Kiểm thử đồng đội](../frontend/test/crew.test.mjs)
- [x] **Bước 3 · Dựng Ghế số bảy.** Thêm còi, ngọc đỏ, giọng ghế sau, phản chiếu trong gương, sáu ánh mắt, biệt thự và lời tài xế.
- [x] **Bước 4 · Dựng ba kết còn lại.** Đặt nửa vé lên ghế, buộc chỉ quanh ba cổ tay, để thiếu tiếng chuông dài và gạch từng tên trên cửa.
- [x] **Bước 5 · Đồng bộ thoại và tài liệu.** Thu câu mới và cập nhật manh mối cùng ký ức. [Cách thu thoại](system.md#khi-cần-thu-lại-lời-thoại)
- [x] **Bước 6 · Kiểm tra và đóng gói.** Chạy lại các bài kiểm thử, thử trên Chrome với màn hình máy tính và cảm ứng giả lập, đóng gói web và mở bản ngoại tuyến với mạng tắt.
- [x] **Bàn tay cầm ngọc.** Rig cổ tay và từng đốt ngón, thêm chi tiết móng và nếp da. Da, tay áo và vòng ngọc theo chuyển động của tay khi chạy, khi lên xe và lúc nắm sợi chỉ. [Mẫu tay](../frontend/src/estate/jade-grip.ts)

## 6. Checklist nghiệm thu

| Xong | Tình huống | Kết quả cần thấy |
|---|---|---|
| Đã kiểm tra | Chạy ra cổng và sử dụng mục tiêu lên xe | Một xe, một điểm lên. Nút ghi **Lên xe**. |
| Đã kiểm tra | Tương tác lại ngay sau khi lên | Cửa vẫn đóng trong nhịp đầu. Biển kết chưa xuất hiện. |
| Đã kiểm tra | Tắt tiếng và bật giảm chuyển động trên màn hình cảm ứng giả lập | Có phụ đề tiếng còi và ánh đỏ từ ngọc. Nút xuống xe vẫn sử dụng được. |
| Đã kiểm tra | Xuống sát giây 10 hoặc ở lại tới lúc cửa khóa | Xuống kịp thì chờ được xe thật. Ở lại thì ghi đúng một kết giả. |
| Đã kiểm tra | Quay đầu khi nghe gọi hoặc tiếp tục nhìn phía trước | Có thể nhận ra Vũ Ngưng trước khi cửa khóa. Cảnh dọc lối đi cho thấy sáu người cùng nhìn lại. |
| Đã kiểm tra | Rời xe để đi tiếp, đã cứu Ấu Bình rồi ở lại, tải lại mốc lưu | Có hai hoặc ba người về sảnh tùy kết quả cứu Ấu Bình. Xe mồi đưa người chơi trở lại ngày 1 và tăng đúng một lượt. |
| Đã kiểm tra | Bỏ lỡ chăm bà và dùng ngụm nước cuối | Kiểm thử vượt hạn ở ngày 1, 2 và 4. Cảnh chuông rơi và gạch tên hiện trong Chrome. |
| Đã kiểm tra | Tạm dừng lúc nghe còi và xong một lượt thất bại | Đồng hồ dừng. Tỉnh lại ở sân với góc nhìn và nút tương tác của ngày đầu. |
| Cần chơi thử | Người chơi lần đầu tự đoán ý nghĩa của còi, ánh ngọc và bóng trong gương | Đo xem họ nhận ra kịp và muốn xuống vì dấu hiệu nào. |

Chạy từ thư mục gốc sau khi triển khai.

```sh
npm --prefix frontend run typecheck
npm --prefix frontend run test:movement
npm --prefix frontend run build
```

**Kết quả kiểm tra 30/12/2026.** `npm --prefix frontend test` đã qua. Bản web và bản ngoại tuyến đã build. Chrome mở được bản ngoại tuyến khi tắt mạng.

Khi thử với người chơi lần đầu, đừng nói trước về xe giả. Sau lượt chơi, hỏi *“Điều gì làm bạn muốn xuống xe?”* và *“Lúc nào bạn biết người ngồi sau là ai?”* Nếu họ chỉ nhắc đến nút bấm, chỉnh lại thời điểm tiếng còi và ánh ngọc. Nếu họ nhận ra Vũ Ngưng từ phụ đề, kiểm tra lại nhãn người nói và góc nhìn trước lúc cô cất tiếng.



history chat 
Mình đã xem trực tiếp cả 4 cảnh kết trong trình duyệt, kiểm tra các nhánh lựa chọn và mô phỏng đoạn chạy trốn cuối game.

Cảm nhận thật của mình là game có ý tưởng rất hay, nhưng chưa khai thác hết cảm giác kinh dị và ám ảnh ở đoạn kết. Hiện tại mình chấm tổng thể khoảng 7,5/10.
1. Đánh giá từng cái kết
Kết thúc	Cốt truyện	Hồi hộp	Ám ảnh
Hai người trở về	8/10	8/10	6/10
Sợi chỉ thứ ba	9/10	8/10	7/10
Chiếc chuông câm	7/10	6/10	7/10
Ghế số bảy	9/10	8/10	9/10
🟠 Kết thường – Hai người trở về
Đoạn bà Vương tự nguyện hy sinh, nữ quỷ đứng chờ trước cửa và người chơi phải đợi nó cúi xuống mới được tháo ngọc rất có sức nặng.

Tuy nhiên, cảnh trở về hơi ngắn. Người chơi vừa trải qua năm ngày sinh tử mà chỉ khoảng 6 giây sau khi lên xe đã hiện màn hình kết thúc.

Mình muốn bổ sung:
- Thừa Phong nhìn lần lượt những chiếc ghế trống.
- Qua cửa kính, nữ quỷ đứng dưới mưa nhìn theo xe.
- Thừa Phong xé đôi tấm vé, đặt một nửa lên ghế bên cạnh.
- Miếng huyết ngọc trong tay người chơi bỗng đập như nhịp tim.
Kết này nên khiến người chơi vừa nhẹ nhõm vừa day dứt.
🟢 Kết ẩn – Sợi chỉ thứ ba
Đây là kết mình thích nhất về mặt gameplay.

Việc phải nhớ tiếng chuông, tìm sợi chỉ đỏ, phân biệt Ấu Bình thật giả và gõ tín hiệu để cứu cô ấy tạo cảm giác những hành động nhỏ từ đầu game thực sự có ý nghĩa.

Điểm đáng tiếc là cảnh cuối vẫn khá giống kết thường.

Mình sẽ thêm một tình tiết khi xe đang chạy.
Ấu Bình nhìn xuống ba cổ tay được buộc chung bằng sợi chỉ đỏ.

Cô ấy bất chợt hỏi:
“Thu Thủy… lúc cậu kéo dây lên, cậu có thấy ai đứng sau tôi không?”

Hai tiếng gõ ngắn. Một tiếng dài.

Tiếng gõ phát ra từ gầm ghế.

Sau đó màn hình tối dần.

Người chơi cứu được thêm một người nhưng bắt đầu nghi ngờ liệu mình có vô tình mang thứ gì đó ra ngoài không.
🔴 Kết xấu – Chiếc chuông câm
Đây là kết mình thấy yếu nhất hiện tại.

Cảnh chiếc chuông rơi xuống sàn được dựng khá tốt. Tuy nhiên, nguyên nhân chủ yếu là người chơi chăm sóc bà quá chậm, nên dễ tạo cảm giác vừa thất bại nhiệm vụ.

Mình muốn tăng cảm giác tội lỗi và bất lực.
- Tiếng chuông ngày càng yếu.
- Bà cố gõ hai tiếng ngắn nhưng không còn sức gõ tiếng dài.
- Cả căn nhà đột nhiên im bặt.
- Từng đồng đội biến mất ngay trước mắt người chơi.
- Cuối cùng, tên người chơi trên Huyết Môn bị gạch đi.
Đáng sợ nhất là để người chơi nhận ra mình đã khiến tất cả cùng chết.
🔵 Kết giả – Ghế số bảy
Đây là kết kinh dị nhất trong cả bốn kết.

Cảnh sáu hành khách đồng loạt quay đầu nhìn người chơi thực sự có hiệu quả. Đặc biệt khi Vũ Ngưng, người mà chính mình đã nhìn thấy chết trong phòng G, lại ngồi trên xe.

Nhưng game đang tiết lộ sự bất thường hơi sớm.

Mình muốn kéo dài cảnh này khoảng 20–30 giây.
1. Người chơi lên xe, cửa đóng lại, tiếng mưa nhỏ dần.
2. Thừa Phong thở phào, tưởng đã thoát.
3. Một giọng nói quen thuộc vang lên từ ghế sau.
4. Người chơi tự quay đầu và nhận ra Vũ Ngưng.
5. Từng hành khách lần lượt quay mặt về phía mình.
6. Qua cửa kính, căn biệt thự xuất hiện trở lại.
7. Tài xế lên tiếng.
“Đến nơi rồi. Mời bảy vị xuống xe.”

Rồi trở về ngày đầu tiên.

Mình nghĩ cảnh này có tiềm năng trở thành khoảnh khắc đáng nhớ nhất game.
2. Ba vấn đề chung cần cải thiện
Game đang gợi ý hơi nhiều
Xe thật là 07 đèn vàng, xe giả là 70 đèn xanh. Hiện tại cả lời thoại, sổ tay và nút tương tác đều cung cấp thông tin rất rõ.

Thậm chí người chơi có thể mở sổ tay để dừng thời gian trong lúc bị truy đuổi.

Điều này làm giảm cảm giác hoang mang khi lựa chọn. Mình muốn người chơi phải vận dụng những manh mối đã thu thập từ trước.
Đoạn chạy trốn có tiềm năng rất tốt
Mình đã mô phỏng đường chạy trực tiếp ra xe.
Cách di chuyển	Thời gian tới xe	Thời gian có thể đứng yên trước khi bị bắt
Đi bộ	23,7 giây	1,3 giây
Chạy nhanh	12,7 giây	2,8 giây
Cơ chế quỷ lần theo dấu chân tạo áp lực rất tốt. Mình muốn tăng thêm tiếng chân dồn sát sau lưng, tiếng thở và tiếng móng tay cào tường để người chơi cảm nhận rõ khoảng cách với nó.
Những chi tiết đắt giá nhất vẫn đang được kể bằng chữ
Nửa tấm vé, ba cổ tay buộc chỉ, những cái tên bị gạch và chiếc khuyên tai đều là những hình ảnh rất đáng dựng thành cảnh 3D thực tế.

Hiện tại cả bốn đoạn kết đều chỉ kéo dài khoảng 5,6–6 giây trước khi hiện phần kết bằng chữ.
3. Nếu mình là người thiết kế game này
Mình sẽ giữ nguyên 4 kết và tập trung làm cho mỗi kết để lại một cảm xúc riêng.
Kết	Cảm xúc muốn người chơi mang theo
Kết thường	Sống sót nhưng day dứt
Kết ẩn	Hạnh phúc xen lẫn nghi ngờ
Kết xấu	Tội lỗi và bất lực
Kết giả	Tuyệt vọng và kinh hoàng
Mình nghĩ chưa cần thêm kết thứ năm. Chỉ cần đầu tư sâu hơn vào bốn kết hiện tại, đặc biệt là diễn xuất nhân vật, âm thanh, khoảng lặng và những cảnh cuối có thể tương tác, game hoàn toàn có thể đạt mức 9/10 về trải nghiệm kinh dị.

Đây là đánh giá dựa trên các cảnh mình đã xem và mô phỏng cơ chế chơi, chưa phải kết quả thử nghiệm với người chơi lần đầu. Mình chưa chỉnh sửa mã game.
