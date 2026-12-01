/* The drawing is generated only from our local, explicit circuit descriptions. */
(() => {
  'use strict';
  const ns='http://www.w3.org/2000/svg', $=id=>document.getElementById(id);
  const el=(name,attr={},str)=>{const a=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attr))a.setAttribute(k,v);if(str!=null)a.textContent=str;return a;};
  const {levels,solve,isR,lampGlow}=window.Kretsmodell;
  const svg=$('circuit'),stage=$('stage'),panel=$('projectPanel'),menu=$('projectMenu'), s={view:'series',level:'large',watts:false,on:true,bypass:false,amps:false,volts:false,flow:false,warm:false,adjustable:16,open:{}};
  const fmt=(n,unit)=>n==null?'—':new Intl.NumberFormat('sv-SE',{maximumFractionDigits:unit==='A'||unit==='W'?3:2,minimumFractionDigits:0}).format(Math.abs(n))+' '+unit;
  const line=(x1,y1,x2,y2,cls='sym')=>el('line',{x1,y1,x2,y2,class:cls});
  const rect=(x,y,w,h,rx,cls)=>el('rect',{x,y,width:w,height:h,rx,class:cls});
  const circ=(cx,cy,r,cls,fill)=>{const a=el('circle',{cx,cy,r,class:cls});if(fill)a.style.fill=fill;return a;};
  const txt=(x,y,text,cls='caption')=>el('text',{x,y,class:cls},text);
  function badge(x,y,label,type){
    const g=el('g',{'pointer-events':'none'}),w=Math.max(69,label.length*9+16);
    g.append(rect(x-w/2,y-14,w,28,5,type==='A'?'amps-tag':type==='W'?'watt-tag':'volt-tag'),txt(x,y+1,label,'meter-text'));
    return g;
  }
  function diagram(){
    const config=levels[s.level][s.view],r=solve(config,s),active=document.activeElement?.dataset?.action;
    const [width,height]=config.size??[1240,688];
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    stage.style.setProperty('--diagram-ratio',width+'/'+height);
    stage.style.setProperty('--zoom-width',Math.round(width*.87)+'px');
    svg.dataset.level=s.level;svg.dataset.view=s.view;
    const wires=el('g'),components=el('g'),arrows=el('g'),meters=el('g'),annotations=el('g');
    if(config.pro){
      annotations.append(txt(725,54,'MANÖVERPANEL · LAMPKRETSAR','drawing-title'),
        txt(1540,51,'02 · 12 V LIKSTRÖM · PRINCIPSCHEMA','drawing-meta'),
        line(52,69,1839,69,'drawing-rule'),
        txt(453,140,'+12 V EFTER S0','drawing-meta'),txt(1818,140,'0 V','drawing-meta'),
        line(52,1083,1839,1083,'drawing-rule'),
        txt(405,1120,'S = brytare     L = lampa     R = resistor','drawing-meta'),
        txt(1421,1120,'Förenklad undervisningsmodell · inte en installationsritning','drawing-meta'));
    }
    function metersAcross(e,m,x,y,h){
      const size=35;let p1,p2,cap;
      if(h){
        const d=47;p1=[x-size,y];p2=[x+size,y];cap=[x,y+d];
        meters.append(el('path',{d:`M ${p1[0]} ${y} v ${d} h ${size*2} v ${-d}`,class:'prong'}));
      }else{
        const d=e.kind==='source'?66:s.level==='brutal'?48:-57;cap=[x+d,y];p1=[x,y-size];p2=[x,y+size];
        meters.append(el('path',{d:`M ${x} ${p1[1]} h ${d} v ${size*2} h ${-d}`,class:'prong'}));
      }
      meters.append(circ(...p1,3,'probe'),circ(...p2,3,'probe'),badge(...cap,'V · '+fmt(m.U,'V'),'V'));
    }
    for (const e of config.edges) {
      const [x0,y0]=e.a,[x1,y1]=e.b,x=(x0+x1)/2,y=(y0+y1)/2,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),h=dy===0,d=len/2;
      if (e.kind==='wire'||(isR(e)&&s.bypass)) {
        wires.append(line(x0,y0,x1,y1,'wire'));
        if(s.flow&&len>=54&&Math.abs(r.wireFlow(e))>1e-8){
          const rot=Math.atan2(dy,dx)*180/Math.PI+(r.wireFlow(e)<0?180:0);
          arrows.append(el('path',{d:'M -10 -7 L 11 0 L -10 7 Z',class:'arrow',transform:`translate(${x} ${y}) rotate(${rot})`}));
        }
        continue;
      }
      const m=r.data[e.id], g=el('g',{transform:`translate(${x} ${y}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`});
      const clickable=e.kind==='switch'||e.kind==='source';
      let label=e.id;
      if(clickable){
        const name=e.kind==='source'?'Strömkälla '+(s.on?'på, klicka för av':'av, klicka för på'):'Brytare '+e.id+', '+(s.open[e.id]?'öppen, klicka för att stänga':'stängd, klicka för att öppna');
        g.classList.add('interact');g.dataset.action=e.id;g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',name);g.setAttribute('aria-pressed',String(e.kind==='source'?s.on:!s.open[e.id]));g.append(rect(-d,-33,len,66,8,'hit'),el('title',{},name));
      }
      if(e.kind==='lamp'){
        const strength=lampGlow(m.P),lit=strength>0;
        if(lit){
          g.append(circ(0,0,25+17*strength,'lamp-halo','rgba(255,163,16,'+(.12+.43*strength)+')'));
          g.append(circ(0,0,24+10*strength,'lamp-halo','rgba(255,178,16,'+(.18+.5*strength)+')'));
        }
        const glow=lit?'hsl(40 100% '+(88-32*strength)+'%)':'#fff';
        g.append(line(-d,0,-23,0),line(23,0,d,0),circ(0,0,23,'sym',glow),line(-11,-11,11,11),line(-11,11,11,-11));
        g.dataset.glow=String(strength);g.dataset.lit=String(lit);g.dataset.power=String(m.P);g.dataset.lamp=e.id;
        g.setAttribute('role','img');g.setAttribute('aria-label',e.id+(lit?' lyser':' är släckt')+(s.watts?', '+fmt(m.P,'W'):''));
        g.append(el('title',{},g.getAttribute('aria-label')));
        if(s.watts)label += ' · '+fmt(m.P,'W');
      } else if(e.kind==='switch'){
        g.append(line(-d,0,-23,0),line(23,0,d,0),line(-23,0,s.open[e.id]?15:23,s.open[e.id]?-25:0,s.open[e.id]?'sym gap-hot':'sym'),circ(-23,0,4,'junction'),circ(23,0,4,'junction'));
      } else if(e.kind==='source'){
        const cls=s.on?'sym':'sym off-source';
        g.append(line(-d,0,-13,0,cls),line(13,0,d,0,cls),line(-13,-23,-13,23,cls),line(13,-13,13,13,cls));
        const sy=e.a[1]<e.b[1]?1:-1;
        annotations.append(txt(x-30,y-25*sy,'+'),txt(x-30,y+22*sy,'−'));
        label=s.on?(config.pro?'B · 12 V':'12 V'):'Av';
      } else {
        g.append(line(-d,0,-35,0),line(35,0,d,0));
        const box=rect(-35,-15,70,30,1,'sym');box.style.fill='white';g.append(box);
        if(e.kind==='variable')g.append(el('path',{d:'M -24 27 L 21 -25 M 9 -23 L 21 -25 L 18 -13',class:'sym'}));
        if(e.kind==='ntc')g.append(el('path',{d:'M -29 25 H -16 L 24 -22',class:'sym'}));
        label+=e.kind==='ntc'?' · NTC':e.kind==='variable'?' · ställbar':'';
      }
      components.append(g);
      let lx=x,ly=y-(e.kind==='lamp'?45:27);
      if(!h){lx=x+(e.kind==='source'?51:s.level==='brutal'?-53:-39);ly=e.kind==='source'?y-39:s.level==='brutal'?y:y-45;}
      if(e.kind==='switch'&&s.open[e.id]&&h)ly=y-36;
      if(e.kind==='switch'&&s.open[e.id]&&!h)lx=x-56;
      annotations.append(txt(lx,ly,label,isR(e)?'caption auxcaption':'caption'));
      if(s.volts)metersAcross(e,m,x,y,h);
    }
    for(const p of config.joins)wires.append(circ(...p,5.1,'junction'));
    if(s.amps){
      for(const m of config.meters){const tag=badge(m.x,m.y,'A · '+fmt(r.flow(m.i),'A'),'A');tag.setAttribute('aria-label',m.name+': '+fmt(r.flow(m.i),'A'));meters.append(tag);}
    }
    svg.replaceChildren(wires,components,arrows,annotations,meters);
    svg.dataset.total=String(r.total);
    if(active)svg.querySelector('[data-action="'+active+'"]')?.focus({preventScroll:true});
    document.querySelectorAll('.view').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===s.view)));
    for(const key of ['amps','volts','watts','flow','warm','bypass'])$(key).setAttribute('aria-pressed',String(s[key]));
    $('allMeters').setAttribute('aria-pressed',String(s.amps&&s.volts&&s.watts));
    document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===s.level)));
    for(const [k,v] of Object.entries({'1':s.view==='series','2':s.view==='parallel','3':s.view==='mix',a:s.amps,v:s.volts,w:s.watts,r:s.bypass,i:s.flow,m:s.amps&&s.volts&&s.watts}))stage.querySelectorAll('[data-command]').forEach(b=>{if(b.dataset.command===k)b.setAttribute('aria-pressed',String(v));});
    $('power').setAttribute('aria-pressed',String(s.on));
    $('power').textContent=s.on?'Strömkälla på':'Strömkälla av';
    $('bypass').textContent=s.bypass?'Lägg tillbaka resistorer':'Ta bort resistorer';
    $('warm').textContent=s.warm?'NTC: varm':'NTC: kall';
    $('ohm').value=s.adjustable+' Ω';
    $('adjustable').disabled=s.bypass||!config.edges.some(e=>e.kind==='variable');$('warm').disabled=s.bypass||!config.edges.some(e=>e.kind==='ntc');
    $('question').textContent=config.hint;
    $('live').textContent=config.label+'. '+(s.on?'Strömkälla på.':'Strömkälla av.')+' Lampor som lyser: '+(Object.entries(r.data).filter(([id,m])=>id.startsWith('L')&&m.P>1e-10).map(([id])=>id).join(', ')||'inga')+'.';
  }
  function transformChoice(view){if(s.view!==view){if(!levels[s.level][view])s.level='huge';s.view=view;s.open={...levels[s.level][view].defaultOpen};diagram();}}
  function change(key){s[key]=!s[key];diagram();}
  function all(){s.amps=s.volts=s.watts=!(s.amps&&s.volts&&s.watts);diagram();}
  function level(l){if(s.level!==l){s.level=l;if(!levels[l][s.view])s.view='mix';s.open={...levels[l][s.view].defaultOpen};diagram();}}
  document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>level(b.dataset.level)));
  function flipPart(id){if(id==='B')change('on');else{s.open[id]=!s.open[id];diagram();}}
  svg.addEventListener('click',ev=>{const a=ev.target.closest('[data-action]');if(a)flipPart(a.dataset.action);});
  svg.addEventListener('keydown',ev=>{const a=ev.target.closest('[data-action]');if(a&&['Enter',' '].includes(ev.key)){ev.preventDefault();flipPart(a.dataset.action);}});
  document.querySelectorAll('.view').forEach(b=>b.addEventListener('click',()=>transformChoice(b.dataset.view)));
  const ids={power:'on',bypass:'bypass',amps:'amps',volts:'volts',watts:'watts',flow:'flow',warm:'warm'};
  for(const [id,key] of Object.entries(ids))$(id).addEventListener('click',()=>change(key));
  $('allMeters').addEventListener('click',all);
  $('adjustable').addEventListener('input',ev=>{s.adjustable=+ev.target.value;diagram();});
  $('reset').addEventListener('click',()=>{Object.assign(s,{on:true,bypass:false,amps:false,volts:false,watts:false,flow:false,warm:false,adjustable:16,open:{...levels[s.level][s.view].defaultOpen}});$('adjustable').value='16';diagram();});
  let previousFocus=null;
  function inPresentation(){return document.fullscreenElement===stage||stage.classList.contains('full-fallback');}
  function showPanel(open){panel.hidden=!open;menu.setAttribute('aria-expanded',String(open));}
  function presentationChanged(open){
    document.querySelector('.top').inert=open;document.querySelector('.below').inert=open;
    if(open){showPanel(false);svg.focus({preventScroll:true});}
    else{showPanel(false);previousFocus?.focus({preventScroll:true});previousFocus=null;}
  }
  function fallback(open){stage.classList.toggle('full-fallback',open);document.body.classList.toggle('fallback-open',open);presentationChanged(open);}
  document.addEventListener('fullscreenchange',()=>presentationChanged(inPresentation()));
  async function fullscreen(){
    if(document.fullscreenElement===stage){await document.exitFullscreen();return;}
    if(stage.classList.contains('full-fallback')){fallback(false);return;}
    previousFocus=document.activeElement;
    if(stage.requestFullscreen){try{await stage.requestFullscreen();return;}catch{}}
    fallback(true);
  }
  function zoom(){const z=stage.classList.toggle('zoomed');$('zoom').setAttribute('aria-pressed',String(z));$('zoom').textContent=z?'Normal storlek':'Förstora schemat';}
  $('zoom').addEventListener('click',zoom);
  $('full').addEventListener('click',fullscreen);
  menu.addEventListener('click',()=>showPanel(panel.hidden));
  svg.addEventListener('click',e=>{if(inPresentation()&&!e.target.closest('[data-action]')&&e.target===svg)showPanel(panel.hidden);});
  svg.addEventListener('dblclick',e=>{if(inPresentation()&&!e.target.closest('[data-action]')&&e.target===svg)fullscreen();});
  const views={'1':'series','2':'parallel','3':'mix'},keys={a:'amps',v:'volts',w:'watts',p:'on',r:'bypass',i:'flow'};
  function command(k){
    if(views[k])transformChoice(views[k]);
    else if(keys[k])change(keys[k]);
    else if(k==='m')all();
    else if(k==='k'){const keys=Object.keys(levels);level(keys[(keys.indexOf(s.level)+1)%keys.length]);}
    else if(k==='z')zoom();
    else if(k==='f')fullscreen();
    else return false;
    return true;
  }
  stage.addEventListener('click',e=>{const btn=e.target.closest('[data-command]');if(btn)command(btn.dataset.command);});
  stage.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const k=e.key.toLowerCase();
    if(k==='escape'&&stage.classList.contains('full-fallback')){e.preventDefault();fallback(false);}
    else if((inPresentation()||e.target===svg||e.target.closest('[data-action]'))&&command(k))e.preventDefault();
  });
  diagram();
})();
