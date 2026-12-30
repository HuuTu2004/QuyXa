# Huyết Môn I · Đặc tả dựng gameplay

**Thiết kế cho vòng dựng tiếp theo. Có tiết lộ cả bốn kết.** Bản chơi hiện tại được mô tả trong [thiết kế nhịp chơi đã dựng](huyet-mon-01-nhip-choi.md).

Người chơi bước vào để chăm một người suốt năm ngày. Mỗi lần tưởng mình hiểu chuyện đang xảy ra, căn nhà cho họ một dấu đủ cụ thể để kiểm tra lại. Ngày một, tiếng hét dẫn tới một người thật đang cần giúp. Ngày hai, hai người cùng một mặt buộc họ kiểm chứng điều mắt thấy. Ngày ba, họ dùng nhịp gõ để gọi người mình muốn cứu. Ngày bốn, căn nhà dùng chính nhịp đó để thử họ. Đến cổng, người chơi đã biết cách nghi ngờ một tiếng còi có vẻ rất quen.

## Nhịp mục tiêu

| Quãng | Cảm giác và hành động | Mục tiêu lượt đầu |
| --- | --- | --- |
| Cửa và sân | Đọc điều kiện, tự bước qua, thăm một nơi sáng sủa có người chờ | 1–2 phút |
| Ngày 1 | Làm quen → nghe hét → tự giúp → im lặng vì có thứ ở ngoài | 4–6 phút |
| Ngày 2 | Nhận ra hậu quả → chọn chỗ điều tra → quyết định có tin Ấu Bình → tự tắt đèn | 6–8 phút |
| Ngày 3 | Vừa được kéo vào an toàn → nghe người dưới tầng → chọn cách cứu hoặc khép cửa | 3–4 phút |
| Ngày 4 | Bà và giọng ngoài cửa cùng gọi → xử lý bình nước → chuẩn bị đường thoát | 2–3 phút |
| Ngày 5 và kết | Chờ đúng lúc → chạy → lấy lại hơi ở trụ cổng → tự quyết định lên xe | 3–5 phút |

Tổng mục tiêu **19–28 phút** từ lúc đứng trước Huyết Môn, gồm di chuyển, quay nhìn và điều tra tự nhiên. Lượt biết đường được đi nhanh. Ngày hai nên chiếm khoảng một phần ba lượt đầu. Giảm các chuyến đi lặp bằng hai tuyến điều tra thay thế. Ngày ba và bốn dùng hành động có hậu quả ngay trong căn phòng để giữ nhịp.

Khi vào chỗ an toàn sau cao trào, dành khoảng 3 giây đầu cho nhịp thở và môi trường, vẫn cho đi và nhìn. Sau tiếng hét, tiếng dao hoặc tiếng phanh, chừa khoảng trống trong phối âm để người chơi nghe hướng. Thoại khẩn cấp có thể chen vào. Dấu hiệu quan trọng vẫn còn ở đạo cụ, vị trí hoặc lời đáp có thể nghe lại.

## Sơ đồ đường chơi

```mermaid
flowchart TD
  HM["Huyết Môn · tự qua ngưỡng"] --> VN["Ngày 1 · tiếng hét, chăm bà, giữ cửa A"]
  VN --> G["Ngày 2 · nhận diện ở G, tìm dao nĩa, chăm bà"]
  G --> TR["Tầng trệt · kệ giày và túi thịt"]
  G --> TL["Tầng hai · cửa chớp và phòng G đổi khác"]
  TR --> SW["Đủ một cặp dấu · tự chọn tắt đèn"]
  TL --> SW
  TR -.-> AB["Phòng ăn · xác minh Ấu Bình"]
  TL -.-> DO["Khuyên và chỉ đỏ ở G"]
  SW --> A["Phòng A · đợi dao đi qua rồi lên tầng ba"]
  A --> TP["Đón bà · qua ngưỡng có huyết ngọc"]
  TP --> GO["Ngày 3 · tự gõ và xác định nguồn đáp"]
  AB -. Có lời hẹn .-> GO
  DO -. Có chỉ đỏ .-> GO
  GO -->|Theo dấu dây| DAY["Ngày 4 · cốc nước và chuẩn bị chạy"]
  GO -->|Đón ở ngưỡng| DAY
  GO -->|Khép cửa hoặc mất tín hiệu| DAY
  DAY --> NEM["Nêm · kéo dài cơ hội chạy"]
  DAY --> DEN["Đèn · xe thật tới trước"]
  DAY --> DOI["Cả ba · có thể giao cả nêm và đèn"]
  DAY --> CHAY["Lên đường ngay khi có thể"]
  NEM --> XE["Trụ cổng · thở và chọn xe"]
  DEN --> XE
  DOI --> XE
  CHAY --> XE
  VN -. Bỏ lỡ ca chăm .-> XAU["Chiếc chuông câm"]
  G -. Bỏ lỡ ca chăm .-> XAU
  DAY -. Bỏ lỡ ca chăm .-> XAU
  XE -->|Ở lại trên xe mồi khi lẫy khóa| GIA["Ghế số bảy"]
  XE -->|Ra hiệu xe thật chạy cùng Thừa Phong| THUONG["Hai người trở về"]
  XE -->|Ra hiệu khi Ấu Bình cũng đã lên| AN["Sợi chỉ thứ ba"]
```

### Những thứ người chơi học rồi dùng lại

| Dấu hiệu | Lần đầu | Lúc cần dùng | Dấu còn lại khi quay nhìn muộn |
| --- | --- | --- | --- |
| Đèn và chiếc khuyên | Vũ Ngưng nhờ để đèn. Chiếc khuyên bắt ánh ở công tắc | Nhận người ở G và giọng phía sau trên xe | Câu ngắn trong sổ, chiếc khuyên, cô chỉ về G |
| Lời bà bị nghe nhầm | Vũ Ngưng tưởng bà chê thịt. Bà lặp một phần câu lúc được chăm ngày hai | Nhật ký và ngưỡng trú giúp hiểu câu «Người chưa đi» | Sổ giữ lời gốc và người diễn giải |
| Hai ngắn, một dài | Chuông cạnh giường, có thể tới gần nghe lại | Gọi Ấu Bình, đối chứng người ngoài cửa, nhận nhịp dưới ghế | Tay gõ, nhịp rung, phụ đề có độ dài và nguồn |
| Kim loại ở các độ cao | Dao nĩa đi ngang khe cửa A | Đợi dao rời A, đợi bóng cúi ở ngưỡng thư phòng | Bóng ở khe, ánh kim sát sàn và ngọc đổi tư thế |
| Còi xe và đèn có chuyển động | Chuyến 07 ở phần mở đầu, mảnh vé tìm được trong nhà | Kiểm tra xe từ trụ cổng và trong khoang | Lốp làm nước tạt, ánh đèn quét qua cọc, lẫy nhìn thấy được |

