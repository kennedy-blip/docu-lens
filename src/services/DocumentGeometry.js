const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function orderCorners(points) {
  if (!Array.isArray(points) || points.length !== 4) throw new Error('Exactly four corners are required');
  const center = points.reduce((a,p)=>({x:a.x+p.x/4,y:a.y+p.y/4}),{x:0,y:0});
  const sorted = [...points].sort((a,b)=>Math.atan2(a.y-center.y,a.x-center.x)-Math.atan2(b.y-center.y,b.x-center.x));
  let start = 0;
  for (let i=1;i<4;i++) if (sorted[i].x+sorted[i].y<sorted[start].x+sorted[start].y) start=i;
  const result = [...sorted.slice(start),...sorted.slice(0,start)];
  if (result[1].x < result[3].x) return [result[0],result[3],result[2],result[1]];
  return result;
}

export function validateCorners(points, width, height) {
  if (!Number.isFinite(width)||!Number.isFinite(height)||width<2||height<2) return false;
  const p=points;
  if (!Array.isArray(p) || p.length!==4) return false;
  if (p.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)||v.x<0||v.y<0||v.x>width-1||v.y>height-1)) return false;
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
  const signs=p.map((v,i)=>Math.sign(cross(v,p[(i+1)%4],p[(i+2)%4])));
  if (signs.some(v=>!v)||!signs.every(v=>v===signs[0])) return false;
  const area=Math.abs(p.reduce((s,v,i)=>s+v.x*p[(i+1)%4].y-p[(i+1)%4].x*v.y,0))/2;
  return area>=width*height*.04;
}

export function detectDocumentCorners(imageData, width, height) {
  if (!imageData?.data || imageData.data.length < width*height*4 || width<32 || height<32) return null;
  const scale=Math.min(1,640/Math.max(width,height)), w=Math.max(32,Math.round(width*scale)), h=Math.max(32,Math.round(height*scale));
  const gray=new Float32Array(w*h), src=imageData.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const sx=Math.min(width-1,Math.round(x/scale)),sy=Math.min(height-1,Math.round(y/scale)),i=(sy*width+sx)*4;
    gray[y*w+x]=.299*src[i]+.587*src[i+1]+.114*src[i+2];
  }
  const ix=new Float32Array(w*h),iy=new Float32Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;
    ix[i]=-gray[i-w-1]+gray[i-w+1]-2*gray[i-1]+2*gray[i+1]-gray[i+w-1]+gray[i+w+1];
    iy[i]=-gray[i-w-1]-2*gray[i-w]-gray[i-w+1]+gray[i+w-1]+2*gray[i+w]+gray[i+w+1];
  }
  const response=new Float32Array(w*h), radius=2, k=.045;
  let max=0;
  for(let y=radius+1;y<h-radius-1;y++)for(let x=radius+1;x<w-radius-1;x++){
    let xx=0,yy=0,xy=0;
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const i=(y+dy)*w+x+dx;xx+=ix[i]*ix[i];yy+=iy[i]*iy[i];xy+=ix[i]*iy[i];}
    const value=xx*yy-xy*xy-k*(xx+yy)**2;response[y*w+x]=value;if(value>max)max=value;
  }
  if(!(max>0))return null;
  const zones=[[0,0,w/2,h/2],[w/2,0,w,h/2],[w/2,h/2,w,h],[0,h/2,w,h]];
  const corners=[];
  for(const [x0,y0,x1,y1] of zones){
    let best=null,bestScore=max*.0008;
    const pad=Math.max(3,Math.round(Math.min(w,h)*.035));
    for(let y=Math.max(pad,Math.floor(y0));y<Math.min(h-pad,Math.ceil(y1));y++)for(let x=Math.max(pad,Math.floor(x0));x<Math.min(w-pad,Math.ceil(x1));x++){
      const score=response[y*w+x];if(score<=bestScore)continue;
      let peak=true;for(let dy=-2;dy<=2&&peak;dy++)for(let dx=-2;dx<=2;dx++)if(response[(y+dy)*w+x+dx]>score){peak=false;break;}
      if(peak){best={x:x/scale,y:y/scale};bestScore=score;}
    }
    if(!best)return null;corners.push(best);
  }
  const ordered=orderCorners(corners);
  return validateCorners(ordered,width,height)?ordered:null;
}

