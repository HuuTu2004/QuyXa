# Refactor mở đầu Quỷ Xá

Ghi danh hoặc chọn **Bắt đầu** sẽ đưa người chơi về căn hộ. Người chơi đi qua bến xe, chuyến 07 và cổng biệt thự trước khi gõ cửa và vào sảnh. Nếu rời về menu giữa đường, lần bắt đầu tiếp theo đi lại từ căn hộ.

Lá thư đe dọa rằng một thứ mang mặt người chơi sẽ về gõ cửa nếu ghế thứ bảy bỏ trống. Trên xe, Thừa Phong pha trò vì cuống và Ấu Bình kể rằng cô nghe đúng giọng mẹ. Cuộc đối đáp ngắt sau câu “Nhỡ nó thưa.” Khi kính vỡ, lời hô cúi xuống và tiếng Ấu Bình ngoái sang lề đường nối tiếp cú va.

| Cảnh | Người chơi làm gì | Dấu hiệu trong cảnh |
|---|---|---|
| Căn hộ | Ngồi dậy, mở thư, chạy ra cửa | Hai tiếng gõ, một vết rạn, mưa lắng xuống. Kính vỡ sau khoảng lặng. Ánh vàng dưới tay nắm chỉ lối ra. |
| Bến xe | Qua mặt đường ướt tới bậc cửa xe | Xe **07** đỗ trước dãy nhà đóng cửa. Trong tiếng kim loại va khẽ, một bóng người nghiêng đầu rồi giật lùi vào hẻm. Sương sát mặt đường và đèn vàng ở bậc xe dẫn lối. |
| Xe 07 | Nghe vài câu từ hàng ghế, đi tới đầu khoang, cúi khi cần, rồi bẻ lái | Bóng quỷ lướt qua kính bên và tiếng máy lắng xuống. Một bàn tay móc mép kính trước, rồi con quỷ lao vào khoang. Tiếng vỡ bật lên cùng cú va, tiếp theo là khung cửa giật và kính vụn dội qua hai bên khoang. Cú đánh lái hất nó khỏi kính. |
| Biệt thự | Theo lối đá tới hiên và gõ cửa | Dấu giày ướt dừng bên đường. Sau cú gõ, hai tiếng từ căn hộ vọng lại phía sau lưng. Khách đứng ở hiên ngoái đầu, rồi cửa hé sáng ở phía trước. |
| Sảnh | Tự đi lên tầng ba hoặc chọn **Đi tới Huyết Môn** | Lời dặn bên chậu lửa phát khi người chơi chủ động nghe. Đọc nhiệm vụ trên cánh cửa và nhấn **Mở Huyết Môn** khi sẵn sàng. |

Trong căn hộ, thời gian chạy thoát được tính khi đã có quyền điều khiển. Nếu bị bắt, người chơi tỉnh lại trên sofa sau một đoạn tối ngắn. Người chơi có khoảng 2,4 giây để cúi sau cú vỡ kính. Sau cú với, quỷ còn bám trên kính cho đến khi người chơi chọn **Bẻ lái** bằng E, A/D hoặc chạm nút. Sau cú đánh lái, xe phanh và người chơi tự xuống.

## Điểm sửa

- [Điều phối mở đầu](../frontend/src/intro/firstPerson.ts) giữ cửa vào sảnh sau pha gõ cửa. [Mốc trên xe và tiếng gõ](../frontend/src/intro/direction.ts) và [mốc căn hộ](../frontend/src/intro/windowTiming.ts) nối hiệu ứng hình, âm thanh và hành động.
- [Bộ dựng lời thoại](../frontend/scripts/render_dialogue.py) dùng ZeroTTS 0.3.0 và bộ giọng của game. Bản mở đầu đọc lời nguyền chậm và thấp hơn. Các câu hoảng trên xe được chỉnh nhịp mà giữ cao độ giọng. Còi xe và các lượt đáp dựa trên độ dài đoạn thu trong [bảng cue](../frontend/src/audio/intro-vi.json).
- [Căn hộ](../frontend/src/intro/letter.ts), [bến xe](../frontend/src/intro/boarding.ts), [cảnh xe](../frontend/src/intro/bus/stage.ts) và [ngoại cảnh biệt thự](../frontend/src/intro/villa.ts) đặt ánh sáng lên các điểm người chơi cần tìm. [Dãy nhà, sương và bóng trong hẻm](../frontend/src/intro/streetscape.ts) bao quanh bến xe. Cột mốc lặp và [bóng quỷ hai bên đường](../frontend/src/intro/bus/roadside.ts) thuộc chuyến mở đầu.
- [Menu](../frontend/src/main.ts) và [ghi danh](../frontend/src/ui/profile.ts) cùng mở căn hộ. [Sảnh](../frontend/src/lobby/hall.ts) cho đi ngay khi xuất hiện, với lời dặn mở theo thao tác.

## Chơi thử và chỉnh tiếp

- Kiểm tra từ ghi danh và từ tên đã lưu. Thử bấm Q ở căn hộ, trên xe và ở hiên. Sau khi thoát về menu, bắt đầu lại rồi đi đủ tuyến tới sảnh. Thử bị bắt rồi chạy thoát, cả hai kết quả cúi và tự đi qua Huyết Môn.
- Chơi bằng bàn phím và cảm ứng. Thử tắt tiếng hoặc giảm chuyển động. Kiểm tra số 07, vệt sáng ở cửa căn hộ, nút cúi và tay nắm cửa biệt thự trên khung dọc.
- Mời người chưa chơi thử và hỏi họ nhớ dấu hiệu nào tự thấy, khi nào họ ngoái lại, lúc nào đoán được cú hù. Dùng các mốc đó để chỉnh khoảng lặng, độ sáng và khoảng cách tới điểm tương tác.
