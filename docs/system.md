# Hệ thống Quỷ Xá

Frontend dùng **TypeScript strict, Three.js và Vite**. Go quản lý các sảnh của biệt thự. Trình duyệt chạy phần mở đầu, hội thoại và chuyển động của nhân vật trong truyện. Người chơi trong cùng sảnh thấy tên, vị trí và hướng nhìn ngang của nhau.

Xem [cách chạy, đóng gói và điều khiển](README.md).

## Luồng chơi và dữ liệu

```mermaid
flowchart TD
  First[Ghi danh lần đầu] --> Story[Căn phòng → Bến xe → Xe số 07]
  Story --> Knock[Gõ cửa biệt thự]
  Knock --> Hall[Sảnh Quỷ Xá]
  Returning[Đã có tên] -->|Bắt đầu| Story
  Hall --> Reception[Phòng khách → Hành lang → Huyết Môn]
  Reception --> Ending[Huyết Môn mở]
  Ending -->|Ở lại Quỷ Xá| Explore[Đi lại tự do trong biệt thự]
  Ending -->|Đi qua cửa| Estate[Sân trước · Ngày 1]
  Estate --> Villa[Chăm bà và điều tra trong năm ngày]
  Villa -->|Bị bắt| Reborn[Ngã xuống và trùng sinh]
  Reborn --> Estate
  Villa -->|Xe 07| Returned[Trở về cùng Thừa Phong]
  Villa -->|Cứu Ấu Bình rồi lên xe 07| Reunited[Ba người trở về]
  Villa -->|Xe 70| FalseEnd[Ghế số bảy]
  Villa -->|Bỏ bê bà| BadEnd[Chiếc chuông câm]
  FalseEnd --> Estate
  BadEnd --> Estate
```

| Phạm vi | Bên giữ trạng thái | Khi rời cảnh |
|---|---|---|
| Tên và cài đặt | [profile.ts](../frontend/src/ui/profile.ts) và [preferences.ts](../frontend/src/ui/preferences.ts) lưu `qx-name`, `qx-options` trong `localStorage` | Giữ trên cùng trình duyệt và origin nếu được phép lưu |
| Mở đầu | [firstPerson.ts](../frontend/src/intro/firstPerson.ts) giữ địa điểm, diễn biến và đồng hồ. Bị bắt ở căn hộ sẽ tỉnh trên sofa | Dọn cả cảnh khi chuyển vào sảnh |
| Người trong biệt thự | [Go](../backend/hub/room.go) cấp sảnh, vị trí xuất hiện, xử lý di chuyển và phát trạng thái | Mất kết nối sẽ giải phóng chỗ. Kết nối lại được cấp chỗ mới |
| Hội thoại và Huyết Môn | [hall.ts](../frontend/src/lobby/hall.ts) giữ trạng thái riêng của người chơi | Chọn **Ở lại Quỷ Xá** để đi lại tự do. Khi đi qua cửa, dỡ sảnh và ngắt kết nối trực tuyến |
| Thử thách năm ngày | [story.ts](../frontend/src/estate/story.ts) giữ cảnh, bằng chứng, vị trí, lượt sống và ký ức | Lưu cục bộ theo tên ở `qx-estate-v1:<tên>`. Bị bắt ghi lượt mới ngay. Xe 07 xóa lượt đã hoàn thành. Kết giả và kết xấu mở lượt mới. Bốn kết lưu riêng ở `qx-estate-v1:<tên>:endings` |

Tên là nhãn hiển thị. Hệ thống hiện chưa có tài khoản hay lưu tiến độ trên máy chủ. Chế độ `file:` chơi một mình, không mở WebSocket. Bản chạy qua HTTP hoặc HTTPS kết nối `/ws` cùng host.

## Cấu trúc frontend

| Điểm sửa | Trách nhiệm |
|---|---|
| [main.ts](../frontend/src/main.ts) | Khởi tạo ứng dụng, chọn cảnh đầu, xử lý menu, tạm dừng và chạy vòng lặp duy nhất |
| [scenes.ts](../frontend/src/scenes.ts) | Khai báo `GameScene`, `SceneContext`, danh sách cảnh và quản lý tải, chuyển, hủy cảnh |
| [core](../frontend/src/core/) | Gom bàn phím, chuột, cảm ứng. Tạo WebGL 2 renderer, quản lý độ phân giải và thu hồi tài nguyên |
| [ui](../frontend/src/ui/) | Ghi danh, tùy chọn, menu, biểu tượng, hiệu ứng nền và CSS dùng chung |
| [graphics](../frontend/src/graphics/) | Dựng hình, ghép mesh tĩnh, texture, vật dụng, nhân vật và sinh vật dùng chung |
| [audio](../frontend/src/audio/) | Web Audio, giải mã và lưu bộ đệm, không gian âm thanh, hiệu ứng và âm nền dùng chung |
| [intro](../frontend/src/intro/) | Kịch bản mở đầu, địa điểm, chuyển động camera, hiệu ứng, phối âm và CSS của phần truyện |
| [lobby](../frontend/src/lobby/) | Biệt thự, khách khác, di chuyển, kết nối Go, hội thoại, giao diện sảnh, đi qua cửa và quay về |
| [estate](../frontend/src/estate/) | Thử thách năm ngày, vật chứng, nhân vật, đuổi bắt, trùng sinh và lưu cục bộ |

