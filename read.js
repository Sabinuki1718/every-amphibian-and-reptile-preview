// The assets hold the original topology and animations. Decode on demand to limit peak GPU upload memory.
async function openAnimal(files) {
  const downloads = await Promise.all(files.map(async file => {
    const r = await fetch(file)
    if (!r.ok) throw new Error('3D model, HTTP ' + r.status)
    return r.blob()
  }))
  const notice = document.querySelector('#notice')
  notice.textContent = '立体モデルを準備しています…'
  const stream = new Blob(downloads).stream().pipeThrough(new DecompressionStream('gzip'))
  const data = new Uint8Array(await new Response(stream).arrayBuffer())
  const offset = 4 + new DataView(data.buffer).getUint32(0,true)
  const meta = JSON.parse(new TextDecoder().decode(data.subarray(4,offset)))
  const view = i => {
    const [at,len] = meta.bufferViews[i]
    return data.subarray(offset+at,offset+at+len)
  }
  function access(index) {
    const a = meta.accessors[index], i = a.bufferView
    const src = view(i)
    const [at,len,method,bits,cols,step,low,scale] = meta.bufferViews[i]
    if (!method) return src
    const bytes = new Uint8Array(len), stride = cols*bits
    for(let j=0, at=0; j<stride; j++){
       for(let p=j; p<len; p+=stride) bytes[p] = src[at++]
    }
    const arr = bits===1 ? bytes : bits===2 ? new Uint16Array(bytes.buffer) : new Uint32Array(bytes.buffer)
    for (let d=cols*step, j=d;j<arr.length;j++) arr[j]+=arr[j-d]
    if(method==='r')return bytes
    if(method==='c'){
       const rgba = new Uint8Array(a.count*4)
       for(let j=0;j<arr.length;j++) rgba[4*j]=rgba[4*j+1]=rgba[4*j+2]=arr[j],rgba[4*j+3]=255
       return rgba
    }
    const f = new Float32Array(arr.length+(method==='o'?a.count:0))
    if(method==='o'){
       const q = new Int8Array(bytes.buffer)
       for(let p=0,j=0;p<q.length;p+=cols) {
          let x=q[p]/127, y=q[p+1]/127
          const z=1-Math.abs(x)-Math.abs(y)
          if(z<0) {
             const t=x
             x=(1-Math.abs(y))*(x<0?-1:1)
             y=(1-Math.abs(t))*(y<0?-1:1)
          }
          const k=1/Math.sqrt(x*x+y*y+z*z)
          f[j++]=x*k; f[j++]=y*k; f[j++]=z*k
          if (cols===3) f[j++]=q[p+2]?-1:1
       }
    }else if(method==='w'){
       for(let p=0;p<arr.length;p+=4) {
          const t=1/(arr[p]+arr[p+1]+arr[p+2]+arr[p+3]||1)
          for(let j=p;j<p+4;j++)f[j]=arr[j]*t
       }
    }else if(method==='f'){
       for(let j=0;j<cols;j++) {
          const b=low[j], s=scale[j]
          for(let p=j;p<arr.length;p+=cols)f[p]=b+s*arr[p]
       }
    }
    return new Uint8Array(f.buffer)
  }
  return {meta,view,access}
}
