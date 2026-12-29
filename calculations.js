/* SCM OpenTools: pure calculation functions, usable in browsers and Node.js. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SCM = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
  function number(v, label, min=0, max=1e12, integer=false) {
    requireValue(v !== '' && v !== null && v !== undefined && !(typeof v==='string' && !v.trim()), label+' is required.');
    const n=Number(v);
    requireValue(Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isInteger(n)), label+' must be '+(integer?'a whole number':'a number')+' between '+min+' and '+max+'.');
    return n;
  }
  const n = (v,k,label,min=0,max=1e12,integer=false) => number(v[k],label,min,max,integer);
  const fmt=(v,d=2)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:d});
  const money=v=>Number(v).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
  const metric=(label,value,detail='')=>({label,value,detail});
  const result=(metrics,advice,table=null)=>({metrics,advice,table});
  function kanban(v) {
    const daily=n(v,'daily','Daily consumption'), lead=n(v,'lead','Lead time',0.01), safety=n(v,'safety','Safety allowance',0,1000), pack=n(v,'pack','Pack quantity',1,1e9,true);
    const use=daily*lead, reserve=Math.ceil(use*safety/100), bin=Math.ceil((use+reserve)/pack)*pack;
    return result([metric('Quantity per bin',fmt(bin,0)+' pcs','Rounded up to a full supplier pack'),metric('Total two-bin capacity',fmt(2*bin,0)+' pcs'),metric('Lead-time demand',fmt(use)+' pcs'),metric('Safety allowance',fmt(reserve,0)+' pcs')], daily===0?'No demand is entered; this model recommends zero stock.':'When the working bin is empty, trigger replenishment and use the reserve bin. Replenishment must arrive before the reserve bin runs out.');
  }
  function reorder(v) {
    const mean=n(v,'mean','Average demand per day'), sd=n(v,'sd','Daily demand standard deviation'), lead=n(v,'lead','Average lead time',0.01), leadSd=n(v,'leadSd','Lead-time standard deviation'), on=n(v,'on','On hand'), inbound=n(v,'inbound','Open inbound quantity'), back=n(v,'back','Backorders');
    const zvals={'90':1.2815515655,'95':1.644853627,'97.5':1.959963985,'99':2.326347874};
    const z=zvals[String(v.service)]; requireValue(z!==undefined,'Choose a supported service level.');
    const ss=Math.ceil(z*Math.sqrt(lead*sd*sd+mean*mean*leadSd*leadSd)), demand=mean*lead, rop=Math.ceil(demand+ss), ip=on+inbound-back;
    return result([metric('Reorder point',fmt(rop,0)+' pcs'),metric('Safety stock',fmt(ss,0)+' pcs'),metric('Expected lead-time demand',fmt(demand)+' pcs'),metric('Inventory position',fmt(ip)+' pcs')],ip<=rop?'Replenishment review recommended: inventory position is at or below the reorder point.':'Inventory position is above the reorder point. Continue monitoring demand and inbound orders.');
  }
  function scorecard(v) {
    const received=n(v,'received','Units received',1,1e12,true), defects=n(v,'defects','Defective units',0,received,true), deliveries=n(v,'deliveries','Deliveries assessed',1,1e9,true), ontime=n(v,'ontime','On-time deliveries',0,deliveries,true), cost=n(v,'cost','Cost score',0,100), response=n(v,'response','Responsiveness score',0,100);
    const scores=[100*(received-defects)/received,100*ontime/deliveries,cost,response], weights=['wq','wd','wc','wr'].map(k=>n(v,k,'Weight',0,100));
    const total=weights.reduce((a,b)=>a+b,0); requireValue(Math.abs(total-100)<1e-7,'All four weights must add up to 100%.');
    const contributions=scores.map((s,i)=>s*weights[i]/100), weighted=contributions.reduce((a,b)=>a+b,0);
    return result([metric('Weighted supplier score',fmt(weighted,1)+' / 100'),metric('On-time delivery',fmt(scores[1],1)+'%'),metric('Defective PPM',fmt(1e6*defects/received,0)),metric('Quality acceptance',fmt(scores[0],2)+'%')], 'Review the individual dimensions and compare suppliers using the same definitions, sample period and weights. This score is not a supplier qualification or approval decision.',{headers:['Dimension','Score / 100','Weight %','Weighted points'],rows:['Quality','Delivery','Cost','Responsiveness'].map((name,i)=>[name,fmt(scores[i]),fmt(weights[i]),fmt(contributions[i])])});
  }
  function rfq(v) {
    const qty=n(v,'qty','Required quantity',1,1e9,true), maxLead=n(v,'maxLead','Required lead time',1);
    const rows=[];
    for(let i=1;i<=3;i++) {
      const name=String(v['name'+i]||'').trim();
      if(!name) {requireValue(i>1,'Enter at least one supplier name.');continue;}
      requireValue(!rows.some(r=>r.name.toLowerCase()===name.toLowerCase()),'Supplier names must be distinct.');
      const price=n(v,'price'+i,name+' unit price'), freight=n(v,'freight'+i,name+' total freight'), fixed=n(v,'fixed'+i,name+' fees'), moq=n(v,'moq'+i,name+' MOQ',1,1e9,true), lead=n(v,'days'+i,name+' lead time',0);
      const ordered=Math.max(qty,moq), total=ordered*price+freight+fixed, approved=v['approved'+i]==='yes', eligible=approved&&lead<=maxLead;
      rows.push({name,ordered,total,lead,approved,eligible,unit:total/qty});
    }
    const eligible=rows.filter(r=>r.eligible).sort((a,b)=>a.total-b.total||a.lead-b.lead);
    const best=eligible[0];
    return result([metric('Lowest eligible quote',best?best.name:'No eligible quote'),metric('Total purchase cost',best?money(best.total):'—'),metric('Cost per required unit',best?money(best.unit):'—'),metric('Eligible suppliers',eligible.length+' / '+rows.length)],best?'Compare '+best.name+' with the other eligible suppliers. Confirm quality, certifications, terms and actual approval status before issuing a PO.':'No entered quote meets the approval and lead-time constraints. Review with purchasing; no award recommended.',{headers:['Supplier','Order qty','Total cost','Cost / required pc','Lead days','Status'],rows:rows.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||a.total-b.total).map(r=>[r.name,fmt(r.ordered,0),money(r.total),money(r.unit),fmt(r.lead),!r.approved?'Not approved':r.eligible?'Eligible':'Lead time exceeds target'])});
  }
  function batch(v) {
    const demand=n(v,'demand','Horizon demand',1,1e9,true), period=n(v,'period','Horizon days',1,36500), setup=n(v,'setup','Fixed cost per batch'), unit=n(v,'unit','Variable processing cost per piece'), value=n(v,'value','Inventory value per piece'), carry=n(v,'carry','Annual holding rate',0,1000), min=n(v,'min','Minimum batch',1,demand,true), max=n(v,'max','Maximum batch',min,demand,true), increment=n(v,'increment','Batch increment',1,demand,true), throughput=n(v,'throughput','Processing capacity per day',0.01);
    requireValue(Math.floor((max-min)/increment)+1<=5000,'Limit the number of candidate sizes to 5,000 by increasing the increment.');
    const sizes=[];for(let b=min;b<=max;b+=increment)sizes.push(b);if(sizes.at(-1)!==max)sizes.push(max);
    const options=sizes.map(b=>{
      const batches=Math.ceil(demand/b), full=Math.floor(demand/b), remainder=demand%b;
      // Demand-weighted cycle stock for full batches and final remainder.
      const avg=(full*b*b+remainder*remainder)/(2*demand);
      const fixed=batches*setup, holding=avg*value*(carry/100)*period/365, variable=demand*unit;
      return {b,batches,avg,fixed,holding,variable,total:fixed+holding+variable,days:b/throughput};
    });
    const ranked=[...options].sort((a,b)=>a.total-b.total||a.b-b.b), best=ranked[0], baseline=options.at(-1), savings=baseline.total-best.total;
    const top=ranked.slice(0,7);if(!top.includes(baseline)) top.push(baseline);
    return result([metric('Lowest-cost candidate',fmt(best.b,0)+' pcs','Best of '+options.length+' evaluated sizes'),metric('Estimated horizon cost',money(best.total)),metric('Batches required',fmt(best.batches,0)),metric('Savings vs largest batch',money(savings))],(demand/throughput>period?'Capacity warning: total processing days exceed the horizon. ':'')+'This is a cost comparison, not a finite-capacity schedule. Confirm batch minimums, due dates, scrap, shared resources and process constraints separately.',{headers:['Batch pcs','Batches','Fixed cost','Holding cost','Variable cost','Total cost','Days / full batch'],rows:top.map(r=>[fmt(r.b,0),fmt(r.batches,0),money(r.fixed),money(r.holding),money(r.variable),money(r.total),fmt(r.days)])});
  }
  function receiving(v) {
    const hours=['unload','queue','inspect','system','putaway'].map((k,i)=>n(v,k,['Unload/count time','QC queue','Inspection time','System posting','Putaway time'][i])), target=n(v,'target','Target hours',0.01);
    const total=hours.reduce((a,b)=>a+b,0), max=Math.max(...hours), labels=['Unload / count','QC queue','Inspection','System posting','Putaway'], biggest=labels[hours.indexOf(max)];
    return result([metric('Dock-to-stock elapsed time',fmt(total)+' hrs'),metric('Largest stage',total===0?'None':biggest),metric('Target variance',fmt(total-target)+' hrs','Positive means over target'),metric('QC waiting share',total?fmt(hours[1]*100/total,1)+'%':'0%')],total>target?'Elapsed time exceeds the target. Start by investigating the largest time component, then verify why it occurs.':'This example meets the entered target. Track repeated receipts to assess consistency.',{headers:['Stage','Hours','Share of total'],rows:labels.map((name,i)=>[name,fmt(hours[i]),fmt(total?hours[i]*100/total:0,1)+'%'])});
  }
  function capacity(v) {
    const machines=n(v,'machines','Machines',1,10000,true), hours=n(v,'hours','Scheduled hours per machine'), days=n(v,'days','Working days',1,36500,true), availability=n(v,'availability','Availability',0,100), cycle=n(v,'cycle','Cycle time (seconds)',0.001), yieldPct=n(v,'yield','First-pass yield',0,100), demand=n(v,'demand','Required good parts',0,1e12,true);
    requireValue(hours<=24,'Scheduled hours per machine per day cannot exceed 24.');
    const planned=machines*hours*days, run=planned*availability/100, gross=Math.floor(run*3600/cycle), good=Math.floor(gross*yieldPct/100), short=good-demand;
    const required=availability>0&&yieldPct>0?demand*cycle/3600/(availability/100)/(yieldPct/100):null;
    return result([metric('Estimated good parts',fmt(good,0)+' pcs'),metric('Capacity surplus / gap',fmt(short,0)+' pcs'),metric('Estimated run hours',fmt(run)+' hrs'),metric('Scheduled machine-hours needed',required===null?'Not feasible with zero availability/yield':fmt(required)+' hrs')],short>=0?'Estimated capacity covers demand with the entered assumptions. Validate machine eligibility and resource calendars.':'Estimated capacity is below demand. Consider cycle-time, setup, yield and machine availability constraints before reallocating work.');
  }
  function otd(v) {
    const due=n(v,'due','Orders due',1,1e12,true), on=n(v,'on','On-time completed orders',0,due,true), late=n(v,'late','Late completed orders',0,due,true), target=n(v,'target','OTD target',0,100);
    requireValue(on+late<=due,'On-time and late completed orders cannot exceed orders due.');
    const open=due-on-late, percent=on/due*100, needed=Math.max(0,Math.ceil(due*target/100-1e-9)-on);
    return result([metric('On-time delivery',fmt(percent,1)+'%'),metric('Late completed',fmt(late,0)),metric('Open past-due orders',fmt(open,0)),metric('Target variance',fmt(percent-target,1)+' pp')],percent>=target?'The period meets its target. Maintain consistent cutoff and delivery definitions.':'The period is below target by '+fmt(target-percent,1)+' percentage points ('+needed+' additional on-time completions would have been required). Past lateness cannot be reversed.',{headers:['Status','Orders','Share'],rows:[['On time',on,fmt(percent,1)+'%'],['Late complete',late,fmt(late/due*100,1)+'%'],['Open past due',open,fmt(open/due*100,1)+'%']]});
  }
  function eoq(v) {
    const demand=n(v,'demand','Annual demand',1), order=n(v,'order','Order cost',.01), holding=n(v,'holding','Annual holding cost per unit',.01);
    const q=Math.sqrt(2*demand*order/holding), whole=Math.max(1,Math.round(q)), annual=demand/whole*order+whole/2*holding;
    return result([metric('Suggested order quantity',fmt(whole,0)+' units'),metric('Estimated orders per year',fmt(demand/whole)),metric('Average cycle inventory',fmt(whole/2)+' units'),metric('Annual ordering + holding cost',money(annual))],'Compare with supplier minimums, pack sizes and available storage. The calculated quantity is not a purchase authorization.');
  }
  function turnover(v) {
    const cogs=n(v,'cogs','Cost of goods sold'), start=n(v,'start','Opening inventory'), end=n(v,'end','Closing inventory'), days=n(v,'days','Period days',1,3660,true);
    const avg=(start+end)/2; requireValue(avg>0,'Average inventory must be greater than zero.'); const turns=cogs/avg;
    return result([metric('Inventory turnover',fmt(turns)+' turns'),metric('Days inventory outstanding',turns>0?fmt(days/turns)+' days':'Not defined'),metric('Average inventory value',money(avg)),metric('COGS for period',money(cogs))],'Compare periods with the same costing basis and duration. Low turnover may reflect slow-moving stock, seasonality or deliberate buffers.');
  }
  function abc(v) {
    const a=n(v,'a','A cutoff (%)',1,99), b=n(v,'b','A+B cutoff (%)',a,100); requireValue(b>a,'The A+B cutoff must exceed the A cutoff.');
    const lines=String(v.items??'').trim().split(/\r?\n/).filter(x=>x.trim());
    requireValue(lines.length>=1&&lines.length<=1000,'Enter 1–1000 SKU rows.');
    const names=new Set();
    const items=lines.map((line,i)=>{const parts=line.trim().split(',').map(s=>s.trim());requireValue(parts.length===3&&parts[0], 'Row '+(i+1)+': enter SKU, annual units, unit cost.');
      const [sku,qty,cost]=parts;requireValue(!names.has(sku.toLowerCase()),'Duplicate SKU: '+sku); names.add(sku.toLowerCase());const units=number(qty,'Row '+(i+1)+' units'), unit=number(cost,'Row '+(i+1)+' cost');return {sku,units,unit,value:units*unit};});
    items.sort((x,y)=>y.value-x.value||x.sku.localeCompare(y.sku));const total=items.reduce((s,x)=>s+x.value,0);requireValue(total>0,'Total annual usage value must be greater than zero.');
    let cum=0;const counts={A:0,B:0,C:0};const rows=items.map(x=>{const before=cum/total*100;let cls=x.value===0?'C':before<a-1e-9?'A':before<b-1e-9?'B':'C';cum+=x.value;counts[cls]++;return [x.sku,fmt(x.units),money(x.unit),money(x.value),fmt(cum/total*100,2)+'%',cls];});
    return result([metric('Total annual usage value',money(total)),metric('Class A SKUs',fmt(counts.A,0)),metric('Class B SKUs',fmt(counts.B,0)),metric('Class C SKUs',fmt(counts.C,0))],'Prioritize cycle counts, purchasing review and controls by class. This convention assigns the cutoff-crossing SKU to the preceding class; it may exceed the threshold.',{headers:['SKU','Annual units','Unit cost','Annual usage value','Cumulative share','Class'],rows});
  }
  function leadtime(v) {
    const labels=['Order processing','Supplier preparation','Transit','Receiving / inspection','Putaway'];const hours=['order','supplier','transit','receiving','putaway'].map((k,i)=>n(v,k,labels[i]));const total=hours.reduce((s,x)=>s+x,0);const target=n(v,'target','Target days',0);const i=hours.indexOf(Math.max(...hours));
    return result([metric('End-to-end lead time',fmt(total)+' days'),metric('Largest stage',total?labels[i]:'None'),metric('Variance to target',fmt(total-target)+' days'),metric('Longest-stage share',total?fmt(hours[i]/total*100)+'%':'0%')],total>target?'Identify and reduce the largest controllable delay before changing safety stock assumptions.':'The entered lead time meets the target.',{headers:['Sequential stage','Days'],rows:labels.map((x,i)=>[x,fmt(hours[i])])});
  }
  const dims=(v,keys=['length','width','height'])=>keys.map(k=>n(v,k,k,.001,1e7));
  const cubic=(d)=>d.reduce((a,b)=>a*b,1);
  function cbm(v) {
    const d=dims(v), qty=n(v,'qty','Packages',1,1e9,true), factor={'cm':.01,'in':.0254,'m':1}[v.unit];requireValue(factor,'Select a supported dimension unit.');
    const volume=cubic(d.map(x=>x*factor)), total=volume*qty;
    return result([metric('Shipment volume',fmt(total,4)+' m³'),metric('Per package volume',fmt(volume,4)+' m³'),metric('Total cubic feet',fmt(total/0.028316846592,3)+' ft³'),metric('Packages',fmt(qty,0))],'Use external package dimensions including packaging. Calculate mixed carton sizes separately and sum their volumes.');
  }
  function dimensional(v) {
    const d=dims(v), actual=n(v,'actual','Actual weight per carton',.001), divisor=n(v,'divisor','Carrier dimensional divisor',.001), qty=n(v,'qty','Cartons',1,1e9,true), inc=n(v,'increment','Billing rounding increment',.001);
    const raw=cubic(d)/divisor, rounded=Math.ceil(Math.max(raw,actual)/inc-1e-10)*inc;
    return result([metric('Total billable weight',fmt(rounded*qty,3)+' lb'),metric('Raw dimensional weight/carton',fmt(raw,3)+' lb'),metric('Actual weight/carton',fmt(actual,3)+' lb'),metric('Billable weight/carton',fmt(rounded,3)+' lb')],raw>actual?'Dimensional weight drives the estimate. Check carrier-specific rounding, surcharges and measurement rules.':'Actual weight drives the estimate. Confirm carrier contract and billing increment.');
  }
  function bestFit(space,box,rotate=true) {
    const [a,b,c]=box;const perms=rotate?[[a,b,c],[b,a,c],[a,c,b],[c,a,b],[b,c,a],[c,b,a]]:[[a,b,c],[b,a,c]];
    return perms.map(p=>({p,counts:space.map((s,i)=>Math.floor(s/p[i]+1e-10))})).map(x=>({...x,count:cubic(x.counts)})).sort((a,b)=>b.count-a.count)[0];
  }
  function container(v) {
    const space=dims(v,['insideL','insideW','insideH']), box=dims(v), payload=n(v,'payload','Available payload (kg)'), weight=n(v,'weight','Carton gross weight (kg)',.001), rotate=v.rotate==='yes';requireValue(['yes','no'].includes(v.rotate),'Select rotation option.');
    const best=bestFit(space,box,rotate), massLimit=Math.floor(payload/weight), fit=Math.min(best.count,massLimit), utilization=fit*cubic(box)/cubic(space)*100;
    return result([metric('Estimated carton capacity',fmt(fit,0)+' cartons'),metric('Uniform grid capacity',fmt(best.count,0)),metric('Payload-limited capacity',fmt(massLimit,0)),metric('Volume occupied',fmt(utilization)+'%')],(fit===0?'No carton fits within the entered constraints. ':best.count<=massLimit?'Uniform grid dimensions are limiting. ':'Payload is limiting. ')+'Not a load plan: verify door opening, stackability, distribution, securing, clearances and equipment ratings.',{headers:['Orientation (cm)','Length × width × height counts'],rows:[[best.p.join(' × '),best.counts.join(' × ')]]});
  }
  function pallet(v) {
    const space=dims(v,['palletL','palletW','loadH']), box=dims(v), payload=n(v,'payload','Net carton payload (kg)'), weight=n(v,'weight','Carton gross weight (kg)',.001);
    const best=bestFit(space,box,false), fit=Math.min(best.count,Math.floor(payload/weight)), layer=best.counts[0]*best.counts[1];
    return result([metric('Estimated cartons per pallet',fmt(fit,0)),metric('Cartons per full layer',fmt(layer,0)),metric('Maximum full layers (height)',fmt(best.counts[2],0)),metric('Total carton weight',fmt(fit*weight)+' kg')],'Upright cartons only; compares two uniform layer orientations with no overhang. Partial final layers may be unstable. Verify pallet and carton strength, load securing and actual equipment ratings.');
  }
  function density(v) {
    const d=dims(v), weight=n(v,'weight','Gross package weight (lb)',.001), qty=n(v,'qty','Identical packages',1,1e9,true), ft=cubic(d)/1728, lbft=weight/ft;
    return result([metric('Freight density',fmt(lbft,3)+' lb/ft³'),metric('Volume per package',fmt(ft,3)+' ft³'),metric('Shipment volume',fmt(ft*qty,3)+' ft³'),metric('Shipment gross weight',fmt(weight*qty,2)+' lb')],'Density is one freight classification factor. Confirm the applicable commodity code, handling, liability and stowability with NMFTA or your carrier; this tool does not assign a binding class.');
  }
  function emissions(v) {
    const mass=n(v,'mass','Cargo mass (kg)'), distance=n(v,'distance','Distance (km)'), factor=n(v,'factor','Emission factor (g CO2e/t-km)');const tkm=mass/1000*distance, kg=tkm*factor/1000;
    return result([metric('Estimated shipment emissions',fmt(kg,3)+' kg CO2e'),metric('Transport activity',fmt(tkm,3)+' t-km'),metric('Emissions in tonnes',fmt(kg/1000,5)+' t CO2e'),metric('Factor applied',fmt(factor)+' g/t-km')],'Use a verified factor for the transport mode, geography, vehicle and reporting boundary. The example factor is fictional, not a default real-world emission factor.');
  }
  function fuel(v) {
    const line=n(v,'line','Base linehaul cost'), rate=n(v,'rate','Contract surcharge rate (%)',0,1000), fees=n(v,'fees','Other fixed fees');
    const surcharge=line*rate/100;
    return result([metric('Total freight estimate',money(line+surcharge+fees)),metric('Fuel surcharge',money(surcharge)),metric('Base linehaul',money(line)),metric('Other fees',money(fees))],'Use the actual surcharge percentage from your contract or carrier table; diesel-index thresholds and per-mile formulas are carrier-specific.');
  }
  function landed(v) {
    const qty=n(v,'qty','Units purchased',1,1e9,true), unit=n(v,'unit','Unit purchase price'), freight=n(v,'freight','Inbound freight'), insurance=n(v,'insurance','Insurance'), customs=n(v,'customs','Entered customs value'), rate=n(v,'rate','Entered duty rate (%)',0,1000), other=n(v,'other','Other costs'), duty=customs*rate/100, total=qty*unit+freight+insurance+duty+other;
    return result([metric('Estimated landed cost per unit',money(total/qty)),metric('Total landed cost',money(total)),metric('Entered-duty estimate',money(duty)),metric('Added cost per unit',money((total-qty*unit)/qty))],'Enter applicable customs value, tariff rate and fees confirmed with your broker or official tariff source. No automatic duty, tax, trade-remedy or customs classification determination.');
  }
  function truckcompare(v) {
    const qty=n(v,'qty','Pallets to ship',1,1e6,true), truckcap=n(v,'truckcap','Pallets per truck',1,1e6,true), tl=n(v,'tl','All-in truckload cost per truck'), ltl=n(v,'ltl','LTL cost per pallet'), base=n(v,'base','LTL base fee'), trucks=Math.ceil(qty/truckcap), truckcost=trucks*tl, ltlcost=base+qty*ltl, diff=Math.abs(truckcost-ltlcost);
    return result([metric('Lower quoted cost',truckcost===ltlcost?'Equal':truckcost<ltlcost?'Truckload':'LTL'),metric('Truckload total',money(truckcost)),metric('LTL total',money(ltlcost)),metric('Cost difference',money(diff))],'At '+fmt(trucks,0)+' truck(s), compare capacity, transit, accessorial charges and quote terms. LTL is modeled with a simple base fee plus linear per-pallet rate, not a tariff.');
  }

  function csv(rows) {
    const sanitize=v=>{let s=String(v??'');if(/^[\s\u0000-\u001F]*[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    return rows.map(r=>r.map(sanitize).join(',')).join('\r\n');
  }
  return {kanban,reorder,scorecard,rfq,batch,receiving,capacity,otd,eoq,turnover,abc,leadtime,cbm,dimensional,container,pallet,density,emissions,fuel,landed,truckcompare,csv};
});