Các cảnh dùng chung `core`, `audio` và `graphics`. Ba thư mục này độc lập với diễn biến của từng cảnh. Đặt vật liệu, hiệu ứng và lời thoại riêng trong thư mục cảnh. Chuyển sang mã dùng chung khi nhiều cảnh cần cùng một hành vi. Dùng `import type` cho kiểu dữ liệu để giữ ranh giới tải mã.

### Vòng đời một cảnh

1. [main.ts](../frontend/src/main.ts) nhận lựa chọn, xóa thao tác đang giữ, hiện màn chờ và bật âm thanh từ thao tác của người chơi.
2. `createSceneHost.open` đóng cảnh cũ, gọi `dispose()` và dừng kênh âm thanh của cảnh. Lần đầu vào 3D, trình duyệt tải song song renderer và mô-đun cảnh. Lần sau dùng lại canvas, renderer và AudioContext.
3. Nếu người chơi rời trang trong lúc tải, số phiên chuyển cảnh thay đổi. Kết quả tải cũ và lời gọi `go` cũ bị bỏ qua. Chỉ cảnh còn hiệu lực được khởi tạo với `createScene(context)`.
4. Mỗi khung hình đang chơi, `update(dtSeconds, controls)` nhận thời gian tính bằng **giây**, giới hạn 0,15 giây. `turn` nhận góc quay tương đối theo radian. `use` nhận tương tác và `action` nhận phím hoặc `data-do` riêng.
5. Khi ẩn trang hoặc mở bảng tạm dừng, ứng dụng dừng cập nhật, xóa phím đang giữ, giảm âm và gọi `suspend?.()`. Kết nối sảnh vẫn mở. Khi tiếp tục, mốc thời gian được đặt lại.
6. Cảnh gọi `go(id)` để chuyển hẳn sang cảnh khác. Khi rời về menu hoặc nhận `pagehide`, host đóng cảnh. Mỗi cảnh tự thu hồi DOM, lịch hẹn, kết nối và vật thể của mình. Dùng [disposeTree](../frontend/src/core/screen.ts) cho tài nguyên Three.js thuộc cảnh.

### Chọn cách thêm nội dung

| Nội dung mới | Cách tích hợp |
|---|---|
| Đoạn truyện dùng cùng người chơi và camera | Thêm `Place`, `Phase` theo nhu cầu trong [stage.ts](../frontend/src/intro/stage.ts) và đăng ký trong `places` của [firstPerson.ts](../frontend/src/intro/firstPerson.ts) |
| Sự kiện trong lúc người chơi vẫn ở sảnh | Thêm diễn biến vào [hall.ts](../frontend/src/lobby/hall.ts), dùng lại camera, bộ điều khiển và WebSocket |
| Map có vòng đời, camera hay kết nối riêng | Tạo một `GameScene` và đăng ký trong [scenes.ts](../frontend/src/scenes.ts) |

**Ví dụ thêm một map độc lập.** Tạo `frontend/src/courtyard/scene.ts`. Ví dụ tối thiểu này dựng một khối để kiểm tra camera và trở về sảnh khi nhấn E.

```ts
import * as T from 'three'
import {createViewport, disposeTree} from '../core/screen.ts'
import type {GameScene, SceneContext} from '../scenes.ts'

export function createScene({screen, go}: SceneContext): GameScene {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(66, 1, 0.05, 80)
  const view = createViewport(screen, camera)
  const marker = new T.Mesh(new T.BoxGeometry(), new T.MeshNormalMaterial())
  marker.position.z = -3
  scene.add(marker)

  return {
    update(dt) {
      view.adapt(dt)
      screen.renderer.render(scene, camera)
    },
    turn(yaw, pitch) {
      camera.rotation.y += yaw
      camera.rotation.x += pitch
    },
    use() { go('hall') },
    dispose() { disposeTree(scene) }
  }
}
```

Thêm mục sau vào đối tượng `scenes`. Kiểu `SceneId` tự cập nhật theo khóa của đối tượng.

