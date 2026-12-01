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
    const flow=f=>f==='total'?clean(total):Array.isArray(f)?clean(f.reduce((x,k)=>x+(data[k]?.I??0),0)):data[f]?.I??0;
    return {data,total:clean(total),volts,flow};
  }
  return {configs,isR,solve};
});
