import {element} from '../ui/dom.ts'
import {outcomes,type Ending} from './branches.ts'
import type {Story} from './story.ts'

export function journal(s:Story){
  const book=element('casebook'),sheet=element('casePage'),list=element('caseLines')
  const titles=['Lời dặn trong thư','Những điều đã thấy','Những người trở về']
  let page=0
  function display(index:number){
    page=(index+titles.length)%titles.length
    book.hidden=false
    sheet.textContent=titles[page]
    element('caseNumber').textContent='Huyết Môn I　 /　Ngày '+s.day+'　 /　Lượt '+(s.cycle+1)
    element('caseCounter').textContent=(page+1)+'　/　'+titles.length
    list.replaceChildren()
    function line(title:string,words:string,marked=false){
      const row=document.createElement('div'),label=document.createElement('strong')
      label.textContent=title
      row.append(label,document.createTextNode(words))
      if(marked)row.className='underlined'
      list.append(row)
    }
    const f=s.found
    if(!page){
      line('Việc trước mắt',s.warning||s.intent||'Nắm chặt tay đồng đội.',true)
      line('Gió không thắp đèn. Mưa không đốt nến.','Một ngọn lửa xanh. Hai cái bóng. Đừng để nó cháy tới giây thứ năm.')
      line('Ngày không lên lầu. Đêm không nhắm mắt.','Lời dặn nhắc đến cầu thang sau cửa sắt. Trong phòng A có nước cạnh giường và chậu rửa sau vách.')
      line('Chăm người nằm liệt giường suốt năm ngày','Nghe chuông, để ý hơi thở. Đừng ép bà nuốt thứ bà đã từ chối.')
      line('Lắng nghe',s.branch.sign+' Phòng A có chốt. Gầm giường vừa đủ chỗ cho một người. Trên sàn có vệt nước hình bàn chân.')
    }else if(page===1){
      line('Chiếc chuông',f.has('bell')?'Bà gõ hai tiếng ngắn rồi ngân dài. Tiếng gõ ngược nhịp là của ai?':'Bình nước và chuông ở trên tủ cạnh giường. Sau khi lau mặt, thử mời bà uống nước.',f.has('bell'))
      if(s.day>=2){
        line('Phòng G',f.has('thread')?'Khuyên tai buộc chỉ đỏ. Sợi chỉ đủ dài để thả xuống sân.':'Tìm dấu vết của Vũ Ngưng trước khi quay lại phòng G lúc chạng vạng.',f.has('thread'))
        line('Gương phòng ăn',f.has('cookReal')?'Ấu Bình gọi đúng tên mình. Hai người đã hẹn dùng tiếng gõ.':f.has('cookFalse')?'Cô ấy gọi mình là Thu Lâm. Đã quá muộn để đổi lời hứa.':'Lúc mất điện hãy soi gương trước khi nắm tay ai. Phải tìm cô ấy trước khi khám xong cả kệ giày và tủ lạnh.',f.has('cookReal'))
      }
      if(s.day>=3)line('Dây rèm',f.has('bind')?'Đã thắt nút. Hai ngắn, một dài.':s.canBind?'Đến bàn viết bện sợi chỉ vào dây rèm, rồi thả sổ.':'Sợi dây mục rồi. Cần một sợi chỉ, một nhịp chuông và một người biết đáp lại.',f.has('bind'))
      if(f.has('landing')||s.day===5)line('Tấm vé','Xe số 07 có đèn vàng. Số soi qua gương sẽ lừa mắt mình.',true)
      else if(!s.since('second'))line('Cửa sắt',f.has('key')?'Chiếc chìa vừa khít ổ khóa. Ban ngày người lên lầu phải tự tìm lối trở về.':'Chủ nhà giấu gì trong gót giày ở sảnh?',f.has('key'))
    }else{
      const hints=['Nhớ màu đèn xe đêm mình đến.','Nếu ai đó nghe thấy tiếng gõ…','Không còn tiếng chuông gọi.','Đếm lại số người trên xe.']
      ;(Object.keys(outcomes) as Ending[]).forEach((id,i)=>{
        const item=outcomes[id],seen=s.endings.includes(id)
        line('0'+(i+1)+'　'+(seen?item.title:'Chưa mở'),seen?item.line:hints[i],seen)
      })
    }
    list.scrollTop=0
  }
  return {
    get opened(){return !book.hidden},
    close(){book.hidden=true},
    action(key:string){
      if(key==='KeyJ'){if(book.hidden)display(0);else book.hidden=true;return true}
      if(book.hidden)return false
      if(key==='KeyA'||key==='ArrowLeft')display(page-1)
      if(key==='KeyD'||key==='ArrowRight')display(page+1)
      if(key==='ArrowUp'||key==='ArrowDown')list.scrollBy(0,key==='ArrowDown'?68:-68)
      return true
    }
  }
}