```ts
courtyard: {
  title: 'Sân trong', touch: 'courtyardTouch', captureMouse: true,
  load: () => import('./courtyard/scene.ts')
}
```

Tạo vùng `<div id="courtyardTouch"></div>` trong [index.html](../frontend/index.html) cho cần cảm ứng. Nếu có giao diện riêng, cảnh hiện nó khi vào và ẩn khi `dispose`. Nhập CSS trong mô-đun cảnh và giới hạn selector theo vùng giao diện. Gọi `go('courtyard')` từ hành động của cảnh dẫn tới sân. Nếu cần bảng tạm dừng, trả thêm `pause` gồm `title`, `description` và `leave`. Giữ một vòng lặp và một renderer cho cả ứng dụng.

## Mở đầu và biệt thự

Phần mở đầu có bốn địa điểm, lần lượt là `letter`, `street`, `bus`, `villa`. Mỗi [Stage](../frontend/src/intro/stage.ts) cung cấp cảnh Three.js, điểm xuất hiện, biên đi lại, đích và hàm cập nhật. [direction.ts](../frontend/src/intro/direction.ts) giữ các mốc thoại, hiệu ứng và né tránh. [windowTiming.ts](../frontend/src/intro/windowTiming.ts) đặt thời điểm đập kính, chạy thoát và bị bắt.

Trong [intro/bus](../frontend/src/intro/bus/), `stage.ts` ghép các phần của xe. Chỉnh khoang khách ở `cabin.ts`, buồng lái ở `cockpit.ts`, ngoại cảnh ở `road.ts` và sinh vật ở `invader.ts`. `geometry.ts` và `materials.ts` giữ các phép dựng hình và vật liệu đặc thù của xe.

### Biệt thự ba tầng

[hall.ts](../frontend/src/lobby/hall.ts) quản lý các bước trong cùng cảnh `hall`. Việc lên tầng, nghe thoại hay xem đoạn kết đều giữ kết nối sảnh. Máy chủ đồng bộ chuyển động trong biệt thự. Mỗi người chơi có thể xem một đoạn thoại khác nhau tại cùng thời điểm.

| Trạng thái | Hành vi | Chuyển tiếp |
|---|---|---|
| `fireside` | Phát lời dặn khi người chơi chủ động nghe ở tầng một | Hết hội thoại hoặc nhấn E để trở lại di chuyển |
| `stairs` | Tự đi qua sảnh và hành lang tới Huyết Môn. E bật hoặc dừng dẫn đường | Tới gần cửa để đọc dòng chữ. R mở lời dặn khi dừng ở tầng một |
| `inscription` | Đọc dòng chữ trên cánh cửa | Nhấn E để mở cửa |
| `opening` | Cửa mở dần, lộ hành lang đèn đỏ | Trả quyền di chuyển khi cửa đã mở |
| `epilogue` | Chiếu nghỉ trước cửa đang mở | Tự đi hoặc bật dẫn bước bằng E. R để ở lại |
| `crossing` | Vị trí cục bộ trong hành lang có thể rời cho tới khi then khép. Khe sáng lạnh dẫn ra cuối đường | `go('estate')` khi người chơi tới khe sáng |
| `explore` | Đi lại trong sảnh, có thể xem lại Huyết Môn | E trở lại lộ trình lên cửa. Menu cho phép rời sảnh |

Lối vào thử thách nằm ở tầng ba của Quỷ Xá. Lượt bắt đầu từ menu đi qua căn hộ và xe 07 trước khi tới sảnh. Khi hoàn thành thử thách, cảnh `returned` khởi tạo sảnh ở bước `explore` với Thừa Phong. Cảnh `reunited` cho Ấu Bình đi cùng cả hai.

- [manor.ts](../frontend/src/lobby/manor.ts), [salon.ts](../frontend/src/lobby/salon.ts) và [blooddoor.ts](../frontend/src/lobby/blooddoor.ts) dựng kiến trúc, khu ghế và Huyết Môn. [hud.ts](../frontend/src/lobby/hud.ts) cập nhật chỉ dẫn, phụ đề và trạng thái đoạn kết.
- [cast.ts](../frontend/src/graphics/cast.ts), [arrivals.ts](../frontend/src/lobby/arrivals.ts) và [keeper.ts](../frontend/src/lobby/keeper.ts) giữ diện mạo, chỗ ngồi và hoạt cảnh cho nhóm nhân vật. [crowd.ts](../frontend/src/lobby/crowd.ts) hiển thị người chơi thật từ danh sách Go.
- [lines.json](../frontend/src/lobby/lines.json) chứa mốc bắt đầu, kết thúc, vai, tên người nói và nội dung. [dialogue.ts](../frontend/src/lobby/dialogue.ts) đồng bộ với `keeper.mp3`, tính độ mở miệng và giữ vị trí phát khi tạm dừng. Lời dặn chủ động kết thúc tại `threshold`. Khi đổi thứ tự câu, kiểm tra mốc này và các chỉ số `cues` dùng cho camera và nhân vật.

