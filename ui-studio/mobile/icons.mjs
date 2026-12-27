// The home screen icon is drawn from paths in a 100 × 100 coordinate space.
import {deflateSync,crc32} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,...bytes){const b=Buffer.concat([Buffer.from(name),...bytes]);return Buffer.concat([word(b.length-4),b,word(crc32(b))])}
const ink=[250,255,247],mint=[167,245,202],gold=[255,212,126]
function color(x,y){
 const u=Math.abs(x-50)
 const curve=67+0.021*(u-27)**2
 if (u<32 && u>1.6 && y>curve-28 && y<curve) return x<50?ink:mint
 if (u<37 && u>1 && y>curve+3.6 && y<curve+7.8) return mint
 if ((u-18)**2+(y-27)**2<35) return mint
 if (u*u+(y-17)**2<41)return gold
 if (Math.abs(y-17-u*0.56)<2.1 && u<16) return mint
 if (u<1.8&&y>20&&y<39)return mint
 return [4+13*(1-y/100),72+66*(1-y/100)+9*(1-x/100),68+53*(1-y/100)]
}
for(const size of process.argv[2]==='--ios'?[1024]:[180,192,512]){
 const body=Buffer.alloc((size*3+1)*size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const total=[0,0,0]
  for(let b=0;b<4;b++)for(let a=0;a<4;a++){
   const c=color((i+(a+.5)/4)*100/size,(j+(b+.5)/4)*100/size)
   for(let k=0;k<3;k++)total[k]+=c[k]
  }
  total.forEach((n,k)=>body[(size*3+1)*j+1+3*i+k]=Math.round(n/16))
 }
 writeFileSync(new URL(size===1024?'ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png':size===180?'touch.png':'icon-'+size+'.png',import.meta.url),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',word(size),word(size),Buffer.from([8,2,0,0,0])),chunk('IDAT',deflateSync(body)),chunk('IEND')]))
}
