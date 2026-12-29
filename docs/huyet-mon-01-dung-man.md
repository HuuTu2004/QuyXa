# Dựng màn Huyết Môn I · Khu biệt thự không người

[Trở lại 23 cảnh](huyet-mon-01.md) · [Tra nguyên tác](huyet-mon-01-nghien-cuu.md) · [Chơi bản 3D](README.md)

Tài liệu này dành cho người dựng cảnh, lập trình, lồng tiếng và chơi thử. Các con số là **mốc đề nghị để thử**, chưa phải kết quả đo trên map. Dùng số cảnh 01–23 của kịch bản. Các mục 1–3 là đề xuất dàn cảnh. Mốc thời gian sử dụng trong game nằm ở [bộ điều khiển câu chuyện](../frontend/src/estate/story.ts). Xem [các nhánh trong bản chơi](huyet-mon-01-phan-nhanh.md) để thử đủ bốn kết thúc và đối chiếu các cơ chế bổ sung.

## 1. Thông tin hiển thị theo tiến độ

Trên màn hình chỉ hiện **ngày, việc trước mắt, lời đang nghe và một thao tác theo tầm nhìn**. Khi cần so chứng cứ mới mở sổ. Sổ là giao diện cho người chơi, tách khỏi nhật ký của cô gái tìm được tại thư phòng.

| Lúc này | Dòng nhiệm vụ nên dùng | Thông tin phải giữ lại |
|---|---|---|
| 02–04 | Nhận việc và chuẩn bị bữa tối | Bà Vương từng làm gì, ai là người đón nhóm |
| 05 | Tìm xem tiếng động phát ra từ đâu | Tên nạn nhân và thứ đang đi bên ngoài |
| 06–07 | Tìm bộ dao nĩa còn thiếu → Giúp bà ăn sáng | Bà muốn cảnh báo điều gì |
| 08–09 | Tìm Nha Mạt → Kiểm tra lại lời nữ chủ | Cách vào thư phòng và công dụng ngọc |
| 10–11 | Trở về căn phòng của mình → Chọn lúc ra ngoài | Không chỉ sẵn hướng về tầng ba trong lượt đầu |
| 12–13 | Tìm căn phòng khác những căn còn lại | Số phận của người trong ảnh, cái giá của lối thoát |
| 14–19 | Đưa bà vào thư phòng → Tìm cách báo tin → Ở bên bà | Không báo trước người dưới lầu sắp chết |
| 20–22 | Xe đã đến. Tìm đường xuống sân | Không gợi ý lấy ngọc trước khi bà lên tiếng |

Ở lần xem đầu, sổ ghi rõ nguồn. *Vũ Ngưng kể*, *tôi nghe*, *tôi đã kiểm tra* và *tôi đoán* phải là bốn loại thông tin khác nhau. Khi hiểu ra, giữ nguyên dòng cũ rồi thêm kết luận cạnh nó. Đọc lại lời cũ không phát một bản thu rõ hơn hay đổi nhân chứng.

**Một ví dụ cho thao tác so chứng cứ ở cảnh 08**

1. Chọn *Chốt cửa chỉ mở từ bên trong*.
2. Chọn *Mọi người đang tìm Nha Mạt ở dưới nhà*. Sổ hỏi còn ai ở tầng hai.
3. Chọn *Cửa phòng bà vẫn đóng*. Thu Thủy đặt giả thuyết có kẻ khác trong nhà.
4. Nếu chọn bộ dao nĩa, ghi nhận đó là chứng cứ về hung khí. Giữ sẵn hai lựa chọn hợp lý trên bàn. Không xóa mọi thứ khi chọn sai.

Cho phép làm ngược thứ tự, hoặc chỉ thẳng vật thứ hai ngoài thế giới khi vật thứ nhất đã ghim. Chứng cứ thiết yếu được chụp lại ngay khi nhìn thấy. Vệt máu có thể biến mất trong nhà nhưng quan sát của người chơi về nó phải còn.

## 2. Điều kiện chuyển cảnh