Khi thêm một map nhiều người chơi có luật riêng, cần mở rộng phần chọn phòng, trạng thái và xử lý lệnh ở Go. Giao thức hiện tại chỉ mô phỏng di chuyển trong Quỷ Xá.

### Huyết Môn I

[scene.ts](../frontend/src/estate/scene.ts) nhận đầu vào, tính vị trí, cập nhật truyện, hoạt ảnh và giao diện trước khi vẽ. R hiện chỉ dẫn tới điểm có thể đi được gần mục tiêu chính. F dùng [examine.ts](../frontend/src/estate/examine.ts) để xem gần bảy đạo cụ bằng camera riêng. Hành động này dừng đồng hồ và lời đang phát. Các đoạn bị đuổi khóa chế độ xem gần. [Sơ đồ và bảng dựng từng cảnh](huyet-mon-01-nhip-choi.md).

| Thành phần | Cách hoạt động |
|---|---|
| Không gian | [layout.ts](../frontend/src/estate/layout.ts) mô tả ba tầng cách nhau 3,45 m. Hai dốc đi cùng bậc thang. Phòng A–G ở bên phải, mỗi phòng có buồng tắm. Phòng bà đối diện phòng A. Tầng ba vòng lại để nhìn thấy xe ngoài sân. |
| Va chạm | [collision.ts](../frontend/src/core/collision.ts) chặn các mặt tĩnh. [physics.ts](../frontend/src/estate/physics.ts) kiểm tra cửa theo cung bản lề và vị trí người đứng yên. Mỗi bước chuyển động dài tối đa 7,2 cm. Trượt song song khi chạm cạnh. F3 vẽ biên tĩnh. Vật trang trí nhỏ, nhân vật đang chạy theo kịch bản và sinh vật siêu nhiên không mô phỏng vật rắn riêng từng chi tiết. |
| Bối cảnh | [world.ts](../frontend/src/estate/world.ts) chọn vùng cần vẽ, ánh sáng, cửa và nhân vật. [house.ts](../frontend/src/estate/house.ts), [garden.ts](../frontend/src/estate/garden.ts), [foliage.ts](../frontend/src/estate/foliage.ts) và [objects.ts](../frontend/src/estate/objects.ts) dựng nhà, sân vườn và đồ đạc. [heirlooms.ts](../frontend/src/estate/heirlooms.ts) và [tableware.ts](../frontend/src/estate/tableware.ts) tạo vật chứng. |
| Cửa và tư thế | [rooms.ts](../frontend/src/estate/rooms.ts) quản lý thao tác, cửa đóng mở, tiếng gõ và cuộc lục phòng. [posture.ts](../frontend/src/estate/posture.ts) hạ tầm mắt trước khi đưa camera vào gầm giường. Mốc lưu giữ vị trí đứng cạnh đồ đạc và trạng thái cửa, bỏ các tư thế tạm thời. |
| Dấu hiệu trong cảnh | [distress.ts](../frontend/src/estate/distress.ts) dùng chung mốc bát vỡ và vị trí của Vũ Ngưng cho âm thanh, nhân vật và [hiện trường](../frontend/src/estate/distress-scene.ts). [refuge-stage.ts](../frontend/src/estate/refuge-stage.ts) cho thấy tay ở song cửa, nước đổ, ánh kim tại cửa thư phòng và phản sáng trên đường ra cổng. |
| Chạy trốn | Khi đã lấy ngọc, người chơi có 34 giây. Đồng hồ hiện ở 9 giây cuối. Thừa Phong chạy trước ra cổng. Từ giây 6,7, nữ quỷ lần theo vệt di chuyển với độ trễ giảm dần. Tiếng chân và tiếng cào phát theo khoảng cách thật. Nếu nó tới gần dưới 0,57 m hoặc bạn trễ xe, lượt chơi kết thúc. |
| Phân nhánh | [branches.ts](../frontend/src/estate/branches.ts) quản lý chuông, giới hạn chăm sóc, câu đố và mức chú ý. [pursuit.ts](../frontend/src/estate/pursuit.ts) lần theo bước chân về phòng A. [apparitions.ts](../frontend/src/estate/apparitions.ts) dựng các vật chứng và ảo ảnh. |
| Xe và kết thúc | [finale.ts](../frontend/src/estate/finale.ts) dùng chung các mốc thời gian cho truyện, hình ảnh và âm thanh. `onboard` cho phép xuống trước giây 10. `transfer` lưu người còn sống trong lúc chờ xe thật. [ride.ts](../frontend/src/estate/ride.ts) giữ đầu vào nhìn quanh và xem đạo cụ trong khoang. [last-names.ts](../frontend/src/estate/last-names.ts) dựng cảnh gạch tên. [journal.ts](../frontend/src/estate/journal.ts) hiển thị bốn kết đã mở. |
| Tay cầm huyết ngọc | Cùng một mẫu tay và tư thế giữ ngọc được dùng lúc chạy và trong khoang xe. Mẫu có bề mặt liền từ cổ tay tới đầu ngón. Cảnh xe thêm ánh sáng đỏ lên tay và kính. [jade-grip.ts](../frontend/src/estate/jade-grip.ts) · [ride-props.ts](../frontend/src/estate/ride-props.ts) |
| Bị bắt | [death.ts](../frontend/src/core/death.ts) đồng bộ cú ngã, ba lần cắn, mí mắt và [âm thanh](../frontend/src/audio/attack.ts). [collapse.ts](../frontend/src/estate/collapse.ts) kiểm tra hướng trống trước khi kéo camera. [struggle.ts](../frontend/src/estate/struggle.ts) giữ khuỷu và bàn tay bám theo cổ tay. Ở 8,36 giây, nhân vật tự tỉnh lại. Lần được cứu ở ngưỡng thư phòng dùng sự kiện riêng. |