## Dựng từng cảnh

### 1. Qua cửa Huyết Môn

**Bố trí.** Chữ «chăm sóc người già liệt giường trong năm ngày» ở tầm mắt. Chỗ đứng đọc nằm trước ngưỡng. Hai lá mở ra đá đỏ, ánh sáng sau cùng nhạt và lạnh. Đổi tiếng bước từ gỗ sang đá ở mặt tiếp giáp hai sàn. Tiếng sảnh mờ dần theo khoảng cách.

**Hành động.** Đọc, mở rồi tự đi hoặc nhấn E để được dẫn bước. Nhập hướng di chuyển giành lại điều khiển ngay. Quay lại còn khả dụng cho tới khi qua điểm then cửa. Tại điểm đó có tiếng khép sau lưng, camera vẫn xoay được. Chuyển sang sân khi tới cuối hành lang. Khi đứng lại giữa đường, nhân vật giữ nguyên chỗ đứng. Quyền quyết định nhịp tới gần được dạy bằng hành lang này.

### 2. Sân và đường vào nhà

**Bố trí.** Trụ cổng nằm sau lưng khi tỉnh. Một hàng đèn thấp dẫn tới hiên. Hồ cá nằm bên lối, người đón đứng ở vùng sáng cạnh cửa chính. Gieo ba hình dễ nhớ là kệ giày sát cửa chính, đầu cầu thang gỗ và cửa A đối diện phòng bà. Lần đầu từ sân, người chơi có thể quay lại nhìn thấy trụ dùng làm đích chạy về sau.

**Hành động.** Có thể rẽ hồ cá, nhìn cổng hoặc bước thẳng tới hiên. Chủ nhà dẫn tới chân thang. Lời «Mẹ tôi thích ăn thịt» thuộc về chủ nhà. Chữ trên Huyết Môn giao việc chăm bà. Sổ giữ hai nguồn riêng. Có thể xem kệ giày và tủ bếp sớm, rồi chỉ quay lại xem thứ còn thiếu.

### 3. Bát tuột tay và tiếng Vũ Ngưng

Các mốc bắt đầu khi nhận phần bò. Cảnh chạy trong lúc người chơi đứng nghe, đi hoặc chạy.

| Mốc | Trong cảnh | Người chơi có thể làm gì |
| --- | --- | --- |
| 0–4,23 giây | Vũ Ngưng mang bát tới giường. Thừa Phong ngoảnh về cầu thang khi nghe động | Xem tiếp bếp, lên sớm, đứng ở chiếu nghỉ |
| 4,23–4,98 giây | Bát tuột, chạm sàn lúc 4,64 rồi cô hét lúc 4,98. Tiếng dội từ tầng hai về phía phòng bà | Tới sớm thấy tay cô rụt và bát rơi. Ở dưới nghe nguồn ở tầng trên |
| Tới chiếu nghỉ trễ | Ánh ấm hắt qua cửa phòng đối diện A. Tiếng thở gấp ở tầm thấp | Tiến vào, đứng nghe, đi vòng hoặc quay lại |
| Tại phòng bà | Vũ Ngưng cạnh tủ, bát và phần ăn ở giữa cô với giường, bà hướng mắt ra song | Đỡ cô trước, lấy khăn trước, xem bát hoặc nhìn theo mắt bà |
| Sau khi lau mặt và kéo chăn | Cô thuật lại «Hình như bà chê thịt nhạt». Bà vẫn nhìn mép kính | Quan sát bình nước và chuông, qua công tắc về A, hỏi cô nếu lỡ lời kể |

Đỡ cô trước làm cô buông khỏi thành tủ, nhìn về phía giường và nhường lối. Nếu lấy khăn trước, Thừa Phong đỡ cô ở mép cửa. Người chơi có thể dừng hỏi trong lúc cầm khăn. Tiến hành lau mặt và kéo chăn hoàn tất ca chăm. Đồng hồ 150 giây bắt đầu sau tiếng hét. Chuông yếu và bàn tay bà rũ dần báo nguy nếu đi quá lâu.

**Lời nhờ để đèn.** Sau khi chăm bà, Vũ Ngưng đi tới công tắc. Khi người chơi tới gần khoảng 2 m, cô chỉ về G và nói «Cứ để đèn sáng cho tôi nhé». Nếu người chơi băng qua hoặc chốt cửa A trước khi lời kết thúc, cho cô nhắc lại ở đầu hành lang hoặc giữ câu trong sổ khi cô nói. Thao tác ở A chạy ngay. Sáng hôm sau, nếu câu vẫn chưa được chuyển tới người chơi, Nha Mạt nhắc lại khi cả nhóm nhận ra Vũ Ngưng ở G, kể cả khi chiếc khuyên đã được nhặt. Đèn còn sáng cạnh công tắc và khuyên ở G củng cố ký ức trước lúc giọng đó trở lại trên xe.

### 4. Đêm đầu dưới khe cửa

Chốt cửa sổ nằm phía trong A. Cửa có một dải sáng đủ thấy vạt váy dưới sàn. Bình nước, chậu rửa và gầm giường đọc được từ lần bước thử vào ban ngày. Đặt đối thoại trước khi bóng tiến tới, rồi chừa khoảng lặng cho kim loại đi ngang.

Chốt cửa bắt đầu khoảng nghe 9–10 giây. Người chơi có thể nhìn khe, ở sát giường nghe, hoặc đứng lùi quan sát bóng. Sau khi nó đi tới cuối dãy và người chơi vẫn trong A, bàn tay Thừa Phong rời chốt và ánh sáng chuyển sang sáng sớm. Mốc chạy ngay từ lúc chốt cửa sổ, cả với người đứng canh. Thử mở sớm làm lưỡi dao chặn lá cửa. Lùi vào thì cứu được lần thử. Tiếp tục mở khi vạt váy còn ngay sát chân có thể khiến quỷ bắt. Các tiếng gõ thay đổi theo lượt. Bóng, bàn tay và khe sáng cho biết lúc nào an toàn.