**Mạch chính** chạy theo sự kiện. Ba lần chăm bà, các tình huống nguy hiểm và cuộc chạy cuối có đồng hồ riêng. Giữ thời gian đứng yên khi đọc chữ, nghe lại, mở menu hoặc đổi thẻ trình duyệt. Không để trò chơi tự tính qua một ngày vì người chơi đọc chậm.

| Từ cảnh | Điều kiện mở phần tiếp theo | Khi chưa đủ |
|---|---|---|
| 01–02 | Có mặt đủ bảy → đã nghe bàn giao tại phòng bà, bếp và chân thang | Khi thiếu một người, nghe bước chân đang đến. Tránh phụ thuộc vào va chạm của sáu NPC, cho họ nhập vị trí sau khoảng chuyển thời gian |
| 03–05 | Lấy đúng túi → nghe tiếng thét → đỡ Vũ Ngưng, đắp chăn → nghe cô kể → vào A → hết lượt dao đêm đầu | Xem lại lời cuối, hướng về nơi công việc còn dở. Không cho tắt đèn hành lang thay Vũ Ngưng khi đã ở A |
| 06 | Chốt lần 1 → nhận diện Vũ Ngưng → đối chiếu vết thương với giá bếp → thấy dao nĩa sạch cạnh giường bà | Dấu trên giá có thể xem lại. Không đánh dấu chắc chắn hai bộ là một chỉ vì cùng kiểu |
| 07 | Bà từ chối cháo bò → lắng nghe và kiểm tra độ chín → cháo trắng được nhận | Ép bà ăn thêm đánh dấu người chơi để quỷ đuổi trong đêm |
| 08–09 | Cửa chính và tủ giày → đồng ý điều tra đêm → chốt lần 2 → nhận ra thay đổi ở G → mở túi lạ → bố trí lại phòng | Giữ chốt ở trạng thái đã đóng sau lần 1. Chỉ mở lại khi cả nhóm đã xuống tìm Nha Mạt |
| 10 | Tắt đèn → khóa bật → cửa chớp bung lần nữa → giữ đèn tắt → nắm tay cửa A | Bật đèn trong gió, lỡ nhịp hoặc đi nhầm đường có thể bị bắt. Trùng sinh ở sân ngày một |
| 11 | Về A xong → đợt tiếng mới ở A → chuyển B → im ở B → hé cửa → nhìn hai phía → gọi Thừa Phong | Bước chân của người chơi hoặc hết tệp âm thanh không được tính là quỷ đã rời A |
| 12–13 | Nhận ra hai thi thể → so ngưỡng và bộ xương → đọc nhật ký → hiểu thân phận, cảnh báo, ngọc và nhu cầu sống trong phòng kín | Thiếu chứng cứ nào, trở lại đúng đồ vật. Đọc nhật ký trước khi nhìn song sắt vẫn giữ trang đã đọc |
| 14–15 | Thừa Phong nhận việc → người chơi đưa bà lên → anh về trước với ba túi → cứu bằng ngọc → treo lại → xem ảnh | Đợi cả hai ở đúng vị trí trước cú tóm. Không có nhánh bỏ bà lại hay dùng ngọc làm vũ khí tùy ý |
| 16–19 | Gọi những người tầng dưới → chọn cách thả sổ → chia nước cho bà | Khi đủ ba manh mối, bện chỉ đỏ ở bàn viết rồi gõ tín hiệu cho Ấu Bình. Dây đứt vẫn cho phép tiếp tục |
| 20–22 | Còi xe → thấy quỷ ở cửa và xe ngoài sân → nghe bà → bà xác nhận → quỷ đang ăn → lấy ngọc → qua cửa chính → bước lên xe | Gỡ ngọc quá sớm sẽ bị bắt. Đến sân chưa tính thắng |
| 23 | Cả hai đã lên xe, ngọc theo Thu Thủy → sương → trở về | Xóa trạng thái truy đuổi ngay tại bậc xe. Gói lại kết quả trước khi dỡ cảnh |

