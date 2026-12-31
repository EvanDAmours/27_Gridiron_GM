// Orthographic turntable with a tapered, triangular plinth and a tilted silver football.
const frames=[];
function model(angle){
 const cv=document.createElement('canvas');cv.width=80;cv.height=100;
 const ctx=cv.getContext('2d'),faces=[],sin=Math.sin,cos=Math.cos;
 function vertex(x,y,z){return [40+2*(x*cos(angle)+z*sin(angle)),74-2*y,z*cos(angle)-x*sin(angle)]}
 function face(p,color){faces.push({p,color,z:p.reduce((a,b)=>a+b[2],0)/p.length})}
 const stem=(i,y,r)=>vertex(r*sin(i*2.0944+.3),y,r*cos(i*2.0944+.3));
 for(let i=0;i<3;i++){
  for(const [y1,r1,y2,r2,col] of [[-6,9,-4,8,'#829aba'],[-4,8,15,2.7,['#f2fbff','#526786','#a3bfd7'][i]],[15,2.7,16,3,'#d5eefc']])
   face([stem(i,y1,r1),stem(i+1,y1,r1),stem(i+1,y2,r2),stem(i,y2,r2)],col);
 }
 function point(u,a){
  const r=6.8*Math.pow(Math.max(0,1-u*u),.72),x=u*13,y=r*cos(a);
  return vertex(.62*x-.785*y,23+.785*x+.62*y,r*sin(a));
 }
 const palette=['#344865','#536881','#7f99b5','#a9bfd8','#deedf8','#ffffff'];
 for(let i=-12;i<12;i++)for(let j=0;j<24;j++){
  const u=i/12,a=j*Math.PI/12,b=a+Math.PI/12,v=u+1/12;
  const light=.5+.31*cos(a+.6*angle)+.18*cos(a*3+.8)-.14*u;
  face([point(u,a),point(u,b),point(v,b),point(v,a)],j===6&&Math.abs(i)<9?'#607892':palette[Math.min(5,Math.max(0,Math.floor(light*6)))]);
 }
 ctx.lineWidth=.9;ctx.lineJoin='round';
 for(const {p,color} of faces.sort((a,b)=>a.z-b.z)){
  ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();for(const [x,y] of p)ctx.lineTo(x,y);ctx.closePath();ctx.fill();ctx.stroke();
 }
 ctx.fillStyle='#fbffff';for(let i=-3;i<=3;i+=2){const [x,y]=point(i/12,Math.PI/2);ctx.fillRect(x-2,y,5,2)}
 return cv;
}
export function cup(g,r,x,y,t){
 const j=Math.round(6+6*Math.sin(t*1.65));
 g.drawImage(frames[j]??=model((j-6)*.06),x-20,y-37,40,50);
 const b=Math.max(0,Math.sin(t*5))**9;
 if(b>.1){r(x+3,y-31,1,10*b,'white');r(x+3-5*b,y-26,10*b,1,'white')}
}
export function commissioner(g,r,x,y,walk,reach){
 const ink='#101827',suit='#293b53',skin='#d49872',hair='#e6e3da';
 g.save();g.translate(x,y);
 function link(a,b,c,d,width,color){
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=width;g.lineCap='round';g.strokeStyle=color;g.stroke();
 }
 for(const d of [-1,1]){
  const u=(walk+(d>0?.5:0))%1,dx=walk?(u<.5?9-36*u:-9*Math.cos((u-.5)*Math.PI*2)):5*d;
  const up=walk?Math.max(0,-Math.sin(2*Math.PI*u))*5:0;
  link(d*3,-29,dx*.48+up,-15-up,8,ink);link(dx*.48+up,-15-up,dx,-3-up,7,suit);r(dx-4,-5-up,12,5,'#090e19');
 }
 r(-10,-50,20,25,ink);r(-8,-49,17,22,suit);r(2,-50,6,14,'white');r(4,-48,3,15,'#b52845');
 r(-5,-63,14,13,skin);r(8,-59,3,4,skin);r(-7,-66,15,5,hair);r(-7,-63,5,9,'#afb7bc');r(6,-60,2,2,ink);
 for(const d of [-1,1]){
  const ex=4+d*5,hand=15+reach*10;
  link(2*d,-46,ex,-34,7,d>0?suit:ink);link(ex,-34,hand-2,-39,6,suit);r(hand-3,-41,6,5,skin);
 }
 g.restore();
}