### 5. Phòng G, dao nĩa và bát cháo

Cửa chớp đập ở cuối hành lang. Chốt gài phía trong. Vệt dưới cửa G dẫn tới người nằm và chiếc khuyên. Dao nĩa sạch cạnh giường bà làm mốc quay lại. Nhận diện dấu ở G, xem dao nĩa rồi vào ca chăm 180 giây. Có thể xem gần chốt hoặc lấy chỉ đỏ trong lúc điều tra.

Cháo bò giúp thử lời chủ nhà và thấy vì sao cách hiểu «thịt chưa chín» có vấn đề. Cháo trắng cho người đã nghi thịt một chuyến ngắn hơn. Khi nhận bát trắng, bà vẫn nắm cổ tay Thu Thủy, nhìn qua vai người chơi và thều thào «… người… chưa…». Nếu từng thử bò, sổ giữ bản nghe lần đầu với dấu hỏi. Nếu đem trắng ngay, sổ giữ âm đứt quãng và hướng nhìn. Ở thư phòng, Thừa Phong nhắc dữ kiện tương ứng rồi người chơi ghép với trang nhật ký. Cả hai tuyến hiểu được câu «Người chưa đi».

### 6. Hai tuyến điều tra ban ngày

Sau khi chăm bà, **một trong hai cặp dấu** mở bước chuẩn bị đêm. Những dấu đã xem đúng thời điểm vẫn được tính.

| Tuyến | Hai dấu cần xem | Điều học được | Hệ quả |
| --- | --- | --- | --- |
| Tầng trệt | Kệ chỉ có giày nữ, túi thịt không nhãn lẫn sợi đen | Chuyện chủ nhà kể về gia đình và bữa ăn không khớp vật chứng | Gom việc ở lần đi bếp. Qua phòng ăn dễ nghe tiếng thìa và gặp hai Ấu Bình |
| Tầng hai | Chốt chớp đã bật lại, người ở G đã đổi sau lần đầu | Thứ gì đó di chuyển giữa các phòng trong lúc bà nằm nguyên chỗ | Ở gần A, G và chuông. Dễ lấy chỉ và học đường lùi về A |

Bà ăn xong thì vết ở G đổi và cửa chớp bật. Ở tầng trệt nghe tiếng vọng xa. Lên lại G thấy vết mới tại chỗ. Xong một cặp, Thừa Phong đứng gần công tắc và nói «Nếu nó còn đi theo dãy cửa, mình để nó đi qua A trước». Người chơi vẫn xem được cặp kia, tìm chìa thử cửa sắt, soi gương, thu chỉ hoặc nghe chuông. Khi tới công tắc, câu nhắc «Tắt đèn sẽ bắt đầu đêm. Mọi người rời chỗ ban ngày» cho biết điểm đóng điều tra. Bước đi tiếp vẫn tùy người chơi.

**Hai Ấu Bình.** Người thật cầm thìa và xoay cổ tay theo nhịp gõ. Hình đó hiện trong gương. Bản sao có khuôn mặt khớp và không để lại hình ở vị trí của mình. Hai cô đứng gần trục gương để người chơi nhìn lần lượt trong cùng một vòng xoay. Tiếng thìa bắt đầu khi cả hai đã vào vị trí. Nắm đúng tay thì có lời hẹn. Chạm nhầm làm tay bị kéo, mức chú ý tăng và bản sao rút lui. Ấu Bình thật lùi sát gương, còn một cơ hội xác nhận từ vị trí mới. Soi bằng mắt hoặc dùng nút xem đều cho cùng manh mối. Nút xem ghi vào sổ. Nắm đúng tay xác nhận lời hẹn. Sợi buộc cán thìa có thể thấy khi cô đưa tay, sẽ dùng ở kết nếu cô được cứu qua ngưỡng.

### 7. Đêm hai và cửa sắt

Khi tự tắt đèn, tiếng chớp bật từ cuối dãy và tiếng chốt sắt ở chiếu nghỉ đến từ hai phía. Cửa A có ánh hắt thấp. Người chơi có **14 giây** để về phòng. Từ giây 7, nếu họ vẫn ở chiếu nghỉ hoặc đi quá hướng, Thừa Phong gọi một lần ở ngưỡng A.

Cửa khép khi đã vào. Bóng tới sát. Chuông giả gõ dài, ngắn, ngắn. Tiếng cào chuyển từ A tới B trong khoảng **6,3–8,3 giây** tùy lượt. Khe A sáng trở lại đúng khi kim loại dời đi. Mở sớm gặp vật giữ lá cửa. Người chơi có thể thả tay và lùi một lần. Cố kéo khi bóng còn chắn có thể bị bắt. Rời A đúng lúc, quay về chiếu nghỉ và lên cửa sắt. Bóng đứng yên trước B cho biết vì sao phải đi hướng còn lại.

### 8. Thư phòng và quyết định quay lại đón bà

Hành lang tầng ba tối, có vết kim loại trên sàn. Thư phòng cuối sáng ấm hơn. Trong một vòng nhìn có nhật ký trên bàn, gấu bông cạnh người chết và huyết ngọc ở song. Qua cửa thấy bóng dừng đúng mép. Cho xem ba vật theo thứ tự tùy ý. Trang nhật ký và dấu ở ngưỡng xác nhận đây là chỗ đưa bà vào trú.

Thừa Phong lo vật tư. Người chơi quay lại cõng bà. Tay bà siết và hơi thở thay đổi theo bước lên bậc. Bóng lộ ở đầu hành lang ngay trước khi Thừa Phong vươn tay. Kéo qua đúng khung cửa trong khoảng 3 giây. Camera giữ hướng của người chơi cho tới lúc tay giật. Sau khi vào, nghe tiếng chân dừng bên ngoài và một câu xác nhận bà đã qua. Cho người chơi tự nhìn ra phía có tiếng người dưới tầng trước khi mở bước tiếp.

### 9. Ngày ba, cứu Ấu Bình bằng hai đường

