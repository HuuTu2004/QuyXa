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
      line('Huyết Môn','Chăm sóc người nằm liệt giường suốt năm ngày.')
      if(s.since('dinner'))line('Chủ nhà dặn','Bà thích ăn thịt. Tuyệt đối đừng lên tầng ba.')
      if(s.since('switch'))line('Lá thư','Gió không thắp đèn. Mưa không đốt nến.')
      if(s.since('ascent'))line('Lời thứ hai trong thư','Ngày không lên lầu. Đêm không nhắm mắt.')
      if(s.since('window')&&s.day<3)line('Phòng A','Có chốt cửa, bình nước cạnh giường và chậu rửa sau vách.')
      if(s.branch.attention>20)line('Trong nhà',s.branch.sign)
    }else if(page===1){
      if(f.has('droppedBowl'))line('Bên giường · đã thấy','Bát vỡ. Cơm còn ấm, hai miếng thịt vẫn nguyên.',true)
      if(f.has('vuNgung'))line('Vũ Ngưng · đã thấy','Cô co người cạnh tủ, mắt vẫn dõi về phía giường.',true)
      if(f.has('bedWindow'))line('Song cửa · đã thấy','Bà nhìn một vệt nước trên kính. Ngoài song là khoảng trống.',true)
      if(s.since('window')&&f.has('cloth'))line('Lời Vũ Ngưng · nghe kể','Bà đẩy thịt ra. Cô nghĩ mình nghe được hai chữ “thịt nhạt”.')
      if(f.has('light'))line('Đèn hành lang · lời Vũ Ngưng','“Cứ để đèn sáng cho tôi nhé.” Phòng cô ở cuối dãy.',true)
      if(f.has('bell'))line('Chiếc chuông · đã nghe','Bà gõ hai tiếng ngắn rồi ngân dài.',true)
      else if(s.since('window')&&!s.since('wind'))line('Cạnh giường bà','Chiếc chuông nhỏ nằm bên bình nước.')
      if(s.day>=2){
        if(f.has('beef'))line('Bát cháo bò · đã thử','“Thịt… chưa… chín…” Ấu Bình nói thịt đã chín nhừ.')
        if(f.has('rice'))line('Bát cháo trắng · đã đút','“… người… chưa…” Bà siết cổ tay tôi và nhìn qua vai tôi.',true)
        if(f.has('rack'))line('Kệ ở sảnh · đã xem','Giày nữ còn nguyên đế. Thiếu dấu vết của người đàn ông mà chủ nhà nhắc đến.',true)
        if(f.has('bag'))line('Tủ lạnh · đã xem','Túi không nhãn có những sợi đen mắc trong lớp đá.',true)
        if(f.has('shutter'))line('Cửa chớp · đã xem','Chốt phía trong lại bật trong khi bà Vương vẫn nằm trên giường.',true)
        if(f.has('body'))line('Phòng G · lần thứ hai','Nha Mạt nằm đúng chỗ người đeo khuyên vàng lúc sáng.',true)
        if(f.has('thread'))line('Phòng G · đã nhặt','Khuyên tai buộc chỉ đỏ. Sợi chỉ đủ dài để thả xuống.',true)
        else if(s.canTakeThread)line('Phòng G','Có ánh kim ở mép giường. Đèn hành lang vẫn đang sáng.')
        if(f.has('cookReal'))line('Ấu Bình · lời hẹn','Cô gọi đúng tên mình. Hai người đã hẹn dùng tiếng gõ.',true)
        else if(f.has('cookFalse'))line('Phòng ăn · đã gặp','Bàn tay lạnh gọi mình là Thu Lâm rồi rút đi. Cô cầm thìa vẫn đứng cạnh gương.')
        else if(f.has('mirror'))line('Gương phòng ăn · đã thấy','Chỉ một người hiện trong mặt gương. Cô ấy cầm thìa.',true)
        else if(s.doubles)line('Tầng dưới','Một tiếng thìa chạm bát vọng lên từ phòng ăn.')
      }
      if(s.since('signal')){
        line('Dây rèm',f.has('bind')?'Sợi chỉ đỏ đang giữ chỗ dây bị sờn.':s.canBind?'Bàn viết đủ chỗ bện chỉ đỏ vào đầu dây rèm.':'Dây rèm mục ngay chỗ buộc cuốn sổ.',f.has('bind'))
        if(s.shelter.heardReply)line('Cửa sổ tầng dưới · đã đáp','Ô cửa sáng theo hai tiếng ngắn, một tiếng dài. Tiếng ở ngưỡng gõ theo thứ tự đảo.',true)
        if(s.rescued)line('Ấu Bình · trong thư phòng',s.shelter.rescue==='thread'
          ?'Cô nắm được sổ, lần theo chỉ đỏ rồi qua ngưỡng với Thừa Phong.'
          :'Cô mang theo chiếc thìa buộc chỉ đỏ. Bậc thang còn in dấu chân ướt.',true)
        const wedge=s.shelter.carrier('wedge'),lamp=s.shelter.carrier('lamp')
        if(wedge)line('Nêm cửa',wedge==='binh'?'Ấu Bình giữ thanh nêm.':'Thừa Phong giữ thanh nêm.',true)
        if(lamp)line('Đèn ra trụ',lamp==='binh'?'Ấu Bình mang đèn dầu.':'Thừa Phong mang đèn dầu.',true)
      }
      if(f.has('landing'))line('Tấm vé','Số 07. Tiếng còi lúc xe đưa mình đến vẫn còn văng vẳng.',true)
      else if(f.has('key'))line('Cửa sắt · đã thử','Chiếc chìa vừa khít ổ khóa. Hai dấu sáp in trên răng chìa.',true)
    }else{
      const hints=['Một chỗ ngồi bỏ trống.','Nếu ai đó nghe thấy tiếng gõ…','Không còn tiếng chuông gọi.','Một người vẫn nhớ lời hẹn cũ.']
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
