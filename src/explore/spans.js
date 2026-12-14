// Projecting a whole static 7 m cell around the lens wastes most CPU work
// in narrow views. Adjacent triangles are already coherent in author order.
// Bounds are computed once on first use, without reordering or welding faces.
export const verticesPerSpan = 48 * 3
export function spanBounds(pos) {
  const stride = verticesPerSpan * 3
  if (pos.length <= stride) return null
  const out = new Float32Array(6 * Math.ceil(pos.length / stride))
  for (let i=0, j=0; i<pos.length; i+=stride, j+=6) {
    let x=Infinity, y=x, z=x, a=-x, b=-x, c=-x
    const end = Math.min(i+stride,pos.length)
    for (let k=i;k<end;k+=3) {
      x=Math.min(x,pos[k]); a=Math.max(a,pos[k])
      y=Math.min(y,pos[k+1]); b=Math.max(b,pos[k+1])
      z=Math.min(z,pos[k+2]); c=Math.max(c,pos[k+2])
    }
    out[j]=x; out[j+1]=y; out[j+2]=z
    out[j+3]=a; out[j+4]=b; out[j+5]=c
  }
  return out
}

// Use the software raster's integer dimensions, not the CSS viewport. A
// conservative epsilon keeps near-plane and edge-crossing triangles intact.
export function spanFrustum() {
  const planes = new Float64Array(5*7)
  function plane(i,a,b,c,d) {
    planes[i]=a;planes[i+1]=b;planes[i+2]=c;planes[i+3]=d+1e-6
    planes[i+4]=a<0?0:3;planes[i+5]=b<0?1:4;planes[i+6]=c<0?2:5
  }
  return {
    set(e,w,h) {
      plane(0,e[0]-w*e[2],e[4]-w*e[6],e[8]-w*e[10],e[12]-w*e[14])
      plane(7,-e[0]-w*e[2],-e[4]-w*e[6],-e[8]-w*e[10],-e[12]-w*e[14])
      plane(14,e[1]-h*e[2],e[5]-h*e[6],e[9]-h*e[10],e[13]-h*e[14])
      plane(21,-e[1]-h*e[2],-e[5]-h*e[6],-e[9]-h*e[10],-e[13]-h*e[14])
      plane(28,-e[2],-e[6],-e[10],-e[14]-.045)
    },
    outside(bounds,j) {
      const p=planes
      for(let i=0;i<35;i+=7) {
        if(p[i]*bounds[j+p[i+4]]+p[i+1]*bounds[j+p[i+5]]+p[i+2]*bounds[j+p[i+6]]+p[i+3]<0) return true
      }
      return false
    },
  }
}