**Chia sân khấu.** Song thư phòng nhìn xuống cửa sổ tầng dưới. Bàn viết có dây rèm và chỗ bện. Ngưỡng ở đầu kia, nhìn thấy đoạn hành lang ngoài cửa. Người thật gọi từ tầng dưới. Giọng thứ hai bắt chước ngay bên ngưỡng rồi gõ nhịp đảo. Người chơi có thể tới cửa sổ, nhìn khe hoặc đứng giữa phòng đổi hướng nghe.

```text
THƯ PHÒNG
Ngưỡng · huyết ngọc giữ mép  ──  Chỗ bà và bàn nước  ──  Bàn viết · song cửa
Giọng giả ngay bên ngoài        Thừa Phong chờ         Tín hiệu thật từ tầng dưới
Đón người đã nhận tín hiệu                            Gõ · thả sổ · giữ dây
```

**Quy tắc gõ.** E ở song mở hai nút Ngắn và Dài. Phím 1 và 2 dùng cùng thao tác. Ai tới song cũng có thể thử. Người từng xem chuông có ghi chú, người nhớ bằng tai tự gõ được. Sau hai ngắn và một dài, có tiếng thật đáp theo đúng nhịp và một vùng sáng lung lay sát cửa sổ tầng dưới. Lời hẹn ở phòng ăn rút phản hồi khoảng 2 giây. Nếu chưa hẹn, Ấu Bình cần thêm một nhịp để nhận ra người ở trên. Một lần gõ sai cho sửa. Sau hai lần sai, giọng giả tiến sát ngưỡng, cô thật lùi khỏi tầm gọi và tuyến hai người tiếp tục. Giữ nút chỉ phát một nhịp cho mỗi lần nhấc và bấm lại.

| Sau khi xác nhận nguồn đáp | Thao tác và mốc dựng | Hệ quả |
| --- | --- | --- |
| **Dẫn lên bằng chỉ đỏ** | Có chỉ thì bện bất kỳ lúc nào ở bàn viết. Thả sổ khi cô đã đáp. Dây căng trong 1–2 giây. Bàn tay ở song tầng dưới nắm được sổ. Người chơi **Giữ đầu dây** cho tới khi Ấu Bình tìm được hướng thang, rồi thấy Thừa Phong đỡ cô qua ngưỡng | Cô vào trú và đi nhẹ được tới cổng. Sợi dài ở G còn lại làm vật của kết |
| **Đón ở ngưỡng thư phòng** | Đặt đèn thấp ở cửa để cô tìm đúng đầu thang. 4–6 giây sau nghe tiếng bước và nhịp gõ trên tay vịn. Chọn **Đón tay Ấu Bình** khi thấy tay cầm thìa đi qua vạch. Tay giả bám sàn nhưng dừng ngoài vạch. Nếu vội đưa tay theo giọng, có một lần rụt lại và thử khi thấy người | Cứu được cô dù thiếu chỉ dài. Tiếng chạy ở hành lang để lại dấu cho cuộc săn ngày năm. Cô mang sợi buộc cán thìa |
| **Khép cửa** | Chọn **Giữ cửa đóng** cạnh Thừa Phong sau khi nghe nguồn gọi. Anh gọi lại một lần về phía thấp. Tiếng chạy đi xa, rồi cửa dưới nhà sập | Hai người tiếp tục chăm bà. Ghế trống trên xe trả lời cho quyết định ở lại |

Tại đường dây, tay bám song xuất hiện dưới thanh ngang. Ở đường đón cửa, tay cầm thìa đi vào vùng ấm, còn móng tay giả ra tới mép vùng lạnh. Giữ tín hiệu thật tối thiểu 4 giây. Sau đó giữ dấu ướt, thìa hoặc đầu dây ở tầm nhìn cho tới khi người chơi đón hoặc chọn khép cửa. Lời xác nhận đến từ chính vị trí người đáp. Ở cả hai đường, Ấu Bình đi đoạn nhìn thấy được từ chiếu nghỉ đến cửa, rồi vào trú. Chuyển sang ngày bốn khi đã cứu, chọn thôi hoặc để mất tín hiệu, sau đó kết thúc buổi canh tại chỗ ngồi. Từ cửa sổ có thể đi tới ngưỡng trong lúc các tiếng đáp tiếp diễn.

### 10. Ngày bốn, cốc nước và chuẩn bị lối thoát

**Bố trí.** Dời vị trí đứng để lấy cốc về đầu bàn phía song. Từ đó đi vài bước mới tới được cạnh giường. Ánh lạnh thấp ở ngưỡng làm ngón tay ngoài cửa đọc được. Ánh ấm ở giường giữ tay thật và mực nước trong tầm mắt. Khi quay qua lại, thao tác trao cốc bám theo người hoặc bàn tay đang thấy.

**Nhịp cốc nước.** Ca chăm 120 giây từ lần bà gõ gọi khi sang ngày bốn. Lúc nhấc cốc, một tiếng dài ở ngoài cửa dẫn hai tiếng ngắn và một bàn tay xuất hiện sát sàn. Trong khoảng 1 giây sau lúc lấy nước, tay bà gõ thật cạnh giường. Người theo dõi bà có thể đến cho uống ngay dựa trên hình. Đổ qua ngưỡng làm cốc nghiêng, nước tràn và còn một ngụm. Cơ hội quay lại tối đa 18 giây, lấy mốc sớm hơn giữa hạn cũ và hạn mới. Lời Thừa Phong báo hướng trong khi giọng giả ngừng. Nếu có Ấu Bình, cô nhìn về giường ngay lúc nghe nhịp thật và đứng bên bà.

**Chuẩn bị khi bà đã uống.** Hai vật ở hai đầu phòng gợi hai việc khác nhau. Khi chỉ có Thừa Phong, người chơi giao được một việc. Có Ấu Bình thì giao cô việc còn lại. Việc giao có thể đổi tới lúc ngồi canh. Đạo cụ nằm bên người đã nhận việc để xác nhận.

| Việc | Hình ảnh xác nhận | Lợi thế |
| --- | --- | --- |
| **Cài nêm cửa thư phòng** | Đồng đội thử chèn thanh gỗ dưới khuôn cửa rồi cầm nó chờ lúc tháo ngọc | Bóng bị giữ thêm **2,5 giây**. Nghe gỗ nứt thì biết nó đã qua |
| **Mang đèn ra trụ cổng** | Đồng đội nhấc đèn dầu và sẽ đặt ở hốc trụ hướng ra đường | Xe thật thấy đèn và tới trước |
| **Ngồi canh** | Đồng đội ở chỗ đã chọn. Hơi thở bà đã đều, tiếng mưa dịu đi | Chốt việc chuẩn bị rồi sang ngày năm. Có thể đi tiếp ngay với đồ đang có |

