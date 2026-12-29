import type {GameScene} from '../scenes.ts'
import {element as $} from './dom.ts'
import {icon} from './icons.ts'
import {actions,back,button,choice,title} from './markup.ts'
import {ranges, type Settings} from './preferences.ts'

export type Panel = 'guide' | 'settings' | 'pause' | 'error'
const close='<button class="x" data-do="back" aria-label="Đóng">'+icon('close')+'</button>'
const range=(id:keyof typeof ranges,name:string,v:number)=>{
  const [min,max]=ranges[id]
  return '<label class="row">'+name+'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+v+'"><output>'+v+'%</output></label>'
}

function guide(mobile:boolean){
  const keys=mobile?[
    ['Di chuyển','Cần bên trái'],['Nhìn quanh','Vuốt màn hình'],['Tương tác','Chạm nút hành động']
  ]:[
    ['Di chuyển','W A S D'],['Nhìn quanh','Chuột / Phím mũi tên'],['Chạy','Shift'],
    ['Tương tác • Đi theo chỉ dẫn','E'],['Xem lại cuộc trò chuyện','R'],['Bỏ qua mở đầu','Q'],['Menu đại sảnh','Esc / P']
  ]
  return title('Quỷ Xá　/　Biệt thự đen','Hướng dẫn')+
    '<p>Mở phong thư trên bàn. Hãy ra khỏi căn phòng trước khi hết giờ, lên chuyến xe số 07 và tìm đường vào biệt thự đen.</p>'+
    '<div class="rows">'+keys.map(([a,b])=>'<div class="row"><span>'+a+'</span><small>'+b+'</small></div>').join('')+'</div>'+
    '<p>Khi vào biệt thự, bạn có thể để câu chuyện tự diễn ra. Nghe lời người mặc vest bên chậu lửa rồi theo cầu thang gỗ lên tầng ba.</p>'+actions(back)
}
function settings(o:Settings){
  return title('Quỷ Xá','Cài đặt')+
    range('volume','Âm lượng',o.volume)+range('sensitivity','Độ nhạy',o.sensitivity)+range('brightness','Độ sáng',o.brightness)+
    range('resolution','Độ nét 3D',o.resolution)+
    '<label class="row">Tự giảm độ nét khi giật<input id="adaptive" type="checkbox" '+(o.adaptive?'checked':'')+'></label>'+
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
    case 'error':html=title('Quỷ Xá','Không tải được cảnh 3D')+'<p>Kiểm tra kết nối và bật tăng tốc đồ họa trên trình duyệt hỗ trợ WebGL 2.</p>'+actions(button('menu','Quay lại'))
  }
  el.innerHTML=(mode==='error'?'':close)+html
  $('overlay').hidden=false
  $('overlay').scrollTop=0
}
