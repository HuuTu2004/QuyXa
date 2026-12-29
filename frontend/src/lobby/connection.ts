import type {Command, Walker} from './movement.ts'
import type {createCrowd, Member} from './crowd.ts'

interface Room {version:number; room:number; slot:number; capacity:number}
interface Events {
  status(state:'joining'|'retry'|'online',room?:number,count?:number,capacity?:number):void
  spawn(yaw:number):void
}
type PoseHandler=(slot:number,x:number,z:number,yaw:number,ack:number)=>void

// WebSocket v1. JSON only for admission and membership changes. Simulation
// packets are little-endian, matching the Go reader and room snapshot writer.
const recordSize=9
export function encodeCommand(seq:number,{dx,dz,yaw}:Command){
  const data=new DataView(new ArrayBuffer(6))
  data.setUint16(0,seq,true)
  data.setInt8(2,dx)
  data.setInt8(3,dz)
  data.setInt16(4,yaw,true)
  return data.buffer
}

export function readSnapshot(packet:ArrayBuffer,onPose:PoseHandler){
  if(packet.byteLength%recordSize!==0)return
  const data=new DataView(packet)
  for(let i=0;i<data.byteLength;i+=recordSize){
    onPose(data.getUint8(i),data.getInt16(i+3,true)/1000,data.getInt16(i+5,true)/1000,
      data.getInt16(i+7,true)*Math.PI/32767,data.getUint16(i+1,true))
  }
}

export function connectHall(name:string,walker:Walker,crowd:ReturnType<typeof createCrowd>,{status,spawn}:Events){
  const url=new URL('/ws',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  let socket:WebSocket,timer:number|undefined,deadline:number|undefined,disposed=false,attempt=0,ready=false,seq=0,ack=0
  let room:Room|null=null

  function send(cmd:Command){
    if(!ready||socket.readyState!==WebSocket.OPEN)return null
    // A stalled server should never cause an unbounded prediction history.
    if(((seq-ack)&65535)>=40 || socket.bufferedAmount>1024){
      ready=false
      socket.close()
      return null
    }
    seq=(seq+1)&65535
    socket.send(encodeCommand(seq,cmd))
    return seq
  }
  const pose:PoseHandler=(slot,x,z,yaw,last)=>{
    if(!room)return
    if(slot!==room.slot)return crowd.target(slot,x,z,yaw)
    walker.reconcile(x,z,last,!ready)
    ack=last
    if(!ready){
      spawn(yaw)
      clearTimeout(deadline)
      attempt=0
      ready=true
    }
  }
  function disconnected(){
    clearTimeout(deadline)
    if(disposed)return
    ready=false
    room=null
    walker.reset()
    crowd.sync([])
    status('retry')
    const delay=Math.min(20000,900*2**attempt++)*(.8+Math.random()*.4)
    timer=window.setTimeout(open,delay)
  }
  function open(){
    seq=ack=0
    if(!attempt)status('joining')
    try{ socket=new WebSocket(url) }catch{ disconnected();return }
    socket.binaryType='arraybuffer'
    deadline=window.setTimeout(()=>socket.close(),6500)
    socket.onopen=()=>socket.send(JSON.stringify({version:1,name}))
    socket.onclose=disconnected
    socket.onmessage=({data})=>{
      if(disposed)return
      if(typeof data!=='string'){
        if(room)readSnapshot(data,pose)
        return
      }
      let message:Room|Member[]
      try { message=JSON.parse(data) } catch { socket.close();return }
      if(!room){
        if(!message||Array.isArray(message)||message.version!==1)return socket.close()
        room=message
      }else{
        if(!Array.isArray(message))return socket.close()
        const localSlot=room.slot
        crowd.sync(message.filter(entry=>entry.slot!==localSlot))
        status('online',room.room,message.length,room.capacity)
      }
    }
  }
  open()
  return {
    send,
    dispose(){
      disposed=true
      clearTimeout(deadline)
      clearTimeout(timer)
      socket?.close()
    }
  }
}
