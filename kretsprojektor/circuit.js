/* Ideal DC teaching model. Wires and closed switches are exact equipotential joins.
   Loads are linear. Lamps use constant resistance; NTC is two fixed snapshots. */
(function(root,factory){const v=factory();if(typeof module==='object')module.exports=v;else root.Kretsmodell=v;})(globalThis,function(){
  'use strict';
  const EPS=1e-10, E=12;
  const point=([x,y])=>x+','+y;
  const wire=(a,b,flow)=>({a,b,kind:'wire',flow});
  const lamp=(id,a,b)=>({id,a,b,kind:'lamp',ohm:12});
  const sw=(id,a,b)=>({id,a,b,kind:'switch'});
  const resistor=(id,a,b,kind='fixed')=>({id,a,b,kind,ohm:12});
  const supply=(p,n)=>({id:'B',kind:'source',a:p,b:n});
  function line(a,b,components,flow) {
    const out=[];let last=a;
    for(const c of components){out.push(wire(last,c.a,flow),c);last=c.b;}
    out.push(wire(last,b,flow));return out;
  }
  const meter=(x,y,i,name)=>({x,y,i,name});
  const sp=[108,245],sn=[108,475];
  const series={
    label:'Serie',hint:'En enda strömväg. Förutsäg vad som händer med alla fyra lampor när en brytare öppnas.',
    p:sp,n:sn,joins:[],
    edges:[
      ...line(sp,[108,145],[],'total'),
      ...line([108,145],[1110,145],[sw('S1',[178,145],[278,145]),lamp('L1',[326,145],[456,145]),resistor('R1',[527,145],[659,145]),lamp('L2',[716,145],[846,145]),sw('S2',[938,145],[1038,145])],'total'),
      ...line([1110,145],[1110,535],[lamp('L3',[1110,292],[1110,417])],'total'),
      ...line([1110,535],[108,535],[sw('S3',[1015,535],[915,535]),resistor('R2',[825,535],[695,535],'variable'),lamp('L4',[535,535],[405,535])],'total'),
      ...line([108,535],sn,[],'total'),supply(sp,sn)
    ],
    meters:[meter(132,186,'total','Totalt'),meter(906,105,'total','Efter L2'),meter(279,574,'total','Efter L4')]
  };
  const branch=(id,y,components,flow,left=200,right=1110)=>line([left,y],[right,y],[
    sw('S'+id,[left+62,y],[left+157,y]),...components],flow);
  const pp=[83,251],pn=[83,421],pr=[130,266,402,538],px=200,py=1110;
  const parallel={
    label:'Parallell',hint:'Fyra oberoende grenar. Förutsäg vilken ström som ändras om en gren bryts.',
    p:pp,n:pn,joins:pr.flatMap(y=>[[px,y],[py,y]]),
    edges:[
      wire(pp,[83,130],'total'),wire([83,130],[px,130],'total'),
      ...pr.slice(1).map((y,i)=>wire([px,pr[i]],[px,y],['L2','L3','L4'].slice(i))),
      ...pr.slice(1).map((y,i)=>wire([py,pr[i]],[py,y],['L1','L2','L3'].slice(0,i+1))),
      ...branch(1,130,[lamp('L1',[533,130],[663,130]),resistor('R1',[838,130],[968,130])],'L1'),
      ...branch(2,266,[lamp('L2',[686,266],[816,266])],'L2'),
      ...branch(3,402,[resistor('R2',[512,402],[642,402],'variable'),lamp('L3',[821,402],[951,402])],'L3'),
      ...branch(4,538,[lamp('L4',[536,538],[666,538]),resistor('R3',[838,538],[968,538],'ntc')],'L4'),
      wire([py,538],[py,625],'total'),
      ...line([py,625],[83,625],[sw('S5',[949,625],[849,625])],'total'),
      wire([83,625],pn,'total'),supply(pp,pn)
    ],
    meters:[meter(260,588,'total','Totalt'),...pr.map((y,i)=>meter(431,y-38,'L'+(i+1),'Gren '+(i+1)))]
  };
  const mp=[87,248],mn=[87,431],ml=430,mr=1110,ys=[178,335,492];
  const mix={
    label:'Blandad',hint:'L1 ligger i serie med tre grenar. Vad händer med den när en gren stängs eller öppnas?',
    p:mp,n:mn,joins:ys.flatMap(y=>[[ml,y],[mr,y]]),
    edges:[
      wire(mp,[87,105],'total'),
      ...line([87,105],[ml,105],[sw('S1',[128,105],[218,105]),lamp('L1',[250,105],[380,105])],'total'),
      wire([ml,105],[ml,178],'total'),
      wire([ml,178],[ml,335],['L4','L5']),wire([ml,335],[ml,492],'L5'),
      wire([mr,178],[mr,335],'L2'),wire([mr,335],[mr,492],['L2','L4']),
      ...branch(2,178,[lamp('L2',[633,178],[763,178]),lamp('L3',[862,178],[992,178])],'L2',ml,mr),
      ...branch(3,335,[resistor('R1',[653,335],[783,335]),lamp('L4',[862,335],[992,335])],'L4',ml,mr),
      ...branch(4,492,[resistor('R2',[632,492],[760,492],'variable'),resistor('R3',[802,492],[926,492],'ntc'),lamp('L5',[961,492],[1080,492])],'L5',ml,mr),
      wire([mr,492],[mr,625],'total'),
      ...line([mr,625],[87,625],[sw('S5',[925,625],[825,625])],'total'),
      wire([87,625],mn,'total'),supply(mp,mn)
    ],
    meters:[meter(204,589,'total','Totalt'), ...ys.map((y,i)=>meter([820,820,768][i],y-(i===2?57:38),['L2','L4','L5'][i],'Gren '+(i+1)))]
  };
  // Smaller versions for discussion before moving to the larger schematics.
  const ap=[175,200],an=[175,490],xL=325,xR=1040,yA=210,yB=443;
  const seriesSmall={label:'Serie',hint:'Två lampor, en enda strömväg. Vad händer när brytaren öppnas?',p:ap,n:an,joins:[],edges:[
    wire(ap,[175,140],'total'),...line([175,140],[1040,140],[sw('S1',[280,140],[400,140]),lamp('L1',[660,140],[810,140])],'total'),
    wire([1040,140],[1040,530],'total'),...line([1040,530],[175,530],[lamp('L2',[815,530],[665,530])],'total'),
    wire([175,530],an,'total'),supply(ap,an)],meters:[meter(482,96,'total','Före L1'),meter(484,572,'total','Efter L2')]};
  function parallelSmall(mixed){
    const p=[135,250],n=[135,470], left=[xL,120], right=[xR,565];
    return {label:mixed?'Blandad':'Parallell',hint:mixed?'En gemensam lampa ligger i serie med båda grenarna.':'Två grenar, samma ändpunkter.',p,n,joins:[[xL,yA],[xL,yB],[xR,yA],[xR,yB]],edges:[
      wire(p,[135,120],'total'),...line([135,120],left,mixed?[lamp('L3',[157,120],[299,120])]:[],'total'),
      wire(left,[xL,yA],'total'),wire([xL,yA],[xL,yB],'L2'),
      wire([xR,yA],[xR,yB],'L1'),wire([xR,yB],right,'total'),
      ...branch(1,yA,[lamp('L1',[660,yA],[810,yA])],'L1',xL,xR),
      ...branch(2,yB,[lamp('L2',[660,yB],[810,yB])],'L2',xL,xR),
      ...line(right,[135,565],[sw('S3',[915,565],[793,565])],'total'),wire([135,565],n,'total'),supply(p,n)],
      meters:[meter(440,526,'total','Totalt'),meter(570,168,'L1','Gren 1'),meter(570,401,'L2','Gren 2')]};
  }
  const simple={series:seriesSmall,parallel:parallelSmall(false),mix:parallelSmall(true)};
  // Width and rows are explicit so the diagram does not pretend that a wire crossing is a junction.
  const box=(id,x,y,dir,kind)=>{
    const w=kind==='switch'?78:kind==='lamp'?100:104, a=[x-dir*w/2,y],b=[x+dir*w/2,y];
    return kind==='switch'?sw(id,a,b):kind==='lamp'?lamp(id,a,b):resistor(id,a,b,kind);
  };
  function seriesRows(large){
    const width=large?1720:1240, left=194,right=width-83, rows=large?[5,5,6]:[4,4], startY=116, gap=large?235:208;
    const p=[65,176],n=[65,332],bottom=startY+rows.length*gap-37,edges=[],meters=[];
    let lamps=0;
    edges.push(wire(p,[65,startY],'total'),wire([65,startY],[left,startY],'total'));
    rows.forEach((nLamps,k)=>{
      const y=startY+k*gap,dir=k%2?-1:1, x0=dir>0?left:right,x1=dir>0?right:left;
      const pieces=[['S'+(k+1),'switch']];
      for(let j=0;j<nLamps;j++){
        pieces.push(['L'+(++lamps),'lamp']);
        if(j===1&&k===0)pieces.push(['R1','fixed']);
        if(j===2&&k===1)pieces.push(['R2','variable']);
        if(j===3&&k===2)pieces.push(['R3','ntc']);
      }
      const step=(x1-x0)/pieces.length;
      edges.push(...line([x0,y],[x1,y],pieces.map(([id,kind],j)=>box(id,x0+(j+.5)*step,y,dir,kind)),'total'));
      edges.push(wire([x1,y],[x1,k===rows.length-1?bottom:y+gap],'total'));
      meters.push(meter(x0+.09*(x1-x0),y+97,'total','Ström i ledningen, rad '+(k+1)));
    });
    edges.push(wire([rows.length%2?right:left,bottom],[65,bottom],'total'),wire([65,bottom],n,'total'),supply(p,n));
    return {p,n,edges,meters,joins:[],size:[width,bottom+86],label:'Serie',
      hint:lamps+' identiska lampor i en enda strömväg. De lyser lika starkt i modellen även när en resistor läggs till. Vad händer om du öppnar valfri brytare?'};
  }
  function branchRows(large,mixed){
    const width=large?1720:1320, left=mixed?370:205,right=width-87, top=174,gap=large?128:136;
    const counts=large?[1,2,3,4,5,3,2]:[1,2,3,2], yy=counts.map((_,j)=>top+j*gap), last=yy.at(-1), bottom=last+112;
    const p=[65,315],n=[65,417], edges=[],meters=[],joins=[],flows=[];let lampNo=0;
    const common=mixed?[box('LG',(65+left)/2,92,1,'lamp')]:[];
    edges.push(wire(p,[65,92],'total'),...line([65,92],[left,92],common,'total'),wire([left,92],[left,top],'total'));
    const branches=counts.map((count,j)=>{
      const y=yy[j], flow='L'+(lampNo+1), pieces=[['S'+(j+1),'switch']];
      flows.push(flow);
      for(let k=0;k<count;k++)pieces.push(['L'+(++lampNo),'lamp']);
      if(j===1)pieces.push(['R1','fixed']);
      if(j===2)pieces.push(['R2','variable']);
      if(j===counts.length-1)pieces.push(['R3','ntc']);
      const step=(right-left)/pieces.length;
      const row=line([left,y],[right,y],pieces.map(([id,kind],k)=>box(id,left+(k+.5)*step,y,1,kind)),flow);
      meters.push(meter(left-62,y,flow,'Gren '+(j+1)));
      return row;
    });
    for(let j=0;j<yy.length;j++){
      const y=yy[j]; joins.push([left,y],[right,y]); edges.push(...branches[j]);
      if(j+1<yy.length){
        edges.push(wire([left,y],[left,yy[j+1]],flows.slice(j+1)),wire([right,y],[right,yy[j+1]],flows.slice(0,j+1)));
      }
    }
    edges.push(wire([right,last],[right,bottom],'total'),
      ...line([right,bottom],[65,bottom],[box('SH',right-150,bottom,-1,'switch')],'total'),
      wire([65,bottom],n,'total'),supply(p,n));
    meters.unshift(meter(left+290,bottom-38,'total','Totalt'));
    const hint=mixed?'LG ligger i serie med hela grennätet. Öppna en gren och jämför hur LG och lamporna i andra grenar påverkas.':
      'Alla '+counts.length+' grenar har samma spänning mellan skenorna. Jämför lampor i olika långa grenar och prova en brytare.';
    return {p,n,edges,meters,joins,size:[width,bottom+86],label:mixed?'Blandad':'Parallell',hint};
  }
  // Each switchable bridge contains a lamp, so bypass cannot short the supply.
  function bridgeGrid(){
    const p=[64,257], n=[64,429], x=Array.from({length:9},(_,i)=>238+217*i), y=[146,399,652,905];
    const a=x[0],b=x.at(-1), bottom=1022;
    const edges=[],joins=[],meters=[meter(210,bottom-40,'total','Totalström')],defaultOpen={};
    const special={'1:4':['R1','fixed'],'2:2':['R2','variable'],'2:6':['R3','ntc'],'3:7':['R4','fixed']};
    const id=(r,c)=>'L'+String.fromCharCode(65+r)+(c+1);
    edges.push(wire(p,[64,78]),wire([64,78],[a,78]),wire([a,78],[a,y[0]]));
    for(let r=0;r<4;r++){
      const yy=y[r], rowSwitch='S'+String.fromCharCode(65+r);
      for(let c=0;c<8;c++){
        const parts=c===0?[box(rowSwitch,x[c]+50,yy,1,'switch')]:[];
        const [name,kind]=special[r+':'+c]??[id(r,c),'lamp'];
        parts.push(box(name,x[c]+(c===0?155:108),yy,1,kind));
        edges.push(...line([x[c],yy],[x[c+1],yy],parts));
      }
      meters.push(meter(a-65,yy,id(r,0),'Ström in i rad '+String.fromCharCode(65+r)));
      joins.push([a,yy],[b,yy]);
      if(r<3){
        edges.push(wire([a,yy],[a,y[r+1]]),wire([b,yy],[b,y[r+1]]));
        [2,4,6,7].forEach((c,j)=>{
          const xx=x[c], name='B'+(r+1)+(j+1), bulb='L'+name;
          defaultOpen[name]=true;
          joins.push([xx,yy],[xx,y[r+1]]);
          edges.push(...line([xx,yy],[xx,y[r+1]],[
            sw(name,[xx,yy+27],[xx,yy+103]),lamp(bulb,[xx,yy+121],[xx,yy+211])
          ]));
          meters.push(meter(xx+78,yy+207,bulb,'Ström genom brygga '+name.slice(1)));
        });
      }
    }
    edges.push(wire([b,y.at(-1)],[b,bottom]),
      ...line([b,bottom],[64,bottom],[box('SH',b-150,bottom,-1,'switch')]),wire([64,bottom],n),supply(p,n));
    return {p,n,edges,joins,meters,defaultOpen,exactFlow:true,size:[2060,1110],label:'Blandad · bryggnät',
      hint:'40 lampor. Alla tolv bryggor börjar öppna. Stäng B11 och öppna sedan SA. Kan en del av översta raden fortfarande lysa?'};
  }
  function professionalPanel(){
    // Pedagogical example only: a 12 V DC panel with common supply and return.
    // Every join below is rendered as a solid junction; no crossing denotes a join.
    const p=[88,395],n=[88,603],left=335,right=1818,top=119,bottom=1053;
    const y=[202,352,502,652,842,1010],edges=[],joins=[],legend=[],meters=[];
    const h=(yy,x,parts,end)=>edges.push(...line([x,yy],[end,yy],parts));
    const load=(id,x,yy)=>lamp(id,[x-42,yy],[x+42,yy]);
    const toggle=(id,x,yy)=>sw(id,[x-42,yy],[x+42,yy]);
    const r=(id,x,yy,kind='fixed')=>resistor(id,[x-48,yy],[x+48,yy],kind);
    const branch=(i,y,parts)=>h(y,left,[toggle('S'+i,466,y),...parts],right);
    edges.push(wire(p,[88,top]),...line([88,top],[left,top],[toggle('S0',214,top)]),wire([left,top],[left,y[0]]));
    for(let i=0;i<y.length;i++){
      if(i+1<y.length){edges.push(wire([left,y[i]],[left,y[i+1]]),wire([right,y[i]],[right,y[i+1]]));}
      if(i<y.length-1)joins.push([left,y[i]]);
      if(i>0)joins.push([right,y[i]]);
      meters.push(meter(381,y[i]-26,['L01','L04','L08','L11','L16','L20'][i],'Ström i grupp '+(i+1)));
    }
    branch(1,y[0],[load('L01',760,y[0]),load('L02',1030,y[0]),load('L03',1340,y[0]),r('R1',1590,y[0])]);
    branch(2,y[1],[load('L04',750,y[1]),load('L05',964,y[1]),load('L06',1210,y[1]),load('L07',1480,y[1])]);
    branch(3,y[2],[load('L08',760,y[2]),load('L09',1090,y[2]),load('L10',1430,y[2])]);
    const yy=y[3],lo=yy+70,hi=yy-67,a=930,b=1670;
    h(yy,left,[toggle('S4',466,yy),load('L11',694,yy)],a);
    for(const x of [a,b]){edges.push(wire([x,hi],[x,yy]),wire([x,yy],[x,lo]));joins.push([x,yy]);}
    h(hi,a,[toggle('S7',1042,hi),load('L12',1214,hi),load('L13',1460,hi)],b);
    h(lo,a,[toggle('S8',1042,lo),load('L14',1214,lo),load('L15',1460,lo)],b);
    h(yy,b,[],right);
    branch(5,y[4],[load('L16',760,y[4]),r('R2',978,y[4],'variable'),load('L17',1220,y[4]),load('L18',1440,y[4]),load('L19',1630,y[4])]);
    branch(6,y[5],[load('L20',760,y[5]),load('L21',1000,y[5]),load('L22',1260,y[5]),r('R3',1540,y[5],'ntc')]);
    meters.unshift(meter(268,top-19,'total','Totalström från källan'));
    edges.push(wire([right,y.at(-1)],[right,bottom]),wire([right,bottom],[88,bottom]),wire([88,bottom],n),supply(p,n));
    return {p,n,edges,joins,meters,defaultOpen:{S8:true},exactFlow:true,pro:true,size:[1900,1160],label:'Brutal professionell · manöverpanel',
      hint:'Läs från +12 V till 0 V. Öppna S0 för att bryta allt. Stäng S8 och jämför L11 med lamporna i de två grenarna. Vad händer med de övriga grupperna?'};
  }
  const brutal=bridgeGrid();
  const levels={
    simple,
    large:{series,parallel,mix},
    medium:{series:seriesRows(false),parallel:branchRows(false,false),mix:branchRows(false,true)},
    huge:{series:seriesRows(true),parallel:branchRows(true,false),mix:branchRows(true,true)},
    brutal:{mix:brutal},
    professional:{mix:professionalPanel()}
  };
  function lampGlow(power){
    const reference=E*E/12; // A single 12-ohm lamp directly across the ideal source: 12 W.
    if(!Number.isFinite(power)||power<=EPS)return 0;
    return Math.sqrt(Math.min(1,power/reference));
  }
  const configs={series,parallel,mix};
  const isR=e=>['fixed','variable','ntc'].includes(e.kind);
  const ohms=(e,s)=>e.kind==='variable'?Math.max(4,Math.min(32,Number(s.adjustable)||16)):e.kind==='ntc'?(s.warm?8:24):e.ohm;
  function solve(config,s={}) {
    const parent=new Map();
    const nodes=[];
    const find=x=>{if(parent.get(x)===x)return x;const p=find(parent.get(x));parent.set(x,p);return p;};
    const union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent.set(b,a);};
    for(const e of config.edges) for(const loc of [e.a,e.b]){const k=point(loc);if(!parent.has(k)){parent.set(k,k);nodes.push(k);}}
    const closed=e=>!s.open?.[e.id];
    const short=e=>e.kind==='wire'||e.kind==='switch'&&closed(e)||isR(e)&&s.bypass;
    for(const e of config.edges) if(short(e)) union(point(e.a),point(e.b));
    const key=x=>find(point(x)), p=key(config.p), n=key(config.n);
    if(p===n)throw Error('Modellen tillåter inte en kortsluten källa.');
    const volts=s.on===false?0:E;
    const locked=new Map([[p,volts],[n,0]]);
    const graph=new Map([...new Set(nodes.map(find))].map(k=>[k,[]]));
    const loads=[];
    for(const e of config.edges.filter(e=>(e.kind==='lamp'||isR(e))&&!short(e))){
      const a=key(e.a),b=key(e.b),r=ohms(e,s);if(a!==b){
        graph.get(a).push([b,1/r]);graph.get(b).push([a,1/r]);}
      loads.push([e,a,b,r]);
    }
    const group=new Map(),values=new Map(locked),anchored=new Set();
    for(const v of graph.keys()) if(!group.has(v)){
      const members=[v];group.set(v,v);
      for(let j=0;j<members.length;j++)for(const [w] of graph.get(members[j]))if(!group.has(w)){group.set(w,v);members.push(w);}
      if(!members.some(w=>locked.has(w))){for(const w of members)values.set(w,0);continue;}
      anchored.add(v);
      const unknown=members.filter(w=>!locked.has(w)), nr=unknown.length;
      const idx=new Map(unknown.map((w,j)=>[w,j]));
      const a=unknown.map(w=>{
        const row=Array(nr+1).fill(0);
        for(const [u,g] of graph.get(w)){
          row[idx.get(w)]+=g;if(locked.has(u))row[nr]+=g*locked.get(u);else row[idx.get(u)]-=g;
        }
        return row;
      });
      for(let j=0;j<nr;j++){
        let best=j;for(let k=j+1;k<nr;k++)if(Math.abs(a[k][j])>Math.abs(a[best][j]))best=k;
        [a[j],a[best]]=[a[best],a[j]];
        const h=a[j][j];if(Math.abs(h)<EPS)throw Error('Singulär delkrets');
        for(let k=j;k<=nr;k++)a[j][k]/=h;
        for(let l=0;l<nr;l++)if(l!==j){
          const q=a[l][j];for(let k=j;k<=nr;k++)a[l][k]-=q*a[j][k];
        }
      }
      unknown.forEach((w,j)=>values.set(w,a[j][nr]));
    }
    const delta=(a,b)=>group.get(a)===group.get(b)||(anchored.has(group.get(a))&&anchored.has(group.get(b)))?values.get(a)-values.get(b):null;
    const clean=x=>Math.abs(x)<EPS?0:x;
    const data={};let total=0;
    for(const [e,a,b,r] of loads){
      const U=clean(delta(a,b)??0),I=clean(U/r);
      data[e.id]={U,I,P:U*I,R:r};
      if(a===p)total+=I;
      if(b===p)total-=I;
    }
    for(const e of config.edges.filter(e=>e.id&&!data[e.id])){
      const v=delta(key(e.a),key(e.b));
      data[e.id]={U:v===null?null:clean(v),I:e.kind==='source'?clean(total):0,P:0,R:0};
    }
    // The ideal-link graph is a forest in the bridge grid. KCL on each
    // subtree gives the signed current through its one link to the parent.
    let wireFlows;
    if(config.exactFlow&&s.flow){
      const bonds=new Map(nodes.map(k=>[k,[]])), injections=new Map(nodes.map(k=>[k,0]));
      function deposit(a,b,i){
        a=point(a);b=point(b);injections.set(a,injections.get(a)-i);injections.set(b,injections.get(b)+i);
      }
      for(const e of config.edges){
        const a=point(e.a),b=point(e.b);
        if(short(e)){bonds.get(a).push([b,e,1]);bonds.get(b).push([a,e,-1]);}
        else if(e.kind==='lamp'||isR(e))deposit(e.a,e.b,data[e.id].I);
      }
      deposit(config.n,config.p,total);
      wireFlows=new Map();const seen=new Set();
      function traverse(k,back){
        seen.add(k);let net=injections.get(k);
        for(const [n,e,direction] of bonds.get(k)){
          if(e===back)continue;
          if(seen.has(n))throw Error('Tvetydig ström i idealledarslinga.');
          const child=traverse(n,e);net+=child;wireFlows.set(e,clean(-child*direction));
        }
        return net;
      }
      for(const k of nodes)if(!seen.has(k))traverse(k,null);
    }
    const flow=f=>f==='total'?clean(total):Array.isArray(f)?clean(f.reduce((x,k)=>x+(data[k]?.I??0),0)):data[f]?.I??0;
    return {data,total:clean(total),volts,flow,wireFlow:e=>wireFlows?.get(e)??flow(e.flow)};
  }
  return {configs,simple,levels,isR,solve,lampGlow};
});
