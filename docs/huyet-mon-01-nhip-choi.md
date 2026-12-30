# Huyết Môn I · Thiết kế nhịp chơi

**Có tiết lộ lời giải và cả bốn kết.** Tài liệu đi từ cánh cửa trên tầng ba Quỷ Xá đến lúc người chơi thực sự trở về hoặc tỉnh lại ở sân. Dựng mỗi biến cố theo thứ tự **dấu hiệu có nguồn → người chơi quan sát và làm thử → căn nhà hoặc đồng đội phản ứng**. Mỗi lần lặp lại một âm thanh hay một đồ vật, đổi ý nghĩa của nó dựa trên điều người chơi đã thấy trước đó.

## Những chỗ làm nhịp cũ bị gãy

| Chỗ gãy | Trải nghiệm của người chơi | Cách dựng trong bản này |
| --- | --- | --- |
| Cửa mở xong kéo góc nhìn vào màn đen | Quyết định bước qua cửa chỉ còn là xác nhận một đoạn chuyển cảnh | Người chơi tự đi trong hành lang đỏ. Qua ngưỡng sâu hơn, then khép sau lưng. Một vệt sáng lạnh chỉ đường ra sân |
| Lấy thịt, nghe hét, nhận ngay lệnh lấy khăn | Có âm thanh nhưng thiếu việc để nhìn, người để đỡ và lý do để chọn | Tiếng bát vỡ dẫn đến tiếng hét. Có Vũ Ngưng co người, cơm đổ, ánh mắt bà và vùng kính còn vệt nước. Có thể đỡ người hoặc lấy khăn trước |
| Xem đủ kệ giày và túi thịt tự đóng các nhánh điều tra | Người đi đúng mục tiêu chính đánh mất cơ hội cứu Ấu Bình trong lúc tưởng mình đang làm tốt | Vật chứng ghi nhận theo bất kỳ thứ tự. Phòng G, gương và chuông còn cho xem tới lúc người chơi tự tắt đèn |
| Một nhịp âm thanh đồng nghĩa thêm một mệnh lệnh | Đi qua lại giữa bếp, cầu thang và phòng A bằng chỉ dẫn hiện sẵn | Bố trí đồ, ánh sáng và hướng âm trước lời nhắc. Có thể đem cháo trắng lên ngay. Sổ ghi nguồn lời kể và dấu đã xem. R chỉ đường khi cần |
| Đến đoạn quyết định thì giữa cảnh tắt màn hoặc camera tự lôi tới chỗ cần xem | Người chơi bị tước đúng lúc muốn kiểm tra cửa, miếng ngọc hoặc người ngồi phía sau | Một dáng cúi và tiếng kim loại thấp báo lúc gỡ ngọc. Cửa xe có lẫy. Gương và ghế sau cùng kể một biến cố từ hai góc. Xe thật cho người chơi tự nhìn hoặc chạm vào đồ vật |

Các điểm vào của luồng chơi nằm ở [Huyết Môn](../frontend/src/lobby/hall.ts), [trạng thái năm ngày](../frontend/src/estate/story.ts) và [luật chăm sóc, điều tra, truy đuổi](../frontend/src/estate/branches.ts).

## Sơ đồ dựng và nhịp căng

