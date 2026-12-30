import type {GameScene} from '../scenes.ts'
import {element as $} from './dom.ts'
import {icon} from './icons.ts'
import {actions,back,button,choice,title} from './markup.ts'
import {ranges, type Settings} from './preferences.ts'

export type Panel = 'guide' | 'settings' | 'pause' | 'error' | 'webgl-error'
export const isErrorPanel = (mode: string) => mode === 'error' || mode === 'webgl-error'
const close='<button class="x" data-do="back" aria-label="Đóng">'+icon('close')+'</button>'
const range=(id:keyof typeof ranges,name:string,v:number)=>{
  const [min,max]=ranges[id]
  return '<label class="row">'+name+'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+v+'"><output>'+v+'%</output></label>'
}

function guide(mobile:boolean){
  const keys=mobile?[
    ['Di chuyển','Cần bên trái'],['Nhìn quanh','Vuốt màn hình'],['Tương tác','Chạm một trong các lựa chọn'],['Cúi hoặc đứng lên','Nút bên phải'],['Vật chứng','Chọn Xem gần rồi vuốt'],['Tìm đường','Định hướng']
  ]:[
    ['Di chuyển','W A S D'],['Nhìn quanh','Chuột / Phím mũi tên'],['Chạy','Shift'],
    ['Tương tác • Thao tác phụ','E / Q'],['Cúi hoặc đứng lên','C'],['Xem gần và xoay vật chứng','F và chuột'],['Tìm đường • Nghe lời dặn ở sảnh','R'],['Tạm dừng trong biệt thự','Esc / P']
  ]
  return title('Quỷ Xá　/　Biệt thự đen','Hướng dẫn')+
    '<p>Mở phong thư trên bàn. Chạy ra khỏi căn phòng, lên chuyến xe số 07 và gõ cửa biệt thự đen.</p>'+
    '<div class="rows">'+keys.map(([a,b])=>'<div class="row"><span>'+a+'</span><small>'+b+'</small></div>').join('')+'</div>'+
    '<p>Trong sảnh, lên tầng ba rồi bước qua Huyết Môn. Có thể chọn nghe lời dặn bên chậu lửa trước khi đi. Đến sân, gặp người đội mũ hoa đỏ. Đây là màn chơi đơn. Nhìn theo tay đồng đội và lắng nghe khi họ dừng lại. Nhìn về phía cửa hoặc giường để chọn thao tác. Chọn Định hướng khi lạc đường. J mở sổ tay, A và D lật trang, T đổi mục tiêu ở gần. Chạm nút tương ứng trên điện thoại. Nếu bị bắt, bạn sẽ tỉnh lại ở sân ngày đầu tiên.</p>'+actions(back)
}
function settings(o:Settings){
  return title('Quỷ Xá','Cài đặt')+
    range('volume','Âm lượng tổng',o.volume)+range('dialogue','Lời thoại',o.dialogue)+
    range('ambience','Âm nền',o.ambience)+range('effects','Hiệu ứng',o.effects)+
    range('sensitivity','Độ nhạy',o.sensitivity)+range('brightness','Độ sáng',o.brightness)+
    range('resolution','Độ nét 3D',o.resolution)+
    '<label class="row">Tự chỉnh đồ họa · Mục tiêu 60 FPS<input id="adaptive" type="checkbox" '+(o.adaptive?'checked':'')+'></label>'+
    '<label class="row">Giảm rung và nhấp nháy<input id="reduced" type="checkbox" '+(o.reduced?'checked':'')+'></label>'+
    '<label class="row">Điều khiển cảm ứng<input id="mobile" type="checkbox" '+(o.mobile?'checked':'')+'></label>'+
    actions(button('back','Xong'),button('defaults','Mặc định','plain'))
}
export function panel(mode:Panel,options:Settings,pause?:GameScene['pause']){
  const el=$('panel')
  el.classList.toggle('wide',mode==='guide')
  let html=''
  switch(mode){
    case 'guide':html=guide(options.mobile);break
    case 'settings':html=settings(options);break
    case 'pause':
      if(!pause) return
      html=title('Biệt thự đen',pause.title)+'<p>'+pause.description+'</p>'+
        choice('back','Tiếp tục')+choice('guide','Hướng dẫn')+choice('settings','Cài đặt')+choice('menu',pause.leave)
      break
    case 'error':
      html=title('Quỷ Xá','Không tải được cảnh 3D')+
        '<p role="alert">Hãy quay lại menu và thử mở cảnh một lần nữa.</p>'+actions(button('menu','Về menu'))
      break
    case 'webgl-error':
      html=title('Quỷ Xá','Không mở được đồ họa 3D')+
        '<p role="alert">Trình duyệt không khởi tạo được đồ họa 3D. Hãy bật tăng tốc đồ họa trong Cài đặt → Hệ thống của Chrome, rồi khởi động lại trình duyệt.</p>'+
        actions(button('menu','Về menu'))
      break
  }
  const error=isErrorPanel(mode)
  el.innerHTML=(error?'':close)+html
  $('overlay').hidden=false
  $('overlay').scrollTop=0
  if(error)el.querySelector('button')?.focus()
}
