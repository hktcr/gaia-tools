'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {solve,configs,isR}=require('./circuit.js');
const near=(x,y,n)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-8,n+': '+x+' != '+y);
function expected(view,s) {
  const b=s.bypass, o=s.open, v=s.on?12:0,adj=b?0:s.adjustable, fixed=b?0:12, ntc=b?0:s.warm?8:24;
  if(view==='series') {
    const i=Object.values(o).some(Boolean)?0:v/(4*12+fixed+adj);
    return {i,lamps:[i,i,i,i]};
  }
  if(view==='parallel') {
    const is=[12+fixed,12,12+adj,12+ntc].map((r,i)=>o.S5||o['S'+(i+1)]?0:v/r);
    return {i:is.reduce((a,b)=>a+b,0),lamps:is};
  }
  const weights=[24,12+fixed,12+adj+ntc].map((r,i)=>o.S1||o.S5||o['S'+(i+2)]?0:1/r);
  const conductance=weights.reduce((a,b)=>a+b,0), eq=conductance?v/(1+12*conductance):0;
  const [a,b0,c]=weights.map(w=>w*eq),i=a+b0+c;
  return {i,lamps:[i,a,a,b0,c]};
}
test('all switch states obey independent series and parallel equivalents, including bypass and power-off',()=>{
  let checked=0;
  for(const [view,config] of Object.entries(configs)){
    const switches=config.edges.filter(e=>e.kind==='switch');
    for(let i=0;i<2**switches.length;i++)for(const bypass of [true,false])for(const on of [true,false])for(const warm of [true,false])for(const adjustable of [4,16,32]){
      const open=Object.fromEntries(switches.map((e,j)=>[e.id,Boolean(i&(1<<j))]));const s={open,bypass,on,warm,adjustable};
      const model=solve(config,s), e=expected(view,s);
      near(model.total,e.i,view);
      for(const [k,i0] of e.lamps.entries()){
        const a=model.data['L'+(k+1)];near(a.I,i0,view);near(a.U,i0*12,view);near(a.P,i0*i0*12,view);
      }
      near(model.data.B.U,on?12:0,view);
      if(bypass)for(const e0 of config.edges.filter(isR))near(model.data[e0.id].U,0,view);
      for(const e0 of switches)if(!open[e0.id])near(model.data[e0.id].U,0,view);
      const loadP=config.edges.filter(e0=>e0.kind==='lamp'||isR(e0)).reduce((acc,e0)=>acc+model.data[e0.id].P,0);
      near(loadP,model.volts*model.total,view+' energibalans');
      for(const x of config.meters)assert.ok(Number.isFinite(model.flow(x.i)));
      checked++;
    }
  }
  assert.equal(checked,1728);
});
test('one open series switch can have the full voltage and isolated islands are not given fictional voltage',()=>{
  near(solve(configs.series,{open:{S1:true}}).data.S1.U,12,'öppen brytare');
  const g=solve(configs.series,{open:{S1:true,S2:true}});
  assert.equal(g.data.S1.U,null);near(g.data.L1.U,0,'lampan i flytande del');
});
test('simple circuits provide exact comparable lamp powers and one fixed glow scale',()=>{
 const {simple,lampGlow}=require('./circuit.js');
 const want={series:[3,3],parallel:[12,12],mix:[4/3,4/3,16/3]};
 for(const [k,target] of Object.entries(want)){
   const c=simple[k],m=solve(c,{on:true});
   target.forEach((p,i)=>near(m.data['L'+(i+1)].P,p,k+' lamp '+(i+1)));
   for(const s of [{on:false},{open:{[k==='series'?'S1':'S3']:true}}]){
     const d=solve(c,s);for(const e of c.edges.filter(x=>x.kind==='lamp'))near(d.data[e.id].P,0,k+' off');
   }
 }
 near(lampGlow(3),.5,'stable scale');near(lampGlow(12),1,'12 W reference');near(lampGlow(0),0,'dark');
 assert.ok(lampGlow(.01)>0&&lampGlow(.01)<lampGlow(1));
});