```mermaid
flowchart TD
  Gate["Huyết Môn · đọc và tự bước qua"] --> Yard["Sân sáng · cá, lối vào, người đón"]
  Yard --> Cry["Ngày 1 · bát vỡ và tiếng Vũ Ngưng"]
  Cry --> Bed["Đỡ cô hoặc lấy khăn trước · lau mặt cho bà"]
  Bed --> Night["Đêm 1 · phòng A, gió và tiếng trên khe cửa"]
  Night --> Morning["Ngày 2 · cửa chớp, phòng G và dao nĩa"]
  Morning --> Care["Cháo bò rồi cháo trắng, hoặc mang cháo trắng ngay"]
  Morning -. "Tùy chọn" .-> Thread["Khuyên và chỉ đỏ · phòng G"]
  Care --> Explore["Kệ giày và túi thịt · bất kỳ thứ tự"]
  Explore -. "Còn thời gian điều tra" .-> Mirror["Gương phòng ăn · chọn người để tin"]
  Bed -. "Cạnh giường" .-> Bell["Bà gõ hai ngắn, một dài"]
  Explore --> Switch["Người chơi tắt đèn · đêm 2"]
  Switch --> Attic["Qua phòng A · tầng ba · cõng bà lên"]
  Attic --> Signal["Ngày 3 · đưa tin qua cửa sổ thư phòng"]
  Thread --> Signal
  Bell --> Signal
  Mirror --> Signal
  Signal -->|Dây đứt hoặc sai nhịp| Two["Qua đêm với Thừa Phong"]
  Signal -->|Bện dây và gõ đúng| Three["Ấu Bình lần theo sợi chỉ lên"]
  Two --> Water["Ngày 4 · cốc nước và hai nguồn tiếng gõ"]
  Three --> Water
  Bed -. "Quá hạn chăm sóc" .-> Bad["Chiếc chuông câm"]
  Care -. "Quá hạn chăm sóc" .-> Bad
  Water -. "Quá hạn chăm sóc" .-> Bad
  Water --> Run["Ngày 5 · gỡ ngọc rồi chạy qua hai cầu thang"]
  Run --> Decoy["Xe 07 đứng chờ · ánh đèn và còi khác tới gần"]
  Decoy -->|Ở lại khi lẫy khóa| False["Ghế số bảy"]
  Decoy -->|Xuống kịp| Coach["Lên chuyến thật khi xe dừng hẳn"]
  Coach -->|Hai người| Normal["Hai người trở về"]
  Coach -->|Cả ba| Hidden["Sợi chỉ thứ ba"]
  False --> Yard
  Bad --> Yard
```

| Quãng | Nhịp người chơi cần cảm thấy | Mốc tham chiếu cho lượt đầu |
| --- | --- | --- |
| Cửa và sân | Tự quyết định → lạ → yên đến khó chịu | Khoảng 1–2 phút từ lúc đứng trước cửa |
| Ngày 1 | Làm quen → tiếng hét → dành thời gian giúp người → căng khi phải im | Khoảng 5–8 phút |
| Ngày 2 | Hậu quả → điều tra có lựa chọn → tự đưa mình vào bóng tối | Khoảng 6–10 phút |
| Ngày 3 và 4 | Thở → thử liên lạc → hy vọng hoặc mất mát → phép thử ngắn với cốc nước | Khoảng 4–6 phút |
| Ngày 5 và kết | Hiểu dấu hiệu → chạy → tưởng an toàn → tự quyết thêm một lần → hậu âm | Khoảng 3–5 phút |

Đây là nhịp mục tiêu khi có khám phá. Các mốc tính bằng giây bên dưới là thời gian diễn trong game. Pause và sổ tay giữ nguyên đồng hồ ở các cảnh cho phép mở.

## Mặt bằng dùng để kể chuyện

```text
QUỶ XÁ                 hành lang đèn đỏ → khe sáng lạnh
                                 ↓
SÂN BIỆT THỰ           cổng xe ── lối đèn ── hiên ── cửa chính
                                 │
TẦNG TRỆT          hồ cá ngoài sân    sảnh và kệ giày
                              bếp ← cầu thang → phòng ăn và gương
                                         │
TẦNG HAI                    chiếu nghỉ · công tắc · cửa sắt đi lên
                     phòng bà ─ hành lang ─ phòng A → B → … → G → cửa chớp
                                         │
TẦNG BA                      hành lang xác và cánh cửa thư phòng
                        bàn nước / chỗ bà nằm ─ bàn viết ─ song cửa / huyết ngọc
```