Sự hiện diện của Ấu Bình được dùng ngay. Khi cô đứng cạnh bà, người chơi thấy ai đang cần giúp. Khi giao đèn hoặc nêm, cô thực hiện một việc có ảnh hưởng tới cuộc chạy. Đổi từ nêm sang đèn làm ảnh hưởng tới một biến cố ở cổng, cho lượt sau một lý do thử lựa chọn khác.

### 11. Ngày năm, đợi dưới ánh ngọc rồi chạy

**Nhịp trước khi tháo.** Còi xa từ sân. Kim loại sát ngưỡng thư phòng. Bà gọi lại gần. Khi người chơi chọn **Cúi xuống nghe bà**, bắt đầu đếm tuổi cảnh và nghe bà dặn đợi bóng cúi. Bà dịch tới mép cửa. Khoảng **5,3–6,7 giây**, đầu bóng hạ dần xuống. Mốc 6,7 giây trùng lúc nĩa chạm sàn và ngọc thôi đung đưa. Nhìn cửa thấy dáng cúi, quay ra song thấy ngọc đứng yên. Cả hai góc đều có phụ đề tiếng kim loại sát sàn. Lúc đó mới hiện **Gỡ huyết ngọc**.

Trước mốc, **Chạm thử ngọc** làm tay rụt và bóng quay nhìn. Khi tháo được ngọc, bóng sẽ bám sớm hơn 2 giây. Thao tác lặp trong quãng rụt tay giữ nguyên giá phải trả. Cho người chơi thấy bóng đổi hướng, nhìn lại ngọc và tiếp tục chọn thời cơ.

**Cuộc chạy.** Bắt đầu **34 giây** tính tới trụ. Thừa Phong chạy trước qua hai chiếu nghỉ. Người cầm nêm dừng một nhịp ở cửa rồi theo, người mang đèn đi trước khi gần sân. Ánh vàng ở các chỗ đã đi ban ngày chỉ hướng về cửa chính. Tiếng bước sau khác nhịp chân người chơi và gần dần theo cự ly. Đồng hồ xuất hiện ở 9 giây cuối.

- Bóng bám theo sau 6,7 giây ở tuyến cơ bản.
- Đón Ấu Bình bằng cầu thang hoặc chạm ngọc sớm khiến nó bám sớm hơn 2 giây tổng cộng.
- Nêm cộng 2,5 giây vào độ trễ thực tế. Tiếng nêm nứt báo ngay lúc lợi thế hết.
- Khi qua vạch ở trụ cổng cùng huyết ngọc, dừng đồng hồ. Bóng đứng lại sau viền đồng, để một vệt tay trên cọc. Gieo hình viền đồng và đèn trụ lúc vào sân để lúc chạy người chơi nhận ra chỗ tới.

**Khoảng thở ở trụ.** Người chơi đứng ở vùng ngoài vạch, có thể nhìn về đường, đợi đồng đội và kiểm tra xe. Âm rượt dừng đột ngột, còn tiếng mưa và một lần cào ở sau lưng. Sau đó hướng sợ đổi từ đang bị đuổi sang đang phân biệt xe.

### 12. Chọn xe từ ngoài cổng và trong khoang

| Thế ở cổng | Tín hiệu ngoài xe | Cách chơi |
| --- | --- | --- |
| **Xe mồi tới trước** | Xe 07 đã đỗ và sáng khoang. Khoảng giây 4 ở trụ, còi khác vọng từ phía đường. Khoảng giây 8 xe thật đến gần, lốp đẩy nước và đèn lướt qua cọc | Đứng đợi và nhìn xe thật tới, hoặc thử bước lên chiếc đang chờ. Nếu còn ở ngoài khi xe thật vào điểm đón, xe mồi trượt vào sương phía nhà |
| **Xe thật tới trước nhờ đèn** | Đồng đội dựng đèn ở trụ. Xe tới từ phía đường khoảng giây 3–4, làm nước tạt và phản sáng chuyển động. Sau đó một cặp đèn đứng im phía nhà | Kiểm tra xe vừa tới, nhìn lại phía nhà hoặc đợi đồng đội. Hướng đường và phản sáng cho biết xe nào đang ở điểm đón |

Dùng một vị trí bước lên xe có thể tương tác tại một thời điểm. Cặp đèn ở xa, đầu xe và vệt nước đủ cho thấy hiện tượng còn lại. Khi đang ngồi trên xe mồi, xe thật đi ngang tầm kính hoặc đứng phía đường. Khi đã xuống, trở về đúng trụ và tiếp tục theo thế ngoài cổng đang diễn ra.

**Dấu để tự nghi.** Động cơ xe mồi có tiếng nhưng mặt nước dưới bánh phẳng. Nhìn kính thấy một luồng đèn khác dịch qua dù xe mình đứng. Gương trong khoang bắt chiếc khuyên ghế sau trước khi thấy trọn mặt. Tiếng ghế kêu, Vũ Ngưng nhắc chuyện để đèn rồi ghế lún. Người nhìn phía trước thấy dấu qua gương. Người ngoảnh lại thấy chiếc khuyên ngay trong ghế. Giữ dấu ít nhất tới lúc cửa bắt đầu khóa.

**Lẫy và cửa.** **Xuống xe** khả dụng khi lá cửa đã hết chuyển động. Sau khi hai dấu trong khoang đã xuất hiện, dành ít nhất 4 giây trước khi lẫy bắt đầu khóa. Lẫy chạy thêm khoảng 1 giây với tiếng kim loại đặt ngay ở tay nắm. Khi lẫy gài hết, kết giả chốt. Biểu hiện xe thật ngoài kính dùng luồng đèn nếu còi đã vang trước lúc người chơi lên. Nếu bước lên xe thật rồi xuống xem lại, xe chờ ở điểm đón để người chơi quay lại.

