const gridCache=new Map();
function pointIn(x,y,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[c,d]=p[j];if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
const O=(x,y,w,h,c=12)=>[[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]];
const R=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const shapes=[
 [O(0,0,100,140,15),O(26,26,48,88,6)],
 [[[20,25],[49,0],[74,0],[74,114],[93,114],[93,140],[10,140],[10,114],[46,114],[46,37],[20,49]]],
 [[[14,0],[85,0],[100,15],[100,57],[85,74],[26,108],[26,114],[100,114],[100,140],[0,140],[0,98],[15,82],[74,48],[74,26],[26,26],[26,43],[0,43],[0,14]]],
 [[[0,0],[85,0],[100,15],[100,55],[84,70],[100,84],[100,125],[85,140],[0,140],[0,114],[74,114],[74,83],[26,83],[26,57],[74,57],[74,26],[0,26]]],
 [[[0,0],[27,0],[27,54],[58,54],[58,0],[85,0],[85,54],[100,54],[100,80],[85,80],[85,140],[58,140],[58,80],[0,80]]],
 [[[0,0],[100,0],[100,26],[27,26],[27,55],[85,55],[100,70],[100,125],[85,140],[15,140],[0,125],[0,100],[27,100],[27,114],[73,114],[73,81],[0,81]]],
 [[[15,0],[85,0],[100,15],[100,38],[74,38],[74,26],[27,26],[27,53],[85,53],[100,68],[100,125],[85,140],[15,140],[0,125],[0,15]],O(27,79,46,35,5)],
 [[[0,0],[100,0],[100,24],[44,140],[14,140],[69,26],[0,26]]],
 [O(0,0,100,140,13),O(27,25,46,33,5),O(27,82,46,33,5)],
 [[[15,0],[85,0],[100,15],[100,125],[85,140],[15,140],[0,125],[0,101],[27,101],[27,114],[73,114],[73,86],[15,86],[0,71],[0,15]],O(27,26,46,34,5)]
];
const glyphs=shapes.map(paths=>{
 const W=100,H=140,m=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(pointIn(x+.5,y+.5,paths[0])&&!paths.slice(1).some(p=>pointIn(x+.5,y+.5,p)))m[y*W+x]=1;
 return m;
});
function bitmap(n,mirror){
 const key=n+'/'+mirror;if(gridCache.has(key))return gridCache.get(key);
 const str=String(n),width=str.length===1?100:226,height=140,mask=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let digit=0;digit<str.length;digit++)for(let x=0;x<100;x++){
  const xx=x+digit*126;mask[y*width+(mirror?width-1-xx:xx)]=glyphs[+str[digit]][y*100+x];
 }
 const r={width,height,mask};gridCache.set(key,r);return r;
}
export const varsityBitmap=n=>bitmap(n,false);