Cho người chơi đi qua cầu thang và cửa phòng A khi trời còn sáng để lúc tối họ nhớ bằng hình dáng. Đường chạy cuối đi qua đúng không gian đã học. Ánh vàng loang ở chiếu nghỉ và cửa chính dẫn về phía sân. Tiếng còi chỉ có ích nếu người chơi biết trước phía nào là cổng.

## Dựng theo cảnh

### 1. Tay nắm Huyết Môn và hành lang đỏ

Chữ «chăm sóc người già liệt giường trong năm ngày» nằm trên cửa để người chơi tự đọc rồi chọn mở. Lá cửa hé theo tiếng gỗ và đồng. Người chơi còn tự nhìn, tiến hay lùi trên chiếu nghỉ. Bấm E có thể hỗ trợ bước tới, phím di chuyển trả quyền điều khiển trực tiếp. Trên hành lang, nhịp chân chuyển từ gỗ sang đá và tiếng sảnh lùi dần. Cửa chỉ khép sau khi người chơi đã qua cả hai lá. Nhìn lại lúc đó thấy chính cánh cửa vừa đi qua đang khép. Một khe sáng lạnh ở cuối đường dẫn tới sân, chuyển đen ngắn sau khi người chơi tới tận khe. [Hành lang và ánh sáng](../frontend/src/lobby/threshold.ts)

![Vệt sáng cuối hành lang đỏ sau khi Huyết Môn khép](huyet-mon-01-nhip-choi/huyet-mon.jpg)

### 2. Sân ban ngày và lần đi qua nhà đầu tiên

Đặt cá còn bơi, cỏ được chăm và người đứng đợi trước hiên trên cùng trục nhìn. Cho người chơi rẽ qua hồ, nhìn mặt tiền hoặc đứng nghe Thừa Phong trước khi nhận việc. Trong nhà, lượt đi đầu ghi nhớ ba điểm quay lại là cửa chính sát kệ giày, bếp ở bên kia cầu thang và phòng bà đối diện phòng A. Lời cấm tầng ba phát ở lần xuống bếp. Đây cũng là nơi để người chơi nhìn ổ khóa, tìm chìa ở gót giày hoặc ghi nhận cấm lên lầu và tiếp tục chăm bà. Hành lang lặp là một sai lệch có thể lần ngược bằng hai dấu sáp. Nó thưởng mảnh vé cùng ký ức về chuyến 07.

### 3. Bữa tối và tiếng hét của Vũ Ngưng

Vũ Ngưng có bát trong tay và chủ động đi ca của mình. Sau nhịp chuẩn bị bữa tối, cho tiếng sứ chạm sàn trước tiếng hét khoảng một phần ba giây. Giữ nguồn cao hơn người đang dưới bếp và lệch về bên phòng bà. Thừa Phong phản ứng bằng người và hướng nhìn trước lời nhắc. Ánh ấm ở phía cửa phòng cùng dáng người sống làm đích nhìn từ chiếu nghỉ. Người chạy nhanh có thể bắt được bát đổ. Người tới chậm vẫn thấy bát lật, cơm và hai miếng thịt, Vũ Ngưng co người bên tủ và bà lão nhìn về phía kính. [Đạo cụ và ánh sáng của cảnh](../frontend/src/estate/distress-scene.ts)

| Người chơi chọn | Đáp lại tại chỗ |
| --- | --- |
| Đến chỗ Vũ Ngưng trước | Có thao tác đỡ cô. Tư thế và lời đáp cho biết cô còn sống. Khăn vẫn trên bàn |
| Lấy khăn trước | Được tự vào chăm bà. Vẫn có thể dừng cạnh Vũ Ngưng, xem sàn hoặc nhìn theo bà |
| Lùi khỏi cửa hoặc đi nhầm | Hiện trường, nhân vật và dấu nhìn vẫn còn. Lời nhắc hướng về tầng hai xuất hiện khi người chơi xin chỉ đường hoặc đứng nghĩ đủ lâu |
| Lau mặt và kéo chăn | Chăn dịch về vị trí, Vũ Ngưng bắt đầu kể. «Thịt nhạt» là điều cô nghĩ mình nghe được. Chiếc chuông nằm cạnh bình nước |