| Mốc từ lúc bước lên xe mồi | Điều vừa khác đi | Đầu vào khả dụng |
| --- | --- | --- |
| Khoảng 0–1,2 giây | Đổi tiếng mưa giữa ngoài và trong. Cánh cửa hoàn tất chuyển động, Thừa Phong thở ra | Xoay nhìn. Xuống ngay khi cửa đứng yên |
| Khoảng 2–4 giây | Đèn từ đường lướt qua kính. Trong gương thấy khuyên và tựa ghế vừa lún. Tiếng gọi đến từ phía sau | Tự quay lại, nhìn kính hay xuống. Cả hai dấu được giữ đủ để kiểm tra |
| Ít nhất 4 giây sau dấu thứ hai | Lẫy dịch vào và nghe tiếng kim loại ở ngay cửa ra | Xuống cho tới khi lẫy vào hết. Một thao tác đang dùng để xem ghế không xác nhận ở lại |
| Sau khi gài hết | Chuyển sang cảnh Ghế số bảy. Từ cửa kính thấy xe về đúng cổng cũ | Tự nhìn cho đến lúc mất sức. Chọn thử lại sau khi thấy kết quả |

**Ai lên cùng.** Người đã được cứu tới trụ trong tối đa 5 giây sau Thu Thủy và Thừa Phong. Có thể đưa tay kéo qua bậc hoặc đứng đợi cô lên. Khi người cuối còn ở ngoài, hiện **Ra hiệu chạy · Ấu Bình còn ở trụ**. Khi đã đủ người, nút đọc **Ra hiệu chạy**. Lúc đó game ghi những người thực sự có mặt. Ở tuyến hai người, Thừa Phong lên rồi có thể ra hiệu ngay. Từ ghế vẫn được quay nhìn cho tới mốc chốt kết.

## Bốn cảnh kết và cơ hội thử lại

| Kết | Điều kiện chốt | Hình và âm | Thao tác sau chốt |
| --- | --- | --- | --- |
| **Hai người trở về** | Xe thật chạy với Thu Thủy và Thừa Phong | Anh đặt nửa vé lên ghế trống. Bóng ngoài kính đi ngược chiều. Miếng ngọc còn ấm | Nhìn nửa vé hoặc chọn xem gần. Về sảnh sau khoảnh khắc đặt vé |
| **Sợi chỉ thứ ba** | Xe thật chạy với đủ ba người | Ba cổ tay giữ sợi ở G hoặc sợi buộc cán thìa. Hai nhịp ngắn, một dài dưới ghế làm mặt nước rung | Giữ chỉ hoặc nhìn xuống. Khi về sảnh, Ấu Bình còn đứng cạnh chậu lửa |
| **Ghế số bảy** | Người chơi ở trong xe mồi lúc lẫy gài hết | Chiếc khuyên, sáu khuôn mặt quay lại, cổng biệt thự dưới kính và lời tài xế mời bảy người xuống | Sau câu tài xế, chọn **Nhớ lại ở trụ cổng** hoặc **Trùng sinh về sân** |
| **Chiếc chuông câm** | Quá hạn một ca chăm và bà tắt thở | Hai tiếng ngắn khàn đi. Chỗ của tiếng dài im lặng, chuông lăn khỏi tay. Tên người chơi bị gạch sau cùng | Giữ tên cuối đủ đọc. Chọn **Nhớ lại ca chăm** hoặc **Trùng sinh về sân** |

Chạm ngọc sớm, giao nước nhầm, chạm nhầm người và gõ sai lần đầu đổi trạng thái tại chỗ và để lại đường sửa. Bị bắt, lỡ ca chăm hoặc để xe mồi khóa là hậu quả đã xảy ra. **Nhớ lại** phục hồi mốc an toàn gần nhất, cùng lựa chọn trước mốc, vật chứng và biến thể của lượt này. **Trùng sinh** về sân và tạo biến thể lượt mới. Nhật ký giữ những kết đã thấy. Các cảnh kết cần đủ thời gian đọc hình ảnh cuối trước khi hiện lựa chọn tiếp.

## Luật thực thi

### Dấu hiệu, hướng nhìn và đồng hồ

- Gắn âm thanh quan trọng vào một nguồn cụ thể. Tiếng sứ ở sàn phòng bà, tiếng đáp một tầng dưới, tiếng nĩa sát đất và lẫy ở cửa khoang. Mỗi nguồn có một dấu nhìn được giữ tới khi người chơi có thể kiểm tra.
- Phụ đề tiếng động nêu nguồn và điều nghe thấy, thí dụ «Từ tầng dưới. Hai tiếng ngắn, một tiếng dài.» Trước khi nhận ra mặt, tên người nói là vị trí giọng. Chế độ giảm chuyển động dùng độ sáng, nhịp vật thể nhẹ và tư thế đọc được. Camera chỉ hướng tới đạo cụ khi người chơi tự chọn xem gần. Nhập hướng mới trả góc nhìn ngay.
- E dùng vật đang nhìn hoặc hành động được chọn. Q hiện cho phương án thứ hai phù hợp tại cùng vị trí. Các nút gõ mang tên Ngắn và Dài trên cảm ứng. R đưa hướng tới chỗ có dấu. Nếu đứng bối rối khoảng 16 giây trong vùng an toàn, cho Thừa Phong nhắc một nơi để xem. J ghi nguồn «tận mắt», «nghe kể» hoặc «đã đối chiếu».
- Tạm dừng, đọc sổ và xem gần trong cảnh cho phép giữ tuổi cảnh và đồng hồ chăm tại cùng mốc. Khi bị đuổi, đóng sổ và xem gần, giữ tín hiệu đường chạy tại các góc rẽ. Ngày hai, màn dùng lại chuông, ánh đèn và tiếng gõ ở cửa để báo mức chú ý tăng trước lúc cuộc săn bắt đầu.
- Khi thử bằng cốc nước, mốc hết hạn mới là mốc sớm hơn giữa hạn ca chăm và 18 giây kể từ lúc nước đổ. Khi chạy, mốc dừng đồng hồ là qua trụ với ngọc. Thời điểm hai xe xuất hiện rồi gài lẫy thuộc các đồng hồ riêng.

### Điều kiện và trạng thái cần ghi

