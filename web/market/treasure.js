// Draw the loot and reward notice from the same high-resolution sprite.
const sprites=new Map();
const lacquer={
  chest:['#94ffee','#178c98','#134563','#072434','#53fff0'],
  elite:['#fcc5ff','#9240d2','#51247f','#25113e','#ed84ff'],
  royal:['#ffb586','#d13542','#85173a','#420e27','#ff4e60']
};

export function chestArt(type){
  if(sprites.has(type))return sprites.get(type);
  const canvas=document.createElement('canvas');
  canvas.width=272;canvas.height=232;canvas.setAttribute('aria-hidden','true');
  const paint=()=>paintChest(canvas.getContext('2d'),type);
  canvas.addEventListener('contextrestored',paint);
  paint();
  sprites.set(type,canvas);
  return canvas;
}
function paintChest(c,type){
  const [shine,body,shade,deep,jewel]=lacquer[type];
  c.scale(4,4);c.translate(34,33);c.lineJoin='round';c.lineCap='round';
  function gradient(y1,y2,...colors){
    const g=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function shape(path,fill,line,width=1){
    const p=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
  }
  const ink='#180e22',gold=gradient(-18,18,'#fff6bd','#f7b94f','#fff8b4','#c27428','#ffde78');
  const bevel=gradient(-6,6,'#ffffcf','#ffc549','#a8501e');
  // The arched lid overhangs the recessed front panel.
  shape('M-24 -2V-8Q-24 -19 -16 -19H16Q24 -19 24 -8V-2L23 15L19 19H-19L-23 15Z',gold,ink,3.4);
  shape('M-21 -1H21V14L18 16H-18L-21 14Z',gradient(0,16,deep,body,shade),'#8b4118',1.2);
  shape('M-22 -3V-9Q-22 -17 -16 -17H16Q22 -17 22 -9V-3Z',gradient(-17,-3,shine,body,shade,deep));
  shape('M-20 -12Q-20 -15 -15 -15H16Q20 -15 20 -12',null,'#ffffff67',1.4);
  shape('M-22 -2H22',null,ink,5);
  shape('M-22 -3H22',null,'#ffe894',2);
  shape('M-21 0H21',null,'#ffad38',1.7);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape('M11 -18H16Q14 -14 15 -4V16H10V-5Q9 -14 11 -18Z',gold,'#703518',1);
    shape('M11 -16Q10 -12 11 -6',null,'#fffbc6',1.4);
    shape('M22 7V15L18 18H10L11 14H16Z',gold,'#80421e');
    shape('M3 3L10 5L8 9L4 11Z',bevel,'#74311a');
    for(const y of [-9,11]){
      c.beginPath();c.arc(12.6,y,1.2,0,Math.PI*2);c.fillStyle='#713820';c.fill();
    }
    if(type==='royal'){
      shape('M17 -3L32 -12L29 -4L24 -2L29 -2L25 3L19 5Z',gold,ink,1.5);
      shape('M21 -1L28 -6',null,'#b6551e',1.5);
    }
    c.restore();
  }
  if(type!=='chest'){
    shape('M-9 -17L-13 -25L-5 -22L0 -30L5 -22L13 -25L9 -17Z',
      gradient(-29,-17,'#fffccb','#ee9824','#ffe695'),ink,1.8);
    shape('M0 -26L3 -22L0 -19L-3 -22Z',jewel,deep);
  }
  shape('M0 -12L9 -2L6 6L0 12L-6 6L-9 -2Z',bevel,ink,1.7);
  shape('M0 -8L5.5 -1L0 7L-5.5 -1Z',gradient(-8,7,'#fff',jewel,shade),deep,1.4);
  shape('M0 -7L-1 0L-5 -1Z','#fffde5');
  shape('M0 6L-1 0L5 -1Z',body);
}
