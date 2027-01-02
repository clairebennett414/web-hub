const $ = s => document.querySelector(s);
const names = ['First Light','Coastal Drift','Violet Ridge','Desert Echo','Pine Hollow','Blue Hour','Ember Falls','Moonlit Pass','Golden Summit'];
const grades = ['Easy','Medium','Hard'];
const menu = $('#menu'), search = $('.search input'), results = $('#results');
function closeMenus(){
  $('#nav').classList.remove('open');
  menu.setAttribute('aria-expanded','false');
  results.hidden=true;
}
menu.onclick=()=>{
  const show=!$('#nav').classList.contains('open');
  closeMenus();
  if(show){$('#nav').classList.add('open'); menu.setAttribute('aria-expanded','true')}
};
search.oninput=search.onfocus=()=>{
  closeMenus();
  const matches=names.map((name,i)=> ('0'+(i+1)+' '+name+' '+grades[Math.floor(i/3)]).toLowerCase().includes(search.value.trim().toLowerCase()) ?
    '<a href="play.html#level-'+(i+1)+'">0'+(i+1)+' · '+name+'</a>':'').join('');
  results.innerHTML=matches || '<p>No matching levels</p>';
  results.hidden=false;
};
search.onkeydown=e=>{if(e.key==='Enter') results.querySelector('a')?.click()};
document.addEventListener('click',e=>{if(!e.target.closest('.search,#menu')||e.target.closest('a'))closeMenus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenus();if($('.full'))toggleFull()}});
const canvas=$('canvas');
if(canvas) start();
function toggleFull(){
  const full=document.body.classList.toggle('full');
  $('#expand span').textContent=full?'Exit full screen':'Full screen';
}
function start(){
  // Corners in beam order, followed by the receiver. The source always enters from the left.
  const routes=[
    [[3,4],[3,1],[8,1],[8,4],[11,4]],
    [[2,1],[2,4],[6,4],[6,2],[10,2]],
    [[4,3],[4,0],[9,0],[9,5],[6,5]],
    [[2,4],[2,1],[7,1],[7,4],[10,4],[10,0]],
    [[5,1],[5,4],[2,4],[2,2],[9,2],[9,5]],
    [[1,2],[1,5],[9,5],[9,1],[4,1],[4,3],[7,3]],
    [[3,5],[3,2],[1,2],[1,0],[8,0],[8,4],[10,4],[10,1]],
    [[7,4],[7,1],[2,1],[2,3],[9,3],[9,5],[11,5],[11,0]],
    [[1,5],[1,1],[5,1],[5,4],[8,4],[8,0],[10,0],[10,5],[4,5]]
  ];
  const ctx=canvas.getContext('2d'), cards=$('.cards'), tabs=[...document.querySelectorAll('.tabs button')];
  let level, mirrors, target, blocks, moves, won, best, selected, hint;
  cards.innerHTML=names.map((n,i)=>`<button class="card grade${Math.floor(i/3)}"><img src="./_assets/scene${i+1}.svg" alt=""><span>Level 0${i+1}</span><b>${n}</b><em>${grades[Math.floor(i/3)]}</em></button>`).join('');
  const items=[...cards.children];
  function load(i){
    level=i; moves=0; won=false; selected=hint=-1;
    const route=routes[i];
    target=route[route.length-1];
    mirrors=route.slice(0,-1).map(([x,y],j)=>{
      const [a,b]=route[j-1]||[0,y], [c,d]=route[j+1];
      const goal=Math.sign((c-a)*(d-b));
      return {x,y,goal,slope:j<2 && i===0 || j===1 && i<6 ? goal:-goal};
    });
    blocks=[[1,1],[5,3],[6,3],[10,2],[6,5],[4,0],[1,4],[8,2],[3,3],[7,5],[10,0]].filter(([x,y])=>
      !route.some(([c,d],j)=>{
        const [a,b]=route[j-1]||[0,d];
        return (x-a)*(x-c)<=0 && (y-b)*(y-d)<=0;
      })).slice(0,4);
    best=null;
    try{best=Number(localStorage.getItem('beaikyno-'+i))||null}catch{}
    $('#number').textContent=$('#count').textContent='0'+(i+1);
    $('#name').textContent=names[i];
    $('#mirrors').textContent=mirrors.length;
    $('#status').textContent='';
    $('#instruction').textContent='Tap a mirror to rotate it. Guide the light beam into the red target.';
    tabs.forEach((t,j)=>t.setAttribute('aria-pressed',j===Math.floor(i/3)));
    items.forEach((t,j)=>t.setAttribute('aria-pressed',i===j));
    if(!$('.play')) cards.scrollLeft=items[i].offsetLeft-items[0].offsetLeft;
    draw();
  }
  function ray(){
    let x=0,y=mirrors[0].y,dx=1,dy=0;
    const path=[[x,y]],seen=new Set();
    while(true){
      x+=dx;y+=dy;
      const key=[x,y,dx,dy].join();
      if(x===target[0]&&y===target[1]){won=true;break}
      if(x<0||x>=12||y<0||y>=6||seen.has(key)||blocks.some(([a,b])=>x===a&&y===b))break;
      seen.add(key);
      const m=mirrors.find(m=>m.x===x&&m.y===y);
      if(m){path.push([x,y]);[dx,dy]=[dy*m.slope,dx*m.slope]}
    }
    path.push([x,y]);
    return path;
  }
  function draw(){
    const path=ray();
    if(won){
      if(!best||moves<best){
        best=moves;
        try{localStorage.setItem('beaikyno-'+level,best)}catch{}
      }
      $('#instruction').textContent='Target lit! You solved '+names[level]+' in '+moves+' moves.';
      $('#status').textContent='Level complete!';
    }
    $('#hint').innerHTML=won?(level===8?'Play again':'Next level →'):hintHTML;
    $('#moves').textContent=moves;
    $('#best').textContent=best||'—';
    const u=canvas.width/12;
    ctx.setTransform(u,0,0,u,u/2,u/2);
    ctx.clearRect(-.5,-.5,12,6);
    function line(points,color,w,glow=0){
      ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.shadowColor=color;ctx.shadowBlur=u*glow;ctx.stroke();ctx.shadowBlur=0;
    }
    function circle(x,y,r,color,glow=0){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=u*glow;ctx.fill();ctx.shadowBlur=0;
    }
    function tile(x,y,r,color){
      ctx.beginPath();ctx.roundRect(x-r,y-r,2*r,2*r,.105);ctx.fillStyle=color;ctx.fill();
    }
    for(let i=.5;i<11;i++)for(let j=.5;j<5;j++)circle(i,j,.022,'#556073');
    line(path,'#ff9500',.09,.29);line(path,'#ffc237',.063,.13);line(path,'#fff9c2',.029);
    blocks.forEach(([x,y])=>{
      tile(x,y,.385,'#111722');tile(x,y-.04,.38,'#485264');tile(x,y-.02,.36,'#333d50');
      for(const d of [-.26,.26])circle(x+d,y+d,.025,'#758095');
    });
    ctx.lineCap='round';
    mirrors.forEach(({x,y,slope:s},j)=>{
      tile(x,y,.425,hint===j?'#ffbf3e':selected===j?'white':'#536681');
      tile(x,y,.405,'#24344d');
      const ends=[[x-.29,y-.29*s],[x+.29,y+.29*s]];
      line(ends,'#0c1826',.195);line(ends,'#74bcf8',.145,.12);
      line(ends.map(([a,b])=>[a,b-.034]),'#e4faff',.072);
      if(path.some(([a,b])=>a===x&&b===y))circle(x,y,.073,'#fffbd9',.23);
    });
    const sy=mirrors[0].y;
    circle(0,sy,.336,'#ffb826',.27);circle(0,sy,.282,'#30281d');circle(0,sy,.195,'#ffbb24',.17);circle(0,sy,.115,'#fff8cb');
    const [tx,ty]=target, tint=won?'#00dd98':'#ff5166';
    circle(tx,ty,.36,tint,.24);circle(tx,ty,.314,'#271d2a');circle(tx,ty,.225,tint);circle(tx,ty,.175,'#271d2a');circle(tx,ty,.103,tint,.18);
  }
  const hintHTML=$('#hint').innerHTML;
  function flip(j){
    if(won||j<0)return;
    moves++;mirrors[j].slope*=-1;hint=-1;$('#status').textContent='';draw();
  }
  canvas.width=1920;canvas.height=960;
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    const x=Math.floor(12*(e.clientX-rect.left)/rect.width),y=Math.floor(6*(e.clientY-rect.top)/rect.height);
    selected=-1;flip(mirrors.findIndex(m=>m.x===x&&m.y===y));
  };
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)||won)return;
    e.preventDefault();
    if(e.key.startsWith('Arrow')){
      selected=(Math.max(selected,e.key==='ArrowLeft'?0:-1)+(e.key==='ArrowLeft'?-1:1)+mirrors.length)%mirrors.length;
      $('#status').textContent='Mirror '+(selected+1)+' selected';draw();
    }else flip(Math.max(0,selected));
  };
  $('#hint').onclick=()=>{
    if(won)return choose((level+1)%9);
    hint=mirrors.findIndex(m=>m.goal!==m.slope);
    $('#status').textContent='Turn the gold-outlined mirror.';draw();
  };
  $('#reset').onclick=()=>load(level);
  $('#expand').onclick=toggleFull;
  function choose(i){
    if($('.play'))history.replaceState(null,'','#level-'+(i+1));
    load(i);
  }
  tabs.forEach((t,i)=>t.onclick=()=>choose(i*3));
  items.forEach((t,i)=>t.onclick=()=>{choose(i);$('#studio').scrollIntoView();canvas.focus({preventScroll:true})});
  const [prev,next]=document.querySelectorAll('#levels .heading button');
  function arrows(){
    prev.disabled=cards.scrollLeft<1;next.disabled=cards.scrollLeft+cards.clientWidth>=cards.scrollWidth-1;
  }
  cards.onscroll=window.onresize=arrows;
  [prev,next].forEach((b,i)=>b.onclick=()=>cards.scrollBy({left:(i?1:-1)*(items[1].offsetLeft-items[0].offsetLeft)}));
  function fromLink(){
    const match=location.hash.match(/^#level-([1-9])$/);
    if(match){load(Number(match[1])-1);$('#studio').scrollIntoView()}
    else if(level===undefined)load(0);
  }
  window.addEventListener('hashchange',fromLink);fromLink();arrows();
}