function solveLinear(a,b){
  const n=b.length,m=a.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){
    let pivot=c;for(let r=c+1;r<n;r++)if(Math.abs(m[r][c])>Math.abs(m[pivot][c]))pivot=r;
    if(Math.abs(m[pivot][c])<1e-10)throw new Error('Perspective transform is singular');
    [m[c],m[pivot]]=[m[pivot],m[c]];
    const d=m[c][c];for(let j=c;j<=n;j++)m[c][j]/=d;
    for(let r=0;r<n;r++)if(r!==c){const f=m[r][c];for(let j=c;j<=n;j++)m[r][j]-=f*m[c][j];}
  }
  return m.map(r=>r[n]);
}
export function perspectiveTransform(imageData, width, height, corners, maxDimension=3000){
  const p=[...corners];
  if(!validateCorners(p,width,height))throw new Error('Adjust the four corners so they form a valid page quadrilateral');
  const top=Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y),bottom=Math.hypot(p[2].x-p[3].x,p[2].y-p[3].y);
  const left=Math.hypot(p[3].x-p[0].x,p[3].y-p[0].y),right=Math.hypot(p[2].x-p[1].x,p[2].y-p[1].y);
  const outW=Math.max(2,Math.min(maxDimension,Math.round(Math.max(top,bottom))+1));
  const outH=Math.max(2,Math.min(maxDimension,Math.round(Math.max(left,right))+1));
  const dst=[[0,0],[outW-1,0],[outW-1,outH-1],[0,outH-1]],A=[],B=[];
  for(let i=0;i<4;i++){const [u,v]=dst[i],{x,y}=p[i];A.push([u,v,1,0,0,0,-u*x,-v*x]);B.push(x);A.push([0,0,0,u,v,1,-u*y,-v*y]);B.push(y);}
  const h=solveLinear(A,B),data=new Uint8ClampedArray(outW*outH*4),src=imageData.data;
  for(let y=0;y<outH;y++)for(let x=0;x<outW;x++){
    const z=h[6]*x+h[7]*y+1,sx=(h[0]*x+h[1]*y+h[2])/z,sy=(h[3]*x+h[4]*y+h[5])/z;
    const x0=clamp(Math.floor(sx),0,width-1),y0=clamp(Math.floor(sy),0,height-1),x1=Math.min(width-1,x0+1),y1=Math.min(height-1,y0+1),fx=clamp(sx-x0,0,1),fy=clamp(sy-y0,0,1),di=(y*outW+x)*4;
    for(let c=0;c<4;c++){const a=src[(y0*width+x0)*4+c]*(1-fx)+src[(y0*width+x1)*4+c]*fx,b=src[(y1*width+x0)*4+c]*(1-fx)+src[(y1*width+x1)*4+c]*fx;data[di+c]=a*(1-fy)+b*fy;}
  }
  const warped=typeof ImageData!=='undefined'?new ImageData(data,outW,outH):{data,width:outW,height:outH};
  return {width:outW,height:outH,imageData:warped};
}

export function rotateNormalizedRectClockwise(rect) {
  if (!rect || !['x0','y0','x1','y1'].every(key => Number.isSafeInteger(rect[key]))) throw new Error('A normalized rectangle is required');
  if (rect.x0 < 0 || rect.y0 < 0 || rect.x1 > 1000000 || rect.y1 > 1000000 || rect.x1 <= rect.x0 || rect.y1 <= rect.y0) throw new Error('Rectangle is outside normalized page bounds');
  return { x0: 1000000 - rect.y1, y0: rect.x0, x1: 1000000 - rect.y0, y1: rect.x1 };
}
