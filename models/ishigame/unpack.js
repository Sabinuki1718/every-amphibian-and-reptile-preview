async function unpackAtlas(k){
 const blocks=await Promise.all(Array.from({length:2},async(_,i)=>{
 let r=await fetch(k+'-'+i+'.bin');if(!r.ok)throw Error(r.status);return r.blob()}))
 const src=new Uint8Array(await new Response(new Blob(blocks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 let pos=4+new DataView(src.buffer).getUint32(0,true)
 const [g,ops]=JSON.parse(new TextDecoder().decode(src.subarray(4,pos)))
 const text=new TextEncoder().encode(JSON.stringify(g)),n=(text.length+3)&~3,len=(g.buffers[0].byteLength+3)&~3
 const out=new Uint8Array(28+n+len)
 new Uint32Array(out.buffer,0,5).set([0x46546c67,2,out.length,n,0x4e4f534a]);out.fill(32,20,20+n);out.set(text,20)
 new Uint32Array(out.buffer,20+n,2).set([len,0x004e4942])
 const types={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,u4:Uint32Array}
 ops.forEach(([size,d,t,a,b],i)=>{
 const at=28+n+(g.bufferViews[i].byteOffset||0)
 if(!d)out.set(src.subarray(pos,pos+=size),at)
 else{
 const Type=types[t],stride=d*Type.BYTES_PER_ELEMENT
 const raw=new Uint8Array(size),x=new Type(raw.buffer)
 for(let j=0;j<stride;j++)for(let u=j;u<size;u+=stride)raw[u]=src[pos++]
 for(let j=d;j<x.length;j++)x[j]+=x[j-d]
 if(a===undefined)out.set(raw,at)
 else{
 const y=new Float32Array(out.buffer,at,x.length)
 if(b)for(let j=0;j<x.length;j++)y[j]=a[j%d]+x[j]*b[j%d]
 else for(let j=0;j<x.length;j++)y[j]=x[j]/a
 }
 }
 })
 return out
}