Để mắt bà và chiếc khuyên vàng ở lại trong hình lâu hơn tiếng hét. Chúng là thứ người chơi cần nhận lại ngày hai và trên xe. Đồng hồ chăm bà bắt đầu từ bữa tối và tiếp tục khi lấy khăn. Tiếng chuông yếu và tình trạng của bà báo nếu người chơi đã đi quá lâu. Sổ tay tách việc đã tận mắt thấy khỏi lời cô kể.

![Vũ Ngưng, bát vỡ và giường bà từ phía cửa phòng](huyet-mon-01-nhip-choi/vu-ngung.jpg)

### 4. Phòng A và đêm đầu

Chừa một nhịp ở đầu hành lang để người chơi nghe lời Vũ Ngưng nhờ để đèn. Cửa A gần công tắc, cửa G ở cuối dãy. Khi bước vào A, để mưa, vệt trần và lẫy cửa sổ đi trước giọng Thừa Phong. Trong phòng có nước, chậu rửa, chốt và gầm giường. Giữ tương tác với chúng khi có thể đi lại. Khi qua khe cửa, chỉ lộ một đoạn bóng và âm kim loại đi ngang sàn. Điểm đáng sợ là khoảng cách giữa âm và hình đổi vị trí. Đợi nó đi qua để sáng hôm sau đọc lại con đường theo cách khác.

### 5. Phòng G và việc chăm bà ngày hai

Cửa chớp đập từ cuối hành lang. Các mốc nhìn liên tiếp từ chốt cửa tới phòng G, chiếc khuyên rồi tới dao nĩa sạch ngay cạnh bà. Gỡ chỉ trước khi nhận diện hoặc quay lại sau đều hợp lệ. Nếu nhận diện sau khi đã lấy khuyên, vết ở dái tai cung cấp dấu còn lại. Ở bếp, cháo bò cho người chơi kiểm tra lời kể của Vũ Ngưng. Cháo trắng cho người đã nghi ngờ thịt một cách hành động ngay. Bà ăn được cháo trắng và nhịp chăm dịu xuống. Cố ép thịt thêm có hậu quả khi trở lại hành lang. [Các lựa chọn chăm bà và trạng thái G](../frontend/src/estate/story.ts)

### 6. Kệ giày, túi thịt và hai người trong phòng ăn

Đặt kệ giày ở đường về cửa chính và tủ lạnh ở đường xuống bếp để đi qua theo thứ tự nào cũng hợp lý. Mỗi lần đọc vật chứng ngay trong ngày hai được ghi lại. Từ giường bà nghe một tiếng cán thìa. Chỉ lúc người chơi tới phòng ăn và hai vị trí đã sẵn sàng, đèn phòng ăn mới lịm nhẹ. Cho hai gương mặt và khung gương có thể thấy trong một lượt xoay. Nhân vật thật để lại hình và hành động với thìa. Bản sao nhìn người chơi dù mặt gương trống. Người chơi có thể quan sát thêm, gọi nhầm hoặc bỏ qua. Nắm đúng tay ghi nhận lời hẹn gõ cửa. Chọn nhầm làm nguy hiểm tăng và mất lời hẹn cho lượt đó. Cả hai đường tiếp tục cho tới lần tự tắt đèn. [Dấu gương và dàn nhân vật](../frontend/src/estate/apparitions.ts)

### 7. Trở lại G và chủ động tắt đèn

