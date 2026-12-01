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