### Bốn lời trong thư nhìn từ hành động của nhân vật

[Cảnh nhớ thư, chương 9](https://fanqienovel.com/reader/7258479060219920907) và [cảnh trò chuyện, chương 12](https://simengontinh.com/quy-xa/chuong-23) cho cùng bốn ý. Thu Thủy biết chúng từ trước. Người chơi được thấy đầy đủ khi anh nhớ lại ở công tắc.

| Ý | Cách thể hiện nhất quán |
|---|---|
| Có gió, tránh đèn | Chốt cửa và nhận diện luồng gió. Cảnh 10 là lần trực tiếp kiểm tra quyết định bật đèn. Không giết người chơi chỉ vì đứng gần ánh sáng trong đoạn nhận việc. |
| Có mưa, tránh thắp nến | Châm nến trong phòng A khiến lửa chuyển xanh. Thổi tắt trong 5 giây để sống. |
| Tránh lên lầu ban ngày | Chìa trong gót giày mở được cửa sắt. Nếu đi lên, phải giải hai dấu sáp trong hành lang lặp. |
| Đêm cần thức | Phòng A có nước và buồng tắm. Nếu ngủ quên, dùng một trong hai trong 10 giây sau khi tỉnh. |

## 3. Điều khiển, hình và âm

Bấm **E hoặc chạm** để tương tác. T đổi mục tiêu, F xem gần và E đặt xuống. J mở sổ, A/D lật trang và R chỉ đường. Dùng 1/2 để gõ tín hiệu khi được nhắc. Tạm dừng bằng Esc hoặc P như ở [bản hiện tại](README.md).

| Dấu hiệu | Âm thanh | Kênh thay thế khi tắt tiếng |
|---|---|---|
| Người thật đi dọc hành lang | Tiếng đế giày đi cùng nhịp sàn gỗ | Bóng có nhịp chân và phụ đề ghi bước chân |
| Nữ quỷ đêm đầu | Kim loại trượt, nghỉ, trượt. Không trộn tiếng chân | Bóng trùm khe cửa, chú thích “Tiếng kim loại dừng trước cửa” rồi “Xa dần về cuối dãy” |
| Cửa chớp | Tiếng chốt khô khi khóa, tiếng lá chớp đập và gió khi bật | Thấy thanh chốt đổi vị trí. Mảnh rèm hướng vào trong, phụ đề ghi hướng gió |
| Lượt thứ hai đêm hai | Chuyển nguồn từ trước A đến B rồi ngừng | Đổi phụ đề theo vị trí thực. Cần một dòng xác nhận đã im ở B, kể cả khi không có âm nào phát |
| Bà nói | Giữ nguyên giọng thu mơ hồ ở những lần nhớ lại. Giọng ở lời cuối rõ hơn | Phân biệt lời bà và phỏng đoán của người nghe bằng tên người nói, dấu hỏi và ghi chú |
| Đến giờ rời phòng | Còi xe, dao nĩa đổi nhịp, một tiếng gào sau khi ra khỏi nhà | Đèn vàng trên sân, nữ quỷ cúi xuống, Thừa Phong chạy, phụ đề cho vị trí của tiếng gào |

Tương phản đêm hai phải đọc được cạnh tường khi màn hình điện thoại giảm sáng. Tắt rung góc nhìn, đổi sáng đột ngột và sét chớp theo tùy chọn giảm chuyển động. Tăng độ sáng không làm thay đổi điều kiện đèn trong thế giới. Không yêu cầu người chơi giữ phím để giả lập cõng người.

### Nhịp thử ở ba chỗ căng nhất

- **Cảnh 10.** Trong bản chơi, chờ 0,68 giây để tách lần nhấn công tắc. Người chơi có 14 giây để về phòng A trong bóng tối. Chờ nghe tiếng dao dừng ở B trước khi mở cửa.
- **Cảnh 14.** Trước cửa thư phòng chừa ít nhất 3 m cho cú tóm và khoảng lùi của Thừa Phong. Chỉ kích hoạt một lần khi anh và ba túi đã tới, bà đang cùng Thu Thủy, ngọc còn ở cửa sổ. Khi anh tháo ngọc, người chơi không thể tự lấy bản thứ hai. Khôi phục quyền điều khiển ngay khi quỷ buông tay.
- **Cảnh 22.** Khi bà dặn xong và tiếng dao nĩa hạ xuống ở giây 6,7, người chơi có thể tháo ngọc. Từ lúc tháo có 34 giây để chạy tới xe. Tốc độ chạy là 5,16 m/s. Nữ quỷ lần theo đường chạy, có thể bắt được người dừng lại trước khi hết giờ.

## 4. Điểm lưu và trùng sinh

| Tình huống | Kết quả trong bản chơi |
|---|---|
| Tạm dừng hoặc xem gần | Giữ đồng hồ tình huống và vị trí phát thoại |
| Rời màn khi còn sống | Khôi phục bước an toàn đã lưu theo tên khi qua cửa lần tới |
| Bị bắt trong Huyết Môn | Ghi lượt mới ngay, xóa vật chứng, giữ ký ức về cái chết. Sau 8,36 giây tự tỉnh lại ở sân |
| Được kéo vào thư phòng khi đang cõng bà | Thừa Phong đưa cả hai qua ngưỡng, tiếp tục cùng lượt |
| Lên xe 07 | Ghi kết thường hoặc ẩn, xóa lượt đã hoàn thành. Về sảnh với những người sống sót |
| Lên xe 70 hoặc bỏ bê bà | Ghi kết giả hoặc xấu, giữ ký ức cho lượt sau |
| Bị bắt ở căn hộ mở đầu | Tỉnh lại trên sofa, kính cửa sổ còn nguyên, lá thư vẫn trên bàn |

## 5. Tích hợp

[Hệ thống](system.md) mô tả vòng đời các cảnh. Cảnh `crossing` đưa người chơi qua lối vào Huyết Môn, `estate` chạy thử thách một người và `returned` hoặc `reunited` đưa nhóm trở về sảnh. [Mốc hoạt ảnh](../frontend/src/core/death.ts) dùng chung cho hai lần bị bắt. [Cảnh trùng sinh](trung-sinh.mp4) được ghi trong bản đồ tầng hai.

## 6. Các lần chơi thử cần có

| Tình huống | Quan sát để duyệt |
|---|---|
| Bỏ qua mở đầu, tắt toàn bộ âm thanh | Vẫn đọc được bốn ý trong thư, hiểu thứ tự A rồi B và thấy lúc an toàn để lấy ngọc |
| Không nhìn thấy bé gái ngoái lại, bỏ qua vườn | Vẫn suy luận được từ tủ giày, nhật ký và bát cháo. Sổ không bịa ký ức về ánh mắt |
| Cứ tin bà là hung thủ | Tự chạm lại chốt khóa, nhớ bà ở đâu. Có cơ sở xét lại trước khi đọc nhật ký |
| Giữ E hoặc chạm đúp | Đèn không bật ngoài ý muốn. Nếu cố tình bật sau đó, tỉnh lại ở sân ngày một |
| Mở nhật ký trước, lỡ bỏ qua bộ xương | Hướng dẫn quay về gấu bông, giữ trang đã đọc. Không mất khả năng hoàn tất |
| Bỏ dở giữa đoạn cứu, quay lại cảnh 14 | Có một ngọc, một bà Vương và một Thừa Phong. Cú cứu xảy ra đúng một lần |
| Chờ lâu ngoài cửa thư phòng, mở menu khi chạy | Không trừ thời gian đọc hoặc tạm dừng. Không tiêu hao ngọc theo thời gian |
| Thất bại hai lần ở sân | Cả hai lần tỉnh lại ở sân ngày một, không mang ngọc hay giữ vật chứng từ lượt cũ |
| Về đích | Hai người trở về, huyết ngọc còn, số phận Ấu Bình được diễn đạt đúng mức đã biết. Sảnh không phát lại màn đón khách |