| Dữ liệu | Ghi khi nào | Dùng ở đâu |
| --- | --- | --- |
| Dấu đã xem và đồ đã nhặt | Khi quan sát đủ dấu hoặc đã cầm vật | Sổ ghi nguồn. Đủ một cặp điều tra và đã chăm bà thì mở công tắc. Chỉ đỏ mở bện |
| Nhịp, lời đã nghe và cách hiểu | Khi lời chính đã truyền đủ ý hoặc có người nhắc lại trực tiếp | Hiển thị ghi chú và chọn lời giải phù hợp tuyến cháo. Thao tác thử gõ lấy nhịp người chơi nhập |
| Các mốc liên quan Ấu Bình | Chạm nhầm, hẹn đúng, nhận tín hiệu thật, đã qua ngưỡng, đã lên xe | Lời hẹn rút phản hồi. Qua ngưỡng hiện cô ở ngày bốn. Mốc lên xe quyết định người trở về |
| Việc chuẩn bị | Chốt phân công khi ngồi canh | 0–2 việc tùy số người. Bóng bắt đầu bám ở 6,7 giây, cộng 2,5 giây nếu có nêm và trừ 2 giây nếu để dấu trên cầu thang hoặc chạm ngọc sớm |
| Biến thể cùng lượt | Tạo ở sân, lưu cùng tiến độ | Đổi bên người thật, mẫu gõ, khoảng dao ở cửa A và thời điểm âm nền. Việc giao đèn quyết định thứ tự xe. Vị trí phía ngoài quyết định góc quan sát |
| Điểm thử lại | Trước bữa tối, trước khi chốt cửa sổ A, trước ca cháo, tại công tắc trước đêm hai, trước ca nước, trước gỡ ngọc và khi tới trụ | Lưu vị trí an toàn, đồ, lựa chọn, cửa và thời gian ca chăm. Mốc gần nhất còn dùng được là điểm nối sau thất bại |

Một người nhận một việc. Vai trò nêm và đèn chỉ có tối đa một người phụ trách mỗi việc. Khi đã giao đèn, người nhận đặt tại trụ trong vòng 2 giây kể từ lúc người chơi tới đó. Thời điểm xe thật tới trước tính từ lúc người chơi qua vạch. Ấu Bình đến trụ trong tối đa 5 giây nếu đã được cứu. Chờ hoặc tự kéo cô lên đều đưa tới cùng trạng thái có mặt.

Sự kiện bát vỡ có hai phần để lưu. Trước khi xảy ra, có thể dựng lại từ đầu. Khi đã thấy hiện trường, dựng luôn người, bát và ánh đèn tại vị trí hậu quả. Tải lúc đang giữ nhịp gõ phục hồi mốc đứng ở song trước khi gửi, với số cơ hội sai đã dùng. Tải trong hoặc sau khi chốt kết phục hồi trạng thái đã chốt và hiện đúng lựa chọn tiếp. Việc xác nhận kết, mốc gần nhất và thời điểm được chọn thử lại đi cùng dữ liệu của lần thất bại.

Tiếp tục giữa ca chăm giữ thời gian đã dùng ở lần lưu gần nhất. Ghi tiến độ lúc có thao tác, lúc tạm dừng hoặc khi rời trang. Chọn **Nhớ lại ca chăm** sau thất bại là hành động chủ động đưa về đầu ca. Mỗi mốc thử lại chỉ cần lưu dữ liệu dựng lại cảnh, còn âm đang phát và vật thể đang chuyển động được tạo lại khi mở cảnh.

Khi có mốc lưu cũ với chỉ đã bện và Ấu Bình đã lên thư phòng, đọc đó là tuyến cứu bằng dây. Mốc cũ trước cuộc chạy mặc định chưa giao nêm và đèn. Mốc chờ xe cũ tương ứng với thế xe mồi tới trước hoặc đã bước xuống nếu người chơi đang ở trụ sau xe mồi. Nhật ký kết dùng bốn khóa `normal`, `hidden`, `bad`, `false`. Thử lại lấy cùng biến thể. Trùng sinh tạo biến thể mới sau khi dựng lại người và đạo cụ ở sân.

### Vị trí thử cảnh trên mặt bằng

Tọa độ dùng theo trục hiện tại trong mã. Tầng ba có `level = 2`, tầng trệt và sân có `level = 0`. Các điểm đứng dưới đây đã đi được với va chạm tĩnh của mặt bằng hiện tại. Khi dựng đạo cụ và nhân vật, giữ lối từ bình tới giường và từ song tới ngưỡng đủ rộng cho người chơi quay lại.

| Điểm đứng thử | Tầng | x | z | Yêu cầu góc nhìn |
| --- | --- | --- | --- | --- |
| Lấy nước ở đầu bàn phía song | Ba | 3,85 | 7,15 | Thấy bình, ngoài tầm trao cốc cho bà tại vị trí này |
| Trao cốc cạnh giường | Ba | 4,13 | 4,66 | Thấy bàn tay thật và mực nước còn lại |
| Gõ và giữ dây ở song | Ba | 4,24 | 8,42 | Thấy bậu và đường nhìn xuống tầng dưới khi hạ mắt nhẹ |
| Đón người ở ngưỡng | Ba | 4,68 | 3,42 | Thấy cả mép sàn và tay đi qua khuôn cửa. Đồng đội đứng lệch khỏi giữa |
| Đứng lại ở trụ | Sân | 0 | 22,15 | Sau lưng là vạch giữ bóng, phía trước là đường xe tới và bậc xe |

Giới hạn vùng tương tác nhận cốc về phía song với `z ≥ 6,85`. Kiểm tra cả các góc xiên ở mép vùng. Khi đã cầm nước, thao tác trao cốc chỉ hiện ở chỗ nhìn đúng người hoặc tay ngoài ngưỡng. Một lượt xoay tại đầu bàn sẽ cho biết hai nguồn tiếng. Người chơi vẫn phải tự đi vài bước để đưa cốc.

## Thứ tự triển khai