test('medium and very large rows agree with independent reductions for all switches and resistor states',()=>{
  const {levels}=require('./circuit.js');
  let checked=0;
  for(const level of ['medium','huge'])for(const view of ['series','parallel','mix']){
    const g=levels[level][view], big=level==='huge', series=view==='series', mixed=view==='mix';
    const switches=g.edges.filter(x=>x.kind==='switch');
    const rows=big?[1,2,3,4,5,3,2]:[1,2,3,2];
    assert.equal(g.edges.filter(x=>x.kind==='lamp').length,series?(big?16:8):rows.reduce((a,b)=>a+b)+(mixed?1:0));
    assert.equal(new Set(g.edges.filter(x=>x.id).map(x=>x.id)).size,g.edges.filter(x=>x.id).length);
    assert.ok(g.edges.every(x=>x.a[0]===x.b[0]||x.a[1]===x.b[1]),'orthogonal diagram');
    for(let mask=0;mask<2**switches.length;mask++)for(const bypass of [false,true])for(const on of [false,true])for(const warm of [false,true])for(const adjustable of [4,16,32]){
      const open=Object.fromEntries(switches.map((e,i)=>[e.id,Boolean(mask&(1<<i))]));
      const m=solve(g,{open,bypass,on,warm,adjustable}), E=on?12:0;
      const add=[12,adjustable,warm?8:24].map(x=>bypass?0:x);
      const loadIds=g.edges.filter(x=>x.kind==='lamp'||isR(x)).map(x=>x.id);
      let total=0;
      const check=(id,i)=>{near(m.data[id].I,i,id+' I');near(m.data[id].U,i*12,id+' U');near(m.data[id].P,12*i*i,id+' P');};
      if(series){
        const count=big?16:8;
        total=switches.some(x=>open[x.id])?0:E/(12*count+add[0]+add[1]+(big?add[2]:0));
        for(let l=1;l<=count;l++)check('L'+l,total);
        near(m.data.R1.U,total*add[0],'R1 V');near(m.data.R2.U,total*add[1],'R2 V');
        if(big)near(m.data.R3.U,total*add[2],'R3 V');
      }else{
        const G=rows.map((count,j)=>open.SH||open['S'+(j+1)]?0:1/(12*count+(j===1?add[0]:j===2?add[1]:j===rows.length-1?add[2]:0)));
        const conductance=G.reduce((a,b)=>a+b,0), across=E/(1+(mixed?12:0)*conductance);
        total=across*conductance;
        let l=0;
        G.forEach((weight,j)=>{
          const i=weight*across;
          near(m.flow(g.meters[j+1].i),i,'A gren '+(j+1));
          for(let k=0;k<rows[j];k++)check('L'+(++l),i);
          if(j===1||j===2||j===rows.length-1){
            const k=j===1?0:j===2?1:2;
            near(m.data['R'+(k+1)].U,i*add[k],'grenresistorns V');
          }
        });
        if(mixed)check('LG',total);
      }
      near(m.total,total,'total I');near(m.data.B.U,E,'källan V');
      near(loadIds.reduce((total,id)=>total+m.data[id].P,0),E*total,'energibalans');
      for(const {id} of switches)if(!open[id])near(m.data[id].U,0,'sluten brytare V');
      checked++;
    }
  }
  assert.equal(checked,14112);
});
test('very large parallel exposes bright, weak and off on one common scale',()=>{
  const {levels,lampGlow}=require('./circuit.js');
  const c=levels.huge.parallel, d=solve(c,{bypass:true});
  near(d.data.L1.P,12,'en lampa');near(d.data.L2.P,3,'två i grenen');near(d.data.L11.P,.48,'fem i grenen');
  assert.ok(lampGlow(12)>lampGlow(3)&&lampGlow(3)>lampGlow(.48)&&lampGlow(.48)>lampGlow(0));
  const opened=solve(c,{bypass:true,open:{S5:true}});
  near(opened.data.L11.P,0,'öppen gren');near(opened.data.L1.P,12,'annan gren oförändrad');
  const m=levels.huge.mix,a=solve(m,{bypass:true}),b=solve(m,{bypass:true,open:{S1:true}});
  assert.ok(a.data.LG.P>b.data.LG.P&&a.data.L2.P<b.data.L2.P,'serie-lampan tappar effekt, annan gren ökar');
});