Nha Mạt ở phòng G và cửa chớp lại bung là hai việc cần kiểm chứng. Người chơi có thể xem chỉ đỏ đã tuột xuống mép giường, quay xuống soi gương hoặc trở lại chuông của bà ngay cả khi kệ giày và túi thịt đã xong. Thao tác bên công tắc ghi **Tắt đèn · bắt đầu đêm**. Đây là ngưỡng đóng điều tra ban ngày. Sau khi bấm, tiếng chốt cửa sắt và gió ở đầu kia xuất hiện tách nhịp. Người chơi đã có 14 giây để tự tìm về A theo con đường quen. Trong A, để âm dao từ sát cửa dịch về phía B. Giọng giống Vũ Ngưng và nhịp một dài hai ngắn đến trong đoạn âm còn sát. Chờ kim loại dừng phía B mới rời A.

### 8. Tầng ba và đưa bà qua ngưỡng

Hành lang tầng ba phản chiếu bố cục tầng hai nhưng mỗi phòng là một phát hiện, tới cuối mới đổi chất liệu sang căn sạch. Có thể xem bộ xương với gấu bông, nhật ký và huyết ngọc theo thứ tự do người chơi chọn. Ba dấu cùng giải thích căn phòng trú được và lý do cần quay lại đón bà. Chặng cõng làm bước chân chậm, nghe rõ hơi của bà sát tai. Ở ngưỡng thư phòng, Thừa Phong đưa tay kéo người chơi qua đúng khe cửa. Sau va chạm có một khoảng thở trong căn phòng an toàn. Bức ảnh mở lại câu hỏi vì sao anh đã biết người chơi từ trước.

### 9. Ngày ba và đầu dây

Tiếng Ấu Bình ở tầng dưới kéo người chơi về phía ngưỡng. Câu gọi giữa hai tầng vỡ đi, khiến lựa chọn chuyển sang gửi sổ qua song cửa. Tại bàn viết, chỉ đỏ cho phép gia cố chỗ mục nếu đã có nhịp chuông và lời hẹn. Tại cửa sổ, người chơi có thể chủ động thả qua dây đã sờn hoặc gửi bằng sợi đã bện. Hai ngắn và một dài đưa tới tiếng đáp từ dưới. Dây căng trước câu trả lời. Sau đó một bàn tay bám lên song. Nếu dây đứt, tiếng sổ rơi, lời Ấu Bình và tiếng cửa chính sập cách nhau đủ lâu để người chơi nhận ra điều vừa mất. Một nhịp gõ sai còn một lần thử. Sợi còn lại trên bậu là hình ảnh nối sang ngày bốn. [Mốc âm thanh và đạo cụ thư phòng](../frontend/src/estate/refuge-stage.ts)

### 10. Ngày bốn và cốc nước

Người tới thẳng chỗ bà có thể đỡ uống ngay. Nếu nán lại, nhịp một dài hai ngắn vọng từ cửa và ngón tay hiện sát sàn. Một nhịp đáp sau đó đến từ chỗ bà thật đang nằm. Cảnh song song để người chơi ngoảnh qua lại kiểm tra. Đưa nước nhầm làm cốc nghiêng. Vệt nước trên sàn và mực nước thấp trong cốc cho thấy vẫn còn một ngụm. Người chơi có tối đa 18 giây để quay lại cứu bà. Khi bà uống, để người chơi tự chọn ngồi canh để sang ngày năm. Nếu cứu được Ấu Bình, cho cô đứng cạnh bà và chia phần nước. Sự hiện diện của người được cứu thay đổi căn phòng trước khi thay đổi ending.

### 11. Ngày năm và tháo ngọc

Còi nghe từ sân, tiếng kim loại từ cửa thư phòng. Hai hướng buộc người chơi xem lại căn phòng rồi nghe bà. Giữ góc nhìn tự do trong lúc bà rời chỗ nằm ra sát ngưỡng. Khoảng giây 5,3 đến 6,7, vật ở cửa từ đứng thẳng chuyển sang cúi. Ánh kim của nĩa chạm sàn cùng âm thấp ngay ở ngưỡng. Nếu người chơi đợi lâu, Thừa Phong mới xác nhận lúc gỡ. Gỡ sớm là quyết định nguy hiểm có báo trước và để lại ký ức cho lần tỉnh sau. Gỡ khi âm đã hạ mở cửa thư phòng và bắt đầu 34 giây chạy.