Đối chiếu [luật và bốn kết](huyet-mon-01-phan-nhanh.md) với [kiểm thử phân nhánh](../frontend/test/branches.test.mjs), [thao tác ở cửa và giường](../frontend/test/rooms.test.mjs) và [di chuyển của đồng đội](../frontend/test/crew.test.mjs). Dùng [kiểm thử tự động](../frontend/test/estate.test.mjs) để chạy hai thứ tự điều tra, tám trường hợp tử vong, các mốc thoại, cầu thang, cửa, phòng tắm và vật cản. Xem [kịch bản](huyet-mon-01.md) và [đối chiếu chương](huyet-mon-01-nghien-cuu.md) để phân biệt dữ kiện trong truyện với lựa chọn khi dựng cảnh.

## Đồ họa và âm thanh

[Bộ chọn WebGL 2](../frontend/src/core/renderQuality.ts) yêu cầu trình duyệt ưu tiên GPU hiệu năng cao. Nếu trình duyệt từ chối, [bộ dựng CPU](../frontend/src/graphics/cpu/) dùng WebAssembly để vẽ tam giác 3D có texture và bộ đệm độ sâu, rồi trình bày kết quả lên canvas. Khi cả hai cách tạo đồ họa đều lỗi, game hiện thông báo. [createViewport](../frontend/src/core/screen.ts) đọc mật độ điểm ảnh, kích thước màn hình và thanh **Độ nét 3D**. Mốc 100% giới hạn ở 3.686.400 pixel cho máy tính, 2.359.296 pixel cho thiết bị cảm ứng, 518.400 pixel khi trình duyệt cấp WebGL phần mềm và 230.400 pixel với bộ dựng CPU của game. Mức 150% có thể tăng tổng số pixel lên 2,25 lần. **Tự chỉnh đồ họa · Mục tiêu 60 FPS** bật mặc định. Khi nhiều khung hình vượt ngân sách, game ưu tiên giảm hiệu ứng phụ rồi mới hạ độ nét, và tăng độ nét dần sau khi tốc độ ổn định. WebGL phần mềm dùng [phép tính ánh sáng rút gọn cho hai biệt thự](../frontend/src/graphics/softwareLighting.ts).

Khi bộ dựng CPU xuất cảnh nhỏ hơn cửa sổ, game tăng độ tương phản cục bộ ngay trên khung 3D trước khi trình duyệt phóng lên. Bộ lọc giới hạn màu trong khoảng của các pixel lân cận. Kích thước bộ đệm 3D do chế độ tự chỉnh hoặc thanh độ nét quyết định. HUD và phụ đề được bố cục theo cửa sổ. [Bộ dựng CPU](../frontend/src/graphics/cpu/renderer.ts) · [Bộ lọc Wasm](../frontend/src/graphics/cpu/raster.c)

[Chi tiết nhân vật](ART.md) mô tả các bảng chất liệu. [rig.ts](../frontend/src/graphics/rig.ts) tạo khung xương và nhóm bề mặt. Tay áo, đầu gối và vạt áo nhận ảnh hưởng từ hai xương ở vùng nối. Khi đi bộ, góc hông và gối được tính từ vị trí cổ chân và độ dốc cầu thang. [craft.ts](../frontend/src/graphics/craft.ts) ghép mesh tĩnh theo vật liệu và thuộc tính đỉnh tương thích. Để các bộ phận chuyển động như bản lề và tay chân ở nhóm riêng.