| Bước | Phần giao | Điểm nối trong dự án | Mốc để nghiệm thu từng bước |
| --- | --- | --- | --- |
| 1 | Giữ lời để đèn và câu bà nhắc ở cả hai tuyến cháo. Phản ứng cửa A đọc được bằng hình | [story.ts](../frontend/src/estate/story.ts), [distress.ts](../frontend/src/estate/distress.ts), [crew.ts](../frontend/src/estate/crew.ts), [journal.ts](../frontend/src/estate/journal.ts) | Chạy sớm, đi chậm, đi vòng và quay lưng. Cả hai lời chính đều tới được người chơi hoặc có thể đọc, nghe lại ngay trong không gian chơi |
| 2 | Cặp điều tra thay thế, nhánh gặp hai Ấu Bình và mốc tự tắt đèn | [branches.ts](../frontend/src/estate/branches.ts), [apparitions.ts](../frontend/src/estate/apparitions.ts), [story.ts](../frontend/src/estate/story.ts) | Đi đủ cả hai tuyến. Quay lại khám phá trước lúc tắt. Cảnh gương chỉ lên khi diễn viên đã vào chỗ, còn cách xác nhận sau khi chạm nhầm |
| 3 | Gõ theo trí nhớ, hai đường cứu, cốc nước giữa hai nguồn gọi, giao nêm và đèn | [refuge-stage.ts](../frontend/src/estate/refuge-stage.ts), [layout.ts](../frontend/src/estate/layout.ts), [people.ts](../frontend/src/estate/people.ts), [scene.ts](../frontend/src/estate/scene.ts) | Đi từ song sang cửa và từ bình nước sang giường qua va chạm thật. Thấy tay đúng chỗ, đúng thời gian và đúng hậu quả |
| 4 | Giá của việc chạm ngọc, dừng chạy ở trụ, hai thứ tự xe và kết theo người trên xe | [finale.ts](../frontend/src/estate/finale.ts), [ride.ts](../frontend/src/estate/ride.ts), [garden.ts](../frontend/src/estate/garden.ts), [sound.ts](../frontend/src/estate/sound.ts) | Tới được xe thật trong cả hai thế. Nhìn ra dấu trong khoang khi tắt âm. Thử lẫy, xuống và lên lại theo trạng thái thực |
| 5 | Thử lại, về sảnh, lượt thử đầu và lượt đổi lựa chọn | [story.ts](../frontend/src/estate/story.ts), [estate.test.mjs](../frontend/test/estate.test.mjs), [branches.test.mjs](../frontend/test/branches.test.mjs) | Mỗi kết ghi một lần. Tải giữa cảnh kết và sau khi về sảnh. Mốc thử lại phục hồi đúng lựa chọn, biến thể, người đã cứu và vị trí an toàn |

Đặt mốc diễn cạnh nơi mô phỏng sự kiện để trạng thái, âm thanh, hình và thao tác dùng chung. Dựng trước các đạo cụ mang ý nghĩa quyết định gồm khuyên, bàn tay ở song, mực nước, nêm, đèn và lẫy. Xe tương tác dùng khoang đầy đủ. Xe ở xa dùng đầu đèn, bóng và phản sáng để giữ tốc độ. Thử đọc khung hình từ các vị trí bình thường của người chơi trước khi chỉnh thêm máy quay. Dùng đoạn thu đang có khi lời khớp, câu mới ngắn và thu qua quy trình lồng tiếng của dự án.

## Nghiệm thu theo trải nghiệm

| Lượt thử | Điều phải chứng minh |
| --- | --- |
| Đi thẳng, chạy sớm, đứng lại nghe, tới muộn sau tiếng hét | Đều tìm được phòng bà. Người chơi chỉ được bát hoặc Vũ Ngưng và giải thích vì sao chọn khăn hay đỡ cô. Câu để đèn còn cách nghe hoặc đọc lại |
| Cháo bò và cháo trắng, mỗi cách đi qua một cặp điều tra khác | Hai cặp mở đêm hai độc lập sau khi chăm bà. Cả hai tuyến có dữ kiện để hiểu lời bà trong thư phòng. Quay lại G lần hai là một đường điều tra có thể tự chọn |
| Nhớ nhịp dù chưa bấm chuông, có hoặc thiếu chỉ, từng nắm nhầm tay | Thử được nhịp bằng trí nhớ. Có chỉ dẫn được qua đường dây. Thiếu chỉ đón được ở ngưỡng. Sai một lần còn đường sửa. Khép cửa vẫn đi tới kết thường |
| Tắt âm trên màn hình dọc | Đọc được bát, dấu gương, nhịp tay thật, bàn tay ở ngưỡng, dáng cúi hoặc ngọc dừng. Có thời gian xoay và bấm trước lẫy |
| Chỉ đi cùng Thừa Phong, thử nêm rồi thử đèn | Lượt nêm có thêm 2,5 giây trước khi bóng bám và nghe tiếng nêm nứt đúng lúc. Lượt đèn thấy xe thật nhận hiệu và tới trước. Hai việc thay đổi hai phần khác nhau |
| Tới cổng sớm, đợi ngoài, lên mồi rồi xuống, lên thật rồi bước xuống xem lại | Trụ cho đứng quan sát. Hai thế xe đều dẫn tới lựa chọn thật. Kết chốt ở lẫy hoặc lúc ra hiệu xe thật |
| Đã cứu Ấu Bình, chờ cô ở một lượt và ra hiệu sớm ở lượt khác | Biết trước ai còn ở ngoài. Kết phản ánh đúng người ngồi trên xe. Hai tuyến cứu đều có sợi chỉ hữu hình cho cảnh kết |
| Hỏng lúc thử cửa, cầm nước, chạy hoặc nghe tài xế trên xe mồi | Thấy nguyên nhân tại chỗ. Thử lại tái hiện đúng lựa chọn và thế trước nguy hiểm. Có đường trùng sinh với một lượt mới |

Thử với 5 người chơi lần đầu, gồm ít nhất 2 người dùng cảm ứng hoặc tắt âm. Ghi số lần bấm R trước khi tìm phòng bà, số chuyến qua lại bếp và G, dấu họ dùng để tìm đúng người ở thư phòng và dấu đầu tiên làm họ nghi chiếc xe. Mục tiêu là ít nhất 4/5 người tự tới được phòng bà và nói được nguồn của một tiếng gõ ở ngày ba hoặc bốn. Hỏi họ ở cổng trước khi kể đáp án. Nếu câu trả lời chỉ nhắc nút bấm, xem lại vị trí dấu, thời gian quan sát và phản ứng của căn phòng.

Ở lượt thứ hai, yêu cầu cùng người chơi đổi một lựa chọn ở ngày ba hoặc bốn. Họ cần chỉ được ít nhất một việc thật sự khác khi chạy hoặc tới cổng. So hai lượt bằng đường cứu, người mang đạo cụ, lúc bóng bám và thứ tự xe. Đây là phép thử biến động có thể giải thích được bằng hành động của người chơi.