![Dáng cúi và vệt kim loại thấp ở ngưỡng thư phòng](huyet-mon-01-nhip-choi/nguong-thu-phong.jpg)

### 12. Chạy từ tầng ba ra cổng

Thừa Phong chạy trước. Khe cửa, vệt phản sáng ở hai chiếu nghỉ rồi ánh mưa ở sảnh giúp đọc các lần rẽ từ xa. Âm đuổi phát từ vệt bước sau lưng và lớn dần khi khoảng cách thu hẹp. Mốc còn 9 giây mới hiện đồng hồ. Giữ hướng dẫn khi người chạy đứng lại, yêu cầu chỉ đường hoặc dùng điều khiển cảm ứng. Ở cổng có một khoảng lặng đủ để người chơi tự nhìn xe, rồi bước lên vì đó là lối rời biệt thự có thể thấy.

## Bốn cảnh kết

| Cảnh | Các mốc dựng | Quyền của người chơi và hình ảnh cuối |
| --- | --- | --- |
| **Xe mồi · Ghế số bảy** | Cửa đóng và Thừa Phong thở phào. Còi ngoài đường vọng tới khoảng giây 3,8 rồi gần hơn ở 6,45. Ánh ngọc và đèn quét qua kính trước giây 8. Ghế sau kêu và một giọng nhắc chuyện để đèn. Lẫy đóng ở giây 10 | Có thể xoay người, nhìn gương hoặc xuống ngay trong khoảng cửa còn mở. Nếu ở lại, chiếc khuyên và sáu gương mặt lộ ra, cổng biệt thự quay lại. Câu mời bảy người xuống xe chốt cảnh. Giây 28 tỉnh ở sân cùng ký ức về tiếng còi |
| **Xe thật · Hai người trở về** | Xa dần khỏi cổng. Thừa Phong đếm lại hai người, xé vé và đặt một nửa ở ghế trống. Một bóng vụt qua ngoài cửa kính, ngọc đáp bằng nhịp trong tay | Tự nhìn ghế, nghe giấy hoặc chọn xem vé gần. Nửa vé nằm ở đó đến cuối cảnh. Có thể về sảnh sau mốc 14 giây |
| **Xe thật · Sợi chỉ thứ ba** | Ấu Bình đưa sợi chỉ qua ba cổ tay. Sau câu hỏi về người sau lưng cô, sợi chỉ và vũng nước dưới ghế chuyển động theo hai tiếng ngắn, một tiếng dài | Có thể giữ đầu chỉ rồi tự nhìn xuống gầm ghế. Phần chỉ và nước vẫn thấy sau tiếng gõ. Cả ba về bên chậu lửa sau mốc 17 giây |
| **Chiếc chuông câm** | Hai tiếng yếu, khoảng ngưng nơi tiếng thứ ba đáng lẽ phải tới, rồi chuông rơi. Quay về chỗ bà nếu người chơi đang ở nơi khác. Đèn tắt quanh nhóm và từng tên bị gạch trên Huyết Môn | Giữ tên cuối đủ lâu để đọc. Lời lá thư chỉ tới sau khi tên người chơi bị gạch. Hình ảnh cuối là bàn tay đã buông và tên đã mất. Người chơi có thể trùng sinh sau mốc 12,5 giây |

Sau khi xuống xe đầu, đứng lại ngoài cổng nghe xe đó rời đi trước tiếng phanh khác. Chờ xe thật dừng hẳn mới bước lên. [Mốc xe và kết](../frontend/src/estate/finale.ts) · [Bố cục khoang xe](../frontend/src/estate/ride.ts) · [Cánh cửa gạch tên](../frontend/src/estate/last-names.ts)

[Khung hình ba cổ tay ở kết ẩn trên màn hình dọc](huyet-mon-01-nhip-choi/xe-that-chi-do.jpg)