[HorrorSound](../frontend/src/audio/sound.ts) giữ AudioContext và trộn ba kênh **Lời thoại**, **Âm nền** và **Hiệu ứng**. Mỗi kênh có mức âm riêng trong Cài đặt. Khi phát thoại, bộ trộn hạ âm nền rồi đưa lên dần sau câu nói. Kênh thoại lọc tiếng trầm và cân đỉnh âm để tiếng nói rõ hơn trong cảnh nhiều hiệu ứng. [Samples](../frontend/src/audio/samples.ts) tải và giải mã từng tệp, dùng lại bộ đệm trong phiên và làm mượt điểm nối vòng lặp trên một bộ đệm riêng. Phần mở đầu phối âm tại [intro/soundscape.ts](../frontend/src/intro/soundscape.ts) và [foley.ts](../frontend/src/intro/foley.ts). Sảnh có [lobby/soundscape.ts](../frontend/src/lobby/soundscape.ts) riêng. Tiếng bước chân, nhịp tim và tiếng gõ có phần được tạo bằng Web Audio. Tổng hợp âm tại máy giảm dữ liệu truyền cho các hiệu ứng này và cần thời gian xử lý trên thiết bị.

| Thời điểm trên bản web | Mã và âm thanh được tải |
|---|---|
| Mở menu | Giao diện và ảnh nền, chưa tải renderer hay MP3 |
| Bắt đầu | Nạp mẫu môi trường và hiệu ứng của phần mở đầu, cùng `intro-vi` cho lá thư và đoạn đối đáp trên xe |
| Tới biệt thự | Tải gói sảnh, `keeper`, `rain`, `veil` và `wood` |
| Qua cửa | Giải mã `estate-vi` và các hiệu ứng của biệt thự. Khi trở về, lời cuối dùng lại bộ đệm `estate-vi` |

[Vite](../frontend/vite.config.js) đóng gói bản ngoại tuyến thành `Quy-Xa.html`, nhúng JavaScript, CSS, phông chữ, hình ảnh và cả 16 MP3. Khi mở tệp này, các cảnh vẫn tạo và dọn tài nguyên theo cùng vòng đời.

### Kiểm tra độ nét trên máy dựng bằng CPU

Đo 50 khung hình liên tiếp trong Chrome chạy SwiftShader, cửa sổ 1280 × 720 và bản HTML ngoại tuyến. Mốc 100% dựng đủ 1280 × 720, tắt tự giảm độ nét. Cột p95 là thời gian mà 95% khung hình hoàn thành trong khoảng đó hoặc nhanh hơn.

| Vị trí | FPS trung bình | p95 | Khung chậm nhất |
|---|---:|---:|---:|
| Thiếu niên đón khách | 6,8 | 168 ms | 221 ms |
| Đối thoại bên lửa | 8,0 | 175 ms | 182 ms |
| Dòng chữ trên Huyết Môn | 13,0 | 114 ms | 222 ms |

Ở bản trước, khi đứng trước cửa tại cùng kích thước cửa sổ, bộ đệm hình ảnh hạ xuống 588 × 331 và đo được 34 FPS, p95 là 33,5 ms. Bản mới dựng gấp 4,7 lần số điểm ảnh và có thêm nhân vật, ánh sáng và hoạt cảnh. Hai cảnh khác nhau nên số liệu chỉ để tham khảo. Cần đo riêng trên thiết bị có GPU thực. Nếu dùng phần mềm để dựng hình, có thể giảm độ nét trong Cài đặt.

### Hiệu năng bên trong Huyết Môn

Đo riêng trên bản phát triển với Chrome dùng SwiftShader ở 960 × 580, bật điều khiển cảm ứng và tắt tự giảm độ nét. Sau 6 khung hình đầu, mỗi lần đo lấy 28 khoảng thời gian giữa các khung hình. Hai mốc so sánh là trước và sau đợt bổ sung chi tiết sân vườn và nội thất.

| Vị trí | FPS trước → sau | p95 trước → sau | Số lệnh vẽ mỗi khung sau khi chỉnh |
|---|---:|---:|---:|
| Sân, vị trí bắt đầu | 14,74 → 10,12 | 83,3 → 100,1 ms | 196 |
| Hành lang | 9,82 → 12,44 | 116,6 → 100,0 ms | 150 |

Cả 28 khoảng đo trong mỗi lượt đều dài hơn 50 ms. Sân chạy chậm hơn sau khi thêm chi tiết. Đây là kết quả dựng hình bằng CPU trước khi bổ sung chế độ tự chỉnh đồ họa nhắm 60 FPS. Chưa đo trên điện thoại hoặc GPU thực.

