export const clamp=(n,min=0,max=255)=>Math.max(min,Math.min(max,n));
export const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
export const hex=a=>'#'+a.map(n=>Math.round(clamp(n)).toString(16).padStart(2,'0')).join('');
export const shade=(h,n)=>hex(rgb(h).map(v=>v+n));
export const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
export function pixelColor(data,i,target,base,amount=1){const j=i*4;let l=lum(data[j],data[j+1],data[j+2]),b=lum(...base),delta=(l-b)*(l>b?.8:.82);for(let k=0;k<3;k++)data[j+k]=Math.round(clamp(data[j+k]*(1-amount)+(target[k]+delta)*amount))}
export function rect(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
export function polygon(c,pts,color){let min=Math.floor(Math.min(...pts.map(p=>p[1]))),max=Math.ceil(Math.max(...pts.map(p=>p[1])));c.fillStyle=color;for(let y=min;y<max;y++){let xs=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){let[a,b]=pts[j],[d,e]=pts[i];if((b<=y+.5&&e>y+.5)||(e<=y+.5&&b>y+.5))xs.push(a+(y+.5-b)*(d-a)/(e-b))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){let x=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>x)c.fillRect(x,y,r-x,1)}}}
export function line(c,x1,y1,x2,y2,color,size=1){let x=Math.round(x1),y=Math.round(y1),tx=Math.round(x2),ty=Math.round(y2),dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1,e=dx+dy;while(true){rect(c,x,y,size,size,color);if(x===tx&&y===ty)break;let e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}}}
export function curve(c,points,color,size=1){for(let i=1;i<points.length;i++)line(c,...points[i-1],...points[i],color,size)}
export function pointIn(x,y,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)inside=!inside}return inside}
const FONT=[
'01110/11011/11011/11011/11011/11011/01110','00110/01110/00110/00110/00110/00110/11111',
'01110/11011/00011/00110/01100/11000/11111','11110/00011/00011/01110/00011/00011/11110',
'11011/11011/11011/11111/00011/00011/00011','11111/11000/11000/11110/00011/11011/01110',
'01110/11000/11000/11110/11011/11011/01110','11111/00011/00110/00110/01100/01100/11000',
'01110/11011/11011/01110/11011/11011/01110','01110/11011/11011/01111/00011/00011/01110'];
// A native bitmap varsity font. Resamples the same rectangular grid rather than distorted CSS glyphs.
export function digitsPixels(number,box){let str=String(number),[x,y,w,h]=box,cells=str.length*5+Math.max(0,str.length-1),cell=Math.min(w/cells,h/7),dw=Math.max(1,Math.floor(cells*cell)),dh=Math.max(1,Math.floor(7*cell)),xx=Math.round(x+(w-dw)/2),yy=Math.round(y+(h-dh)/2),pts=[];
 for(let py=0;py<dh;py++)for(let px=0;px<dw;px++){let sx=Math.floor(px*cells/dw),sy=Math.floor(py*7/dh),digit=Math.floor(sx/6),col=sx%6;if(col<5&&FONT[Number(str[digit])]?.split('/')[sy][col]==='1')pts.push([xx+px,yy+py]);}return pts
}
export function paintNumber(ctx,number,box,color,edge=null,guard=()=>true){if(!box)return;let pts=digitsPixels(number,box);if(edge)for(const[x,y]of pts)for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])if(guard(x+dx,y+dy))rect(ctx,x+dx,y+dy,1,1,edge);for(const[x,y]of pts)if(guard(x,y))rect(ctx,x,y,1,1,color)}