## Đọc được cảnh ở nhiều cách chơi

- Âm thanh quan trọng có một nguồn trong thế giới và một dấu còn lại khi người chơi quay đầu chậm. Tắt âm vẫn đọc được bát vỡ, tay bám song, lẫy cửa, dáng cúi và phụ đề tiếng động.
- Sổ tay ghi lời nói theo người kể và vật chứng theo điều người chơi đã xem. R ưu tiên lối tới mục tiêu cần thiết. Canh lúc đứng lâu mới đưa lời nhắc. Các lối phụ tự lộ khi người chơi đến gần đạo cụ.
- Chế độ giảm chuyển động dùng thay đổi ánh sáng nhẹ, dáng nhân vật và vật thể giữ tại chỗ. Trong xe người chơi có thể xoay nhìn và dừng động tác xem gần bằng đầu vào chủ động.
- Nhịp chăm sóc là 150, 180 và 120 giây cho ngày một, hai và bốn. Đến gần giới hạn có tiếng chuông yếu và thời gian còn lại. Cảnh phụ có thể bỏ qua bằng đường chính. Các mốc lưu cũ giữ tên trạng thái và các vật chứng đã có.

## Kiểm tra cảm nhận

| Lượt chơi thử | Dấu hiệu đạt |
| --- | --- |
| Đứng trong bếp, chạy sớm, đến muộn và quay xuống rồi lên lại sau tiếng hét | Người chơi chỉ được nguồn tiếng hoặc hiện trường. Họ kể được vì sao muốn đỡ Vũ Ngưng hay lấy khăn trước |
| Chơi tắt âm trên điện thoại dọc | Thấy hướng qua bố cục, đọc được tín hiệu, xoay nhìn và bấm đúng thao tác ngay cả khi không nghe hướng âm |
| Xem vật chứng sớm, đảo thứ tự, làm xong cả hai rồi quay lại gương và G | Manh mối đã có được ghi nhận. Cơ hội gặp Ấu Bình và lấy chỉ còn mở tới quyết định tắt đèn |
| Chơi từ đầu mà bỏ qua khóa sắt, chỉ hoặc gương | Hoàn thành được tuyến chính và hiểu vì sao trong thư phòng chỉ còn hai người chờ chuyến về |
| Gõ sai một lượt, sửa, rồi thử lại từ mốc lưu | Nhịp sai có dấu dây tưa, nhịp đúng có âm ở dưới tầng và bàn tay trên song. Mốc lưu phục hồi được tuyến đã chọn |
| Tin nhầm giọng ngày bốn rồi chạy lại chỗ bà | Người chơi giải thích được khác biệt về hướng gõ. Vệt nước và ngụm cuối giải thích cơ hội cứu |
| Nhìn vào cửa, nhìn ra sân, rồi đổi hướng trước khi tháo ngọc | Cả âm thanh lẫn hình đều đủ để đoán thời cơ. Thừa Phong chỉ xác nhận sau khi dấu hiệu đã xảy ra |
| Trên xe đầu nhìn thẳng, quay lưng, hoặc xuống ngay sau tiếng còi | Ba cách đều thấy hoặc nghe dấu hiệu có nguồn. Người chơi nói được thứ gì khiến mình quyết định xuống |
| Lượt về hai người, ba người và bỏ lỡ một ca chăm | Từng kết có hình ảnh ghi nhớ riêng, lựa chọn/tai nạn dẫn tới kết hiện rõ qua vật chứng trước lời tổng kết |

Trong buổi thử lần đầu, hỏi người chơi ba câu. *Bạn đi tìm ai sau tiếng hét? Bạn chọn tin ai trong phòng ăn vì đâu? Trên xe, thứ gì làm bạn muốn xuống?* Nếu câu trả lời chỉ nhắc nút bấm, kiểm tra lại vị trí nguồn âm, góc qua cửa và thời gian giữ hình trước khi thêm lời hướng dẫn.