### Khi cần thu lại lời thoại

Phần đại sảnh có 15 câu. Bản thoại tiếng Việt dùng [ZeroTTS](https://github.com/zeroweight-ai/ZeroTTS) với sáu giọng có sẵn. Giahuy đọc lời thiếu niên, Quangminh đọc lời người chơi, Tiendat đọc lời người râu quai nón, Huuduc đọc lời người mặc vest, Maichi và Baotrang đọc lời hai nữ hành khách. Trình duyệt phát MP3 đã kết xuất và giữ đồng bộ với phụ đề ngay cả khi người chơi dừng ở cầu thang.

Phần mở đầu, thử thách và cảnh trở về phát từng đoạn từ các tệp thoại tiếng Việt. Nhịp chuông thật và giả trong [sound.ts](../frontend/src/estate/sound.ts) dùng Web Audio. Vị trí giọng nói thay đổi theo góc nhìn và nguồn gọi. [dubbing.ts](../frontend/src/audio/dubbing.ts) chọn khoảng phát trong mỗi tệp MP3, giữ vị trí khi dừng và lấy biên độ để điều khiển miệng. Tên người chơi tự nhập xuất hiện trên thư và phụ đề. Bản lồng tiếng đọc phần cố định của câu. Hướng dẫn thao tác và mô tả tiếng động được giữ bằng chữ.

Các tệp trong [frontend/scripts](../frontend/scripts/) chỉ dùng để tạo hoặc kiểm tra tài nguyên hội thoại. Chơi và build bằng Vite dùng sẵn các tệp đã kết xuất.

1. Chỉnh nội dung, giọng đọc, tốc độ và khoảng nghỉ trong [manor-lines.json](../frontend/scripts/manor-lines.json).
2. Nếu cần tổng hợp lại, chuẩn bị Python với ZeroTTS 0.3.0, NumPy, SciPy, SoundFile, chương trình FFmpeg và bộ mô hình ONNX trên máy. Chạy `python3 frontend/scripts/render_manor.py /duong/dan/ZeroTTS-ONNX` từ thư mục gốc. [Công cụ tạo thoại](../frontend/scripts/render_manor.py) ghi đè cả `src/audio/keeper.mp3` và `src/lobby/lines.json` trong frontend.
3. Chạy `python3 frontend/scripts/render_dialogue.py /duong/dan/ZeroTTS-ONNX` để kết xuất thoại mở đầu và Huyết Môn. Dùng `--append-estate` để thêm những câu Huyết Môn mới và giữ mốc của các câu đã thu. Có thể truyền thêm thư mục lưu WAV tạm. [Kịch bản trích xuất](../frontend/scripts/voice-lines.mjs) · [Công cụ kết xuất](../frontend/scripts/render_dialogue.py).
4. Kiểm tra phụ đề, góc nhìn, khẩu hình và mốc ngắt giữa hai phần thoại. Thử tạm dừng, nghe lại và bỏ qua rồi build lại bản web cùng bản ngoại tuyến.

## Backend Go và sảnh chung

[main.go](../backend/main.go) mặc định nghe tại `127.0.0.1:8080`. Các cờ `-addr`, `-static`, `-room-size` và `-max-connections` điều chỉnh địa chỉ, thư mục bản web, số chỗ mỗi sảnh và tổng số kết nối. Mặc định mỗi sảnh có 16 chỗ theo số điểm xuất hiện trong [hall.json](../backend/hub/hall.json). Kết nối thứ 17 được phân vào sảnh khác. Toàn tiến trình nhận tối đa 4.096 kết nối, bao gồm cả kết nối đang bắt tay.

| Đường dẫn | Chức năng |
|---|---|
| `GET /` | [static.go](../backend/static.go) phục vụ `frontend/dist`. JS và CSS được nén gzip lúc khởi động. Tài nguyên có tên băm trong `/assets/` được lưu đệm dài hạn |
| `GET /healthz` | Trả `ok` khi máy chủ HTTP đáp ứng |
| `GET /api/stats` | Số kết nối, hạn mức, người chơi, sảnh, lần phát trạng thái, kết nối chậm và lượt bị từ chối |
| `GET /ws` | [hub.go](../backend/hub/hub.go) tiếp nhận WebSocket, kiểm tra lời chào và chuyển lệnh cho sảnh |

[room.go](../backend/hub/room.go) quản lý danh sách sảnh còn chỗ. Khóa chung chỉ dùng khi vào hoặc rời sảnh. Mỗi sảnh có khóa và nhịp xử lý riêng, tự dừng khi trống. Mỗi nhịp có thay đổi, Go mã hóa trạng thái vị trí một lần rồi chia sẻ cho các kết nối trong sảnh. Hàng đợi mỗi người có tối đa 8 lệnh vào và 4 bản cập nhật ra. Nếu đầy, máy chủ ngắt kết nối tương ứng.

### Di chuyển và giao thức v1

[hall.json](../backend/hub/hall.json) là nguồn chung cho tốc độ, điểm xuất hiện, kích thước khu ghế, hai cầu thang và biên đi lại. Go nhúng tệp lúc biên dịch, TypeScript nhập tệp khi build. Khi chỉnh sơ đồ, kiểm tra cả [Move](../backend/hub/hall.go) và [advance](../frontend/src/lobby/movement.ts) theo thứ tự trục X rồi Z. Kiểm tra nhân vật đi lên, đi xuống, đi sát lan can và không xuyên khu ghế. Build lại hai phía và khởi động lại Go.

| Chiều | Nội dung |
|---|---|
| Trình duyệt → Go, khi vào | JSON `{"version":1,"name":"Minh Anh"}` trong 5 giây, tối đa 512 byte. Tên tối đa 32 ký tự Unicode |
| Go → trình duyệt | JSON gồm `version`, `room`, `slot`, `capacity` |
| Go → cả sảnh, khi đổi người | Mảng JSON gồm `slot`, `id`, `name`. ID giúp phân biệt người mới vào lại cùng vị trí |
| Trình duyệt → Go, khi di chuyển hoặc quay | 6 byte gồm `seq:uint16`, `dx:int8`, `dz:int8`, `yaw:int16` |
| Go → cả sảnh, khi có thay đổi | 9 byte mỗi người gồm `slot:uint8`, `ack:uint16`, `x:int16`, `z:int16`, `yaw:int16`. Đủ 16 người là 144 byte vị trí |

Gói nhị phân dùng little-endian. Tọa độ tính bằng mm, hướng nhìn ngang từ ±π quy thành ±32767. `seq` bắt đầu từ 1 và quay vòng qua 0. `ack` là lệnh cuối cùng Go đã xử lý. Tọa độ dương lớn nhất của giao thức hiện tại là 32,767 m. Biệt thự đã tới Z = 32,05 m. Khi mở rộng xa hơn, dùng hệ tọa độ cục bộ cho mỗi map hoặc nâng phiên bản giao thức.

Mỗi lệnh ứng với 50 ms. Go giới hạn tốc độ và vị trí, xử lý tối đa hai lệnh mỗi người mỗi 100 ms. Trình duyệt dự đoán chuyển động của mình, đối chiếu xác nhận rồi áp lại lệnh còn chờ. Nhân vật khác được nội suy. Chiều cao trên cầu thang tính từ Z bằng `floorHeight`.

[connection.ts](../frontend/src/lobby/connection.ts) tự thử kết nối lại với khoảng chờ tăng dần và có độ trễ ngẫu nhiên. Khi tồn 40 lệnh chưa xác nhận hoặc bộ đệm gửi vượt 1.024 byte, client đóng kết nối để chặn hàng đợi tăng tiếp. Go gửi ping mỗi 18 giây, chờ pong tối đa 45 giây và giới hạn mỗi lần ghi 4 giây. Rời sảnh sẽ hủy cả kết nối và lịch thử lại.

### Kiểm tra và giới hạn tải

```sh
npm --prefix frontend test
go -C backend vet -buildvcs=false ./...
npm --prefix frontend run test:load -- -clients 4096 -duration 30s
```

[Trình tạo tải](../backend/cmd/loadtest/main.go) dùng WebSocket thật qua loopback. Mỗi kết nối gửi 20 lệnh mỗi giây. Độ trễ tính từ lúc gửi tới khi nhận xác nhận từ Go. Kết quả một lần chạy ngày 29/12/2026 với cấu hình biệt thự ba tầng và khu ghế ở phòng khách như sau.

| Kết nối | Sảnh | Thời gian gửi | Lệnh được xác nhận | Kết nối lỗi | p50 | p95 | p99 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 4.096 | 256 | 30 giây | 2.457.600 / 2.457.600 | 0 | 78 ms | 135 ms | 146 ms |

Trình tạo tải và Go chạy cùng tiến trình. Khi triển khai cần đo thêm qua Internet với TLS, proxy, lưu lượng tải tài nguyên và phiên chơi dài. FPS cần đo riêng trên máy thật. Dữ liệu sảnh nằm trong RAM của từng tiến trình. Nếu chạy nhiều máy chủ, mỗi máy có tập sảnh riêng và người chơi kết nối lại có thể được phân sang máy khác.
