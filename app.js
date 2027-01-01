'use strict';
const main=document.getElementById('main');
const icons={
 inventory:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
 purchasing:'<path d="M3 4h2l2.5 13h11L21 7H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',
 operations:'<path d="M3 21V10l6 4V8l6 4V3h4l2 18Z"/><path d="M7 18h2m3 0h2m3 0h2"/>',
 receiving:'<path d="M3 7 12 3l9 4v10l-9 4-9-4Z"/><path d="m3 7 9 4 9-4m-9 4v10m-4-16 9 4"/>',
 shipping:'<path d="M2 5h13v12H2zM15 9h4l3 4v4h-7"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const F=(key,label,example,opt={})=>({key,label,example,type:'number',min:0,...opt});
const select=(key,label,example,options)=>F(key,label,example,{type:'select',options});
const group=label=>({group:label});
function quote(i,nm,price,freight,fixed,moq,days,approved){
 return [group('Supplier '+i),F('name'+i,'Supplier name',nm,{type:'text',full:true,optional:i>1}),F('price'+i,'Unit price ($)',price,{step:'0.01',optional:i>1}),F('freight'+i,'Total freight ($)',freight,{step:'0.01',optional:i>1}),F('fixed'+i,'Other fixed fees ($)',fixed,{step:'0.01',optional:i>1}),F('moq'+i,'MOQ (pcs)',moq,{min:1,step:1,optional:i>1}),F('days'+i,'Lead time (days)',days,{optional:i>1}),select('approved'+i,'Approved supplier?',approved,[['yes','Yes'],['no','No']])];
}
const tools=[
 {id:'kanban',category:'Inventory',icon:'inventory',name:'Two-bin Kanban',desc:'Size replenishment bins for consumables and repeat-use materials.',fields:[F('daily','Average daily usage (pcs)',20,{step:'0.01'}),F('lead','Replenishment lead time (days)',7,{min:.01,step:'0.01'}),F('safety','Safety allowance (%)',25,{max:1000,step:'0.1'}),F('pack','Supplier pack quantity (pcs)',10,{min:1,step:1})],method:'Lead-time demand = average daily usage × replenishment days. Safety allowance = ceil(lead-time demand × allowance %). Each bin = round up (demand + safety allowance) to a supplier pack. Total capacity = 2 × bin quantity.',limits:'Assumes equal-sized bins, average demand, consistent replenishment timing, and a percentage-based buffer. Not a statistical service-level model; validate bin sizes against actual consumption and order constraints.'},
 {id:'reorder',category:'Inventory',icon:'inventory',name:'Safety stock & reorder point',desc:'Estimate reorder triggers using demand and lead-time variability.',fields:[F('mean','Average daily demand (pcs)',40,{step:'0.01'}),F('sd','Daily demand standard deviation',8,{step:'0.01'}),F('lead','Average lead time (days)',10,{min:.01,step:'0.01'}),F('leadSd','Lead-time standard deviation (days)',2,{step:'0.01'}),select('service','Target cycle service level','95',[['90','90%'],['95','95%'],['97.5','97.5%'],['99','99%']]),group('Inventory position'),F('on','On-hand quantity (pcs)',350,{step:'0.01'}),F('inbound','Open inbound quantity (pcs)',100,{step:'0.01'}),F('back','Backorders (pcs)',30,{step:'0.01'})],method:'Safety stock = ceil(z × √(L × σd² + μd² × σL²)). Reorder point = ceil(average daily demand × mean lead time + safety stock). Inventory position = on hand + inbound − backorders. Trigger review at or below the reorder point.',limits:'Assumes independent, stationary daily demand and lead-time variation, approximately normal lead-time demand, and consistent time units. Cycle service level is not fill rate. This does not determine order size.'},
 {id:'scorecard',category:'Purchasing',icon:'purchasing',name:'Supplier scorecard',desc:'Evaluate suppliers with consistent quality, delivery, cost and service weights.',fields:[F('received','Units received',10000,{min:1,step:1}),F('defects','Defective units',35,{step:1}),F('deliveries','Deliveries assessed',60,{min:1,step:1}),F('ontime','On-time deliveries',54,{step:1}),F('cost','Cost score (0–100)',85,{max:100,step:'.1'}),F('response','Responsiveness score (0–100)',90,{max:100,step:'.1'}),group('Scoring weights (must total 100%)'),F('wq','Quality weight (%)',35,{max:100,step:'.1'}),F('wd','Delivery weight (%)',35,{max:100,step:'.1'}),F('wc','Cost weight (%)',20,{max:100,step:'.1'}),F('wr','Responsiveness weight (%)',10,{max:100,step:'.1'})],method:'Quality score = 100 × accepted units / received units. Delivery score = 100 × on-time deliveries / deliveries assessed. Defective PPM = defective units / received units × 1,000,000. Weighted supplier score = sum of score × relative weight.',limits:'Define cost and responsiveness scoring rubrics before comparing suppliers. Small sample sizes, severity of defects, supplier eligibility, corrective actions and certification requirements need separate review.'},
 {id:'rfq',category:'Purchasing',icon:'purchasing',name:'RFQ comparison',desc:'Compare quotations including freight, fixed fees, minimum quantities and constraints.',fields:[F('qty','Required quantity (pcs)',500,{min:1,step:1}),F('maxLead','Maximum acceptable lead time (days)',20,{min:1}),...quote(1,'Supplier A',8.5,150,50,500,15,'yes'),...quote(2,'Supplier B',7.9,450,100,600,18,'yes'),...quote(3,'Supplier C',8.1,80,0,500,25,'yes')],method:'Order quantity = greater of requirement and MOQ. Total purchase cost = order quantity × quoted unit price + freight + other fixed fees. Effective cost per required unit = total / required quantity. Lowest total cost among approved suppliers meeting maximum lead time is highlighted.',limits:'Enter the unit price applicable at the actual ordered quantity; does not model automatic tier pricing, currency conversion, duties, taxes, quality risk or payment terms. Blank Supplier B or C names omit those suppliers. All sample supplier names are fictional.'},
 {id:'batch',category:'Operations',icon:'operations',name:'Lean batch size optimizer',desc:'Compare batch dispatch costs, processing, and inventory carrying costs.',fields:[F('demand','Demand in planning horizon (pcs)',3600,{min:1,step:1}),F('period','Planning horizon (days)',30,{min:1,step:1}),F('setup','Fixed cost per batch ($)',250,{step:'.01',hint:'Setup, transport, minimum processing fees, etc.'}),F('unit','Variable processing cost / pc ($)',2.5,{step:'.01'}),F('value','Inventory value / pc ($)',18,{step:'.01'}),F('carry','Annual holding rate (%)',25,{max:1000,step:'.1'}),F('min','Smallest batch (pcs)',200,{min:1,step:1}),F('max','Largest batch (pcs)',3600,{min:1,step:1}),F('increment','Batch-size increment (pcs)',100,{min:1,step:1}),F('throughput','Daily processing capacity (pcs)',180,{min:.01,step:'.01'})],method:'For each tested batch size, lots = ceil(demand / batch). Average cycle stock is demand-weighted across full lots and the final remainder (sum of squared lot quantities / 2 / total demand). Cost = fixed costs + variable costs + average cycle stock × unit value × annual holding rate × horizon days / 365. Lowest tested total is highlighted; largest tested size is the comparison baseline.',limits:'Assumes even consumption, immediate replenishment in batches, and no backlog. Capacity is an indicative warning, not a scheduling optimization. No scrap, escalation, shared machine constraints or tiered purchasing unless represented separately in the inputs.'},
 {id:'receiving',category:'Receiving',icon:'receiving',name:'Dock-to-stock time',desc:'Identify where time is spent between physical arrival and available stock.',fields:[F('unload','Unload & count (hours)',.5,{step:'.01'}),F('queue','QC queue / waiting (hours)',10,{step:'.01'}),F('inspect','Inspection (hours)',1.5,{step:'.01'}),F('system','System posting (hours)',.25,{step:'.01'}),F('putaway','Putaway (hours)',.75,{step:'.01'}),F('target','Target dock-to-stock (hours)',8,{min:.01,step:'.01'})],method:'Elapsed time = sum of sequential stage durations. Target variance = elapsed − target. QC waiting share = QC queue / total elapsed time. The largest individual time component is identified.',limits:'Use non-overlapping elapsed stage durations from a single receipt or a consistently calculated average. Parallel activities must not be double-counted. This model does not calculate labor productivity.'},
 {id:'capacity',category:'Operations',icon:'operations',name:'Machine capacity planner',desc:'Compare required good parts against available machine hours, yield and cycle time.',fields:[F('machines','Equivalent machines',2,{min:1,step:1}),F('hours','Scheduled hours / machine / day',16,{max:24,step:'.01'}),F('days','Working days',20,{min:1,step:1}),F('availability','Run availability (%)',85,{max:100,step:'.1'}),F('cycle','Cycle time (seconds / pc)',120,{min:.001,step:'.001'}),F('yield','First-pass yield (%)',97,{max:100,step:'.1'}),F('demand','Required good parts',18000,{step:1})],method:'Scheduled machine-hours = machines × hours/day × days. Run hours = scheduled hours × availability. Gross units = floor(run hours × 3,600 / seconds per part). Good units = floor(gross units × yield). Capacity gap = good units − required units.',limits:'Assumes equivalent machines, one unit per cycle and achievable rate. Availability should include all relevant downtime and setup losses but not yield loss. Check staffing, tooling, eligibility, changeovers and finite-capacity constraints separately.'},
 {id:'otd',category:'Shipping',icon:'shipping',name:'On-time delivery analyzer',desc:'Measure performance against period targets and separate open late orders.',fields:[F('due','Orders due by cutoff',100,{min:1,step:1}),F('on','Orders completed on time',87,{step:1}),F('late','Orders completed late',8,{step:1}),F('target','OTD target (%)',95,{max:100,step:'.1'})],method:'OTD = orders completed on time ÷ all orders due by cutoff × 100. Open past-due = due − completed on time − completed late. Target variance = OTD % − target %. Every due order has one mutually exclusive status.',limits:'Use customer-requested or committed due dates consistently, with the reporting period closed at the cutoff. Use order or order-line level consistently; partial deliveries count as completed only when your defined completion condition is met.'},
 {id:'eoq',category:'Inventory',icon:'inventory',name:'Economic order quantity (EOQ)',desc:'Estimate a replenishment quantity that balances annual ordering and holding costs.',fields:[F('demand','Annual demand (units)',10000,{min:1}),F('order','Cost to place an order ($)',50,{min:.01}),F('holding','Annual holding cost per unit ($)',2,{min:.01})],method:'EOQ = sqrt(2 × annual demand × order cost / annual holding cost per unit). Round to nearest whole unit (minimum 1). Annual ordering cost = demand / quantity × order cost; holding cost = quantity / 2 × annual holding cost.',limits:'Assumes steady annual demand, fixed costs, immediate replenishment and no quantity discounts or shortages.'},
 {id:'turnover',category:'Inventory',icon:'inventory',name:'Inventory turnover',desc:'Measure inventory turns and average days of stock at cost.',fields:[F('cogs','Period cost of goods sold ($)',720000),F('start','Opening inventory value ($)',90000),F('end','Closing inventory value ($)',150000),F('days','Days in reporting period',365,{min:1,step:1})],method:'Average inventory = (opening + closing)/2. Turns = period COGS / average inventory. Days inventory outstanding = period days / turns when turns are positive.',limits:'Use cost values measured on the same basis and matching period. Opening/closing average can be distorted by seasonal fluctuations.'},
 {id:'abc',category:'Inventory',icon:'inventory',name:'ABC inventory classification',desc:'Rank SKUs by annual usage value to prioritize inventory controls.',fields:[F('items','SKU, annual units, unit cost ($) — one row per SKU','INSERT-A,1200,25\nBAR-B,400,40\nTAPE-C,500,8\nBOX-D,1000,1.5\nWIP-E,200,2',{type:'textarea',full:true,hint:'Paste comma-separated rows without a header. Up to 1,000 distinct SKUs; no commas in SKU names or values.'}),F('a','A cutoff (%)',80,{min:1,max:99}),F('b','Combined A+B cutoff (%)',95,{min:1,max:100})],method:'Annual usage value = annual units × unit cost. Sort descending and compute cumulative share. Classify using cumulative share before each item, so a threshold-crossing item stays in the earlier class. Zero-value items are C.',limits:'Use annual usage at cost, not revenue. Item criticality, lead time, risk and variability should be considered separately.'},
 {id:'leadtime',category:'Planning',icon:'operations',name:'End-to-end lead time',desc:'Decompose elapsed order-to-stock time and highlight the longest stage.',fields:[F('order','Order processing (days)',1),F('supplier','Supplier preparation (days)',8),F('transit','Transport (days)',3),F('receiving','Receiving / inspection (days)',2),F('putaway','Putaway (days)',.5),F('target','Target lead time (days)',12)],method:'Total = sum of nonoverlapping stage durations; variance = total minus target. Largest stage is the longest entered component.',limits:'Use one consistent day basis, calendar or working days. Overlapping activities require a different schedule calculation.'},
 {id:'cbm',category:'Warehousing',icon:'receiving',name:'Shipment volume (CBM)',desc:'Calculate cubic meters and cubic feet for identical packaged units.',fields:[select('unit','Dimension unit','cm',[['cm','Centimeters'],['in','Inches'],['m','Meters']]),F('length','External length',60,{min:.001}),F('width','External width',40,{min:.001}),F('height','External height',35,{min:.001}),F('qty','Identical packages',24,{min:1,step:1})],method:'Convert dimensions to meters, multiply length × width × height × quantity. Cubic feet = cubic meters / 0.028316846592.',limits:'Rectangular external bounding volume. Does not calculate container utilization, stacking or carrier dimensional weight.'},
 {id:'dimensional',category:'Shipping',icon:'shipping',name:'Dimensional weight',desc:'Estimate parcel billable weight with your carrier-specific divisor.',fields:[F('length','Carton length (in)',20,{min:.001}),F('width','Carton width (in)',16,{min:.001}),F('height','Carton height (in)',12,{min:.001}),F('actual','Actual weight per carton (lb)',18,{min:.001}),F('divisor','Contract dimensional divisor (in³/lb)',139,{min:.001,hint:'Illustrative example. Confirm your carrier contract.'}),F('increment','Billing weight increment (lb)',1,{min:.001}),F('qty','Identical cartons',5,{min:1,step:1})],method:'Dimensional weight = carton volume in cubic inches / entered divisor. Round the greater of actual and dimensional weight up to the billing increment per carton, then multiply by carton count.',limits:'Carrier-specific measurement rounding, minimums and surcharges vary. Enter the divisor and increment from your contract; example is not a carrier tariff.'},
 {id:'container',category:'Warehousing',icon:'receiving',name:'Container carton loading estimate',desc:'Estimate cartons in a rectangular cargo space using dimensions and payload.',fields:[group('Usable container dimensions'),F('insideL','Usable inside length (cm)',580,{min:.001}),F('insideW','Usable inside width (cm)',230,{min:.001}),F('insideH','Usable inside height (cm)',225,{min:.001}),F('payload','Available cargo payload (kg)',20000),group('Identical cartons'),F('length','Carton length (cm)',60,{min:.001}),F('width','Carton width (cm)',40,{min:.001}),F('height','Carton height (cm)',35,{min:.001}),F('weight','Gross carton weight (kg)',12,{min:.001}),select('rotate','Allow tipping carton onto other faces?','no',[['no','No — upright only'],['yes','Yes — all orientations']])],method:'For each allowed uniform axis-aligned orientation, multiply floor(usable dimension / carton dimension) along three axes. Choose the highest count; limit by floor(payload / carton weight).',limits:'Estimates only one uniform orientation, not mixed-orientation packing. Does not verify door clearance, handling, stability, floor loading, lashing, equipment dimensions or restrictions.'},
 {id:'pallet',category:'Warehousing',icon:'receiving',name:'Pallet carton capacity',desc:'Estimate upright carton capacity within pallet dimensions and weight limits.',fields:[F('palletL','Usable pallet length (cm)',121.92,{min:.001}),F('palletW','Usable pallet width (cm)',101.6,{min:.001}),F('loadH','Permitted carton load height excluding pallet (cm)',120,{min:.001}),F('payload','Net carton payload (kg)',800),F('length','Carton length (cm)',30,{min:.001}),F('width','Carton width (cm)',25,{min:.001}),F('height','Carton height (cm)',30,{min:.001}),F('weight','Gross carton weight (kg)',15,{min:.001})],method:'Compare both upright footprint orientations, with integer grid counts and full layers. Limit by available payload / carton gross weight, rounded down.',limits:'No overhang, mixed layer patterns, carton tipping or stability assessment. Confirm pallet load rating and stack strength.'},
 {id:'density',category:'Shipping',icon:'shipping',name:'Freight density',desc:'Compute pounds per cubic foot before confirming freight classification.',fields:[F('length','Package length (in)',48,{min:.001}),F('width','Package width (in)',40,{min:.001}),F('height','Package height (in)',36,{min:.001}),F('weight','Gross weight per package (lb)',600,{min:.001}),F('qty','Identical packages',2,{min:1,step:1})],method:'Cubic feet = length × width × height / 1,728. Density = gross pounds / cubic feet.',limits:'Density is not a complete freight class determination. Confirm commodity classification, handling, stowability and liability with NMFTA or the carrier.'},
 {id:'emissions',category:'Shipping',icon:'shipping',name:'Freight emissions estimate',desc:'Use a verified transport-specific emission factor to estimate shipment CO2e.',fields:[F('mass','Cargo mass (kg)',1500),F('distance','Transport distance (km)',800),F('factor','Emission factor (g CO2e per tonne-km)',100,{hint:'Fictional example only. Replace with a verified factor.'})],method:'Transport activity (tonne-km) = cargo kg / 1,000 × distance km. Estimated kg CO2e = activity × entered g CO2e/tonne-km / 1,000.',limits:'User-supplied factor must match scope, mode, load allocation and reporting boundary. Does not provide verified carrier or mode-specific emission factors.'},
 {id:'fuel',category:'Shipping',icon:'shipping',name:'Fuel surcharge estimator',desc:'Apply a contracted percentage surcharge to a base freight quote.',fields:[F('line','Base linehaul cost ($)',1100),F('rate','Contract fuel surcharge (%)',18,{max:1000}),F('fees','Other fixed fees ($)',65)],method:'Surcharge = base linehaul × entered percentage / 100. Total = base linehaul + surcharge + other fees.',limits:'Contract-specific percentages, index dates, exclusions and per-mile fuel schedules vary. This tool does not retrieve diesel prices or infer a surcharge.'},
 {id:'landed',category:'Purchasing',icon:'purchasing',name:'Landed cost estimate',desc:'Calculate per-unit acquisition cost including entered freight, duty and fees.',fields:[F('qty','Units purchased',1000,{min:1,step:1}),F('unit','Unit purchase price ($)',8.5),F('freight','Inbound freight ($)',450),F('insurance','Insurance ($)',100),F('customs','Customs value confirmed by broker ($)',8500),F('rate','Applicable duty rate entered by user (%)',5,{max:1000}),F('other','Other taxes, brokerage and fees ($)',175)],method:'Estimated duty = entered customs value × entered duty rate / 100. Total landed cost = quantity × unit price + freight + insurance + duty + other fees. Divide by units purchased.',limits:'Illustrative cost estimate, not tariff advice. Confirm customs value, origin, commodity code, duties, taxes and trade remedies with authoritative sources. All inputs in USD.'},
 {id:'truckcompare',category:'Shipping',icon:'shipping',name:'Truckload vs LTL comparison',desc:'Compare quoted total cost using pallets, full truck capacity and LTL rates.',fields:[F('qty','Pallets to ship',16,{min:1,step:1}),F('truckcap','Pallet capacity per truck',24,{min:1,step:1}),F('tl','All-in truckload price per truck ($)',1800),F('ltl','Quoted LTL price per pallet ($)',125),F('base','LTL base / fixed fee ($)',100)],method:'Truckload cost = ceil(pallets / truck capacity) × all-in truck price. LTL estimate = base fee + pallets × quoted per-pallet price. Compare totals.',limits:'Linear LTL quote approximation, not a live rating engine. Use actual quote terms, weight constraints, service requirements and accessorials.'}

];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories=['All tools','Inventory','Purchasing','Operations','Planning','Receiving','Warehousing','Shipping'];
let activeCategory='All tools',query='';
function home(){
 main.innerHTML='<section class="hero"><div><h1>Practical tools for <span>better operations.</span></h1><p>Make more informed decisions across inventory, purchasing, manufacturing and logistics. Free, open-source calculators designed for everyday supply chain work.</p><div class="hero-tags"><span>No account required</span><span>Works locally</span><span>Export your results</span></div></div><div class="hero-art" aria-hidden="true"><div class="art-card"><small>Example machine capacity</small><strong>15,830 <small style="display:inline">pcs</small></strong><div class="art-chart"><i style="height:35%"></i><i style="height:58%"></i><i style="height:43%"></i><i style="height:72%"></i><i style="height:86%"></i><i style="height:100%"></i></div></div><div class="art-card small"><small>REPLENISHMENT</small><strong>2-bin Kanban</strong></div></div></section><section class="catalog" aria-labelledby="catalog-title"><div class="catalog-head"><div><h2 id="catalog-title">Find a tool</h2><p id="tool-count" aria-live="polite"></p></div><label class="search">'+icon('search')+'<input id="search" type="search" aria-label="Search tools" placeholder="Search by tool or topic..."></label></div><div id="filters" class="filters" aria-label="Filter by category"></div><div id="tool-grid" class="tool-grid"></div></section>';
 const input=document.getElementById('search');input.value=query;input.addEventListener('input',()=>{query=input.value;drawCards();});
 drawFilters();drawCards();
}
function drawFilters(){
 const node=document.getElementById('filters');
 node.innerHTML=categories.map(c=>'<button type="button" class="filter'+(activeCategory===c?' active':'')+'" data-category="'+esc(c)+'" aria-pressed="'+(activeCategory===c)+'">'+esc(c)+'</button>').join('');
 node.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{activeCategory=b.dataset.category;drawFilters();drawCards();document.querySelector('[data-category="'+activeCategory+'"]')?.focus();}));
}
function drawCards(){
 const q=query.trim().toLowerCase();const visible=tools.filter(t=>(activeCategory==='All tools'||t.category===activeCategory)&&(!q||(t.name+' '+t.desc+' '+t.category).toLowerCase().includes(q)));
 document.getElementById('tool-count').textContent=visible.length+' of '+tools.length+' tools';
 document.getElementById('tool-grid').innerHTML=visible.length?visible.map(t=>'<a class="tool-card" data-tool-category="'+esc(t.category)+'" href="#tool/'+t.id+'"><div class="tool-top"><span class="tool-icon">'+icon(t.icon)+'</span><span class="tag">'+esc(t.category)+'</span><span class="arrow" aria-hidden="true">↗</span></div><h3>'+esc(t.name)+'</h3><p>'+esc(t.desc)+'</p><span class="link">Open tool <span aria-hidden="true">→</span></span></a>').join(''):'<div class="empty">No tools match your search. Try a different phrase or category.</div>';
}
function fieldHTML(f){
 if(f.group)return '<h3 class="group-label">'+esc(f.group)+'</h3>';
 let element='';
 if(f.type==='select'){element='<select id="field-'+f.key+'" name="'+f.key+'">'+f.options.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select>'}
 else if(f.type==='textarea') element='<textarea id="field-'+f.key+'" name="'+f.key+'" rows="8" maxlength="60000" required '+(f.hint?'aria-describedby="hint-'+f.key+'"':'')+'></textarea>';
 else element='<input id="field-'+f.key+'" name="'+f.key+'" type="'+f.type+'" '+(f.type==='number'?'min="'+f.min+'" '+(f.max!==undefined?'max="'+f.max+'" ':'')+'step="'+(f.step||'any')+'"':'maxlength="100"')+(f.optional?'':' required')+' '+(f.hint?'aria-describedby="hint-'+f.key+'"':'')+'>';
 return '<div class="field'+(f.full?' full':'')+'"><label for="field-'+f.key+'">'+esc(f.label)+'</label>'+element+(f.hint?'<small id="hint-'+f.key+'">'+esc(f.hint)+'</small>':'')+'</div>';
}
function toolPage(t){
 main.innerHTML='<div class="crumb"><a href="#home">← All tools</a><span>/</span><span>'+esc(t.category)+'</span></div><div class="tool-heading" data-tool-category="'+esc(t.category)+'"><span class="tool-icon">'+icon(t.icon)+'</span><div><h1>'+esc(t.name)+'</h1><p>'+esc(t.desc)+'</p></div></div><div class="workbench"><section class="panel"><div class="panel-head"><h2>Inputs</h2><div class="actions"><button type="button" id="example" class="btn">Load example</button><button type="button" id="reset" class="btn">Clear</button></div></div><form id="calc-form" novalidate><div class="form-grid">'+t.fields.map(fieldHTML).join('')+'</div><div class="form-actions"><button type="submit" class="btn primary">Calculate results</button></div><p id="input-status" class="form-foot">Example values are fictional and editable.</p></form></section><div><section class="panel" aria-labelledby="results-title"><div class="panel-head"><h2 id="results-title">Results</h2><button type="button" id="export" class="btn" disabled>Export CSV ↓</button></div><div id="results" aria-live="polite"><div class="placeholder">Enter your inputs and calculate to see the results.</div></div></section><section class="panel method"><h2>Methodology</h2><details open><summary>Calculation logic</summary><p>'+esc(t.method)+'</p></details><details open><summary>Assumptions & limitations</summary><p>'+esc(t.limits)+'</p></details></section></div></div>';
 const form=document.getElementById('calc-form'), outlet=document.getElementById('results'), exp=document.getElementById('export');let lastResult=null,lastData=null;
 const fill=example=>{for(const f of t.fields.filter(x=>x.key)){const el=form.elements.namedItem(f.key);el.value=example?f.example:(f.type==='select'?f.options[0][0]:'');}document.getElementById('input-status').textContent=example?'Example values loaded. They are fictional and editable.':'Inputs cleared. Enter your own values to calculate.';};
 const getData=()=>Object.fromEntries(new FormData(form));
 function calculate(){
  try{
   const data=getData();const r=SCM[t.id](data);
   outlet.innerHTML='<div class="metrics">'+r.metrics.map(m=>'<div class="metric"><span class="metric-label">'+esc(m.label)+'</span><span class="metric-value">'+esc(m.value)+'</span>'+(m.detail?'<span class="metric-detail">'+esc(m.detail)+'</span>':'')+'</div>').join('')+'</div><div class="advice">'+esc(r.advice)+'</div>'+(r.table?'<div class="table-scroll" tabindex="0" aria-label="Detailed results table"><table><thead><tr>'+r.table.headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+r.table.rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'');
   lastResult=r;lastData=data;exp.disabled=false;
  }catch(e){outlet.innerHTML='<div class="error" role="alert">'+esc(e.message)+'</div>';lastResult=null;lastData=null;exp.disabled=true;}
 }
 function invalidate(){lastResult=null;lastData=null;exp.disabled=true;outlet.innerHTML='<div class="placeholder">Inputs changed. Calculate again to refresh results.</div>';document.getElementById('input-status').textContent='Inputs are processed in your browser.';}
 form.addEventListener('submit',e=>{e.preventDefault();calculate();});
 form.addEventListener('input',invalidate);
 document.getElementById('example').addEventListener('click',()=>{fill(true);calculate();});
 document.getElementById('reset').addEventListener('click',()=>{fill(false);lastResult=null;lastData=null;exp.disabled=true;outlet.innerHTML='<div class="placeholder">Enter your inputs and calculate to see the results.</div>';form.querySelector('input,select,textarea')?.focus();});
 exp.addEventListener('click',()=>{if(!lastResult)return;const rows=[['SCM OpenTools',t.name],['Input','Value'],...t.fields.filter(x=>x.key).map(f=>[f.label,lastData[f.key]]),[],['Result','Value','Detail'],...lastResult.metrics.map(m=>[m.label,m.value,m.detail]),[],['Recommendation',lastResult.advice],[],['Method',t.method],['Limitations',t.limits]];if(lastResult.table)rows.push([],lastResult.table.headers,...lastResult.table.rows);
  const blob=new Blob(['\uFEFF'+SCM.csv(rows)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='scm-opentools-'+t.id+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 fill(true);calculate();
}
function about(){
 main.innerHTML='<div class="about"><a href="#home" class="crumb">← All tools</a><h1>About SCM OpenTools</h1><p>SCM OpenTools is a lightweight, open-source collection of practical calculators for supply chain, operations and manufacturing professionals. Its purpose is to make common planning decisions easier to evaluate, discuss and document.</p><section class="panel"><h2>How to use the tools</h2><ol><li>Choose a calculator and review its methodology.</li><li>Load a fictional example or enter your own values.</li><li>Calculate and inspect the result, including the assumptions.</li><li>Export the input and output data as a CSV file for your records.</li></ol><h2>Privacy</h2><p>Calculations run locally in your browser. Airport lookups can download public reference data from OurAirports on GitHub; the search query is processed in your browser and is not sent to the data provider. No account, application database, analytics or remote calculation APIs are used. Your hosting provider may keep normal access logs.</p><h2>Open-source project</h2><p>The source package includes the <a href="LICENSE">MIT license</a>, calculation tests, methodology and free-hosting instructions. No proprietary company data or supplier information is included. Community feedback and corrections are encouraged through the source repository.</p><p id="project-links"></p><h2>Scope</h2><p>These tools support generic planning and review. They are not an ERP, purchasing authorization, validated scheduling engine or substitute for professional judgment. Verify calculations with your actual business rules and constraints before operational decisions.</p></section></div>';
}
function projectLinks(){ const target=document.querySelector('#project-links'); if(!target)return; const config=window.SCM_PROJECT||{}; for(const [url,label] of [[config.authorLink,'Connect with the project creator on LinkedIn'],[config.repositoryLink,'View source code and contribute']]){if(!url)continue; try{const u=new URL(url);if(u.protocol!=='https:')continue;const a=document.createElement('a');a.href=u.href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';if(target.childNodes.length)target.append(document.createTextNode(' · '));target.append(a);}catch{}} }
const referenceEntries=[
  {
    "id": "airport",
    "name": "Airport & airline codes",
    "source": "IATA",
    "overview": "Identify airports and airlines consistently on air cargo bookings and tracking documents.",
    "rows": [
      [
        "PDX",
        "Portland International Airport"
      ],
      [
        "SEA",
        "Seattle–Tacoma International Airport"
      ],
      [
        "LAX",
        "Los Angeles International Airport"
      ],
      [
        "BUR",
        "Hollywood Burbank Airport"
      ],
      [
        "Airline designator",
        "Two-character IATA airline identifier"
      ]
    ],
    "headers": [
      "Example / format",
      "Meaning"
    ],
    "use": "Use airport codes to communicate origin and destination with a freight forwarder. Airport and city identifiers are not always interchangeable.",
    "limit": "Airport results use public-domain community data or local examples, not official IATA records. Verify current airport and airline assignments through IATA.",
    "url": "https://www.iata.org/en/publications/directories/code-search/"
  },
  {
    "id": "carrier",
    "name": "Motor carrier records",
    "source": "FMCSA SAFER",
    "overview": "Understand the carrier information available in the US federal Company Snapshot before reviewing a trucking provider.",
    "headers": [
      "Field",
      "What it identifies"
    ],
    "rows": [
      [
        "USDOT number",
        "Federal motor carrier identifier"
      ],
      [
        "MC / MX number",
        "Operating authority identifier when applicable"
      ],
      [
        "Company name",
        "Legal or trade name"
      ],
      [
        "Safety rating",
        "Reported federal rating, if assigned"
      ],
      [
        "Inspection summary",
        "Recorded roadside inspection and out-of-service information"
      ]
    ],
    "use": "Match the carrier identity to your quote and vendor master. Review the current record and verify applicable operating authority, insurance and other qualification requirements separately.",
    "limit": "This guide does not contain live carrier records or make a carrier approval determination.",
    "url": "https://safer.fmcsa.dot.gov/CompanySnapshot.aspx"
  },
  {
    "id": "equipment",
    "name": "Container equipment",
    "source": "Hapag-Lloyd",
    "overview": "Compare common dry-container sizes before estimating the loading space for boxes, pallets or machined components.",
    "headers": [
      "Equipment example",
      "Internal length × width × height",
      "Capacity"
    ],
    "rows": [
      [
        "20 ft standard",
        "5.900 × 2.352 × 2.395 m",
        "33.2 m³"
      ],
      [
        "40 ft standard",
        "12.032 × 2.352 × 2.395 m",
        "67.7 m³"
      ],
      [
        "40 ft high cube",
        "See carrier specifications",
        "76.3 m³"
      ]
    ],
    "use": "Use verified internal dimensions and allowable payload in the container loading calculator. Check the door opening and packing clearances separately.",
    "limit": "Hapag-Lloyd fleet examples, not guaranteed dimensions or payloads. Confirm assigned equipment and applicable weight limits before loading.",
    "url": "https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container.html",
    "more": [
      [
        "20 ft specification",
        "https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container/20-standard.html"
      ],
      [
        "40 ft specification",
        "https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container/40-standard.html"
      ],
      [
        "High cube specification",
        "https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container/40-standard-high-cube.html"
      ]
    ],
    "tools": [
      "container",
      "cbm"
    ]
  },
  {
    "id": "hazmat",
    "name": "Hazardous materials rules",
    "source": "US DOT PHMSA",
    "overview": "Hazardous materials transportation is subject to specialized requirements that depend on the material, shipment and transportation mode.",
    "headers": [
      "Topic",
      "What to establish"
    ],
    "rows": [
      [
        "Classification",
        "Whether the material is regulated and what designation applies"
      ],
      [
        "Packaging",
        "Whether the intended package is permitted for the shipment"
      ],
      [
        "Hazard communication",
        "Applicable documentation, markings and labels"
      ],
      [
        "Training",
        "Whether involved personnel meet applicable training requirements"
      ]
    ],
    "use": "Bring the product details and available safety documentation to a qualified hazardous materials specialist before arranging transport.",
    "limit": "Educational orientation only. No classification, packaging specification or authorization to ship is provided. Consult current regulations and qualified personnel.",
    "url": "https://www.phmsa.dot.gov/",
    "more": [["Hazmat training and guidance","https://www.phmsa.dot.gov/training/hazmat/training-modules"]]
  },
  {
    "id": "hs",
    "name": "HS & tariff classification",
    "source": "US International Trade Administration",
    "overview": "The Harmonized System provides a shared structure for classifying goods in international trade. National import and export schedules add their own detail.",
    "headers": [
      "Code structure",
      "Purpose"
    ],
    "rows": [
      [
        "2 digits",
        "HS chapter"
      ],
      [
        "4 digits",
        "HS heading"
      ],
      [
        "6 digits",
        "International HS subheading"
      ],
      [
        "10 digits (US import)",
        "HTSUS classification"
      ],
      [
        "10 digits (US export)",
        "Schedule B classification"
      ]
    ],
    "use": "Gather product description, composition, function and destination. After an authoritative classification and duty estimate have been obtained, enter them into the landed-cost tool.",
    "limit": "This is not an HS code lookup or tariff determination. Actual classification and duty depend on product details and current rules.",
    "url": "https://www.trade.gov/harmonized-system-hs-codes",
    "tools": [
      "landed"
    ]
  },
  {
    "id": "incoterms",
    "name": "Incoterms®",
    "source": "International Chamber of Commerce",
    "overview": "Incoterms® clarify selected delivery, cost and risk obligations between a buyer and seller under a sales contract.",
    "headers": [
      "Rule",
      "General orientation"
    ],
    "rows": [
      [
        "EXW",
        "Goods made available at named place"
      ],
      [
        "FCA",
        "Handover to nominated carrier at named place"
      ],
      [
        "CPT",
        "Carriage paid to destination; risk transfer occurs earlier"
      ],
      [
        "CIP",
        "CPT with seller-arranged insurance"
      ],
      [
        "DAP",
        "Delivery at destination, before unloading"
      ],
      [
        "DPU",
        "Delivery includes unloading at destination"
      ],
      [
        "DDP",
        "Delivery with seller handling import clearance and duties"
      ],
      [
        "FAS",
        "Delivery alongside vessel"
      ],
      [
        "FOB",
        "Delivery aboard vessel"
      ],
      [
        "CFR",
        "Freight paid to destination port; risk transfers at origin aboard vessel"
      ],
      [
        "CIF",
        "CFR with seller-arranged insurance"
      ]
    ],
    "use": "EXW through DDP are multimodal rules; FAS through CIF are restricted to sea and inland waterway. Document the selected rule, named place and applicable edition in the commercial agreement.",
    "limit": "Original educational overview of Incoterms® 2020, not the official rules or legal advice. Consult the ICC publication for complete obligations.",
    "url": "https://iccwbo.org/business-solutions/incoterms-rules/",
    "tools": [
      "landed"
    ]
  },
  {
    "id": "nmfc",
    "name": "Freight classification / NMFC",
    "source": "NMFTA",
    "overview": "National Motor Freight Classification supports less-than-truckload (LTL) freight rating. Density is one of several relevant characteristics.",
    "headers": [
      "Factor",
      "Meaning"
    ],
    "rows": [
      [
        "Density",
        "Weight relative to occupied volume"
      ],
      [
        "Handling",
        "Effort and difficulty of moving the freight"
      ],
      [
        "Stowability",
        "Ability to fit and travel with other cargo"
      ],
      [
        "Liability",
        "Potential for loss, damage or related exposure"
      ]
    ],
    "use": "Example: a 48 × 40 × 48 in pallet occupies about 53.33 ft³. At 800 lb gross weight, density is 15 lb/ft³. Use the freight density calculator before confirming class with the authorized provider.",
    "limit": "Do not assign class from density alone. Confirm the applicable NMFC item, conditions and class using the current authorized classification service.",
    "url": "https://nmfta.org/standards/classification/nmfc/",
    "tools": [
      "density",
      "truckcompare"
    ]
  },
  {
    "id": "scac",
    "name": "Carrier SCAC identifiers",
    "source": "NMFTA",
    "overview": "A Standard Carrier Alpha Code is a short transportation company identifier used in freight records and electronic data exchange.",
    "headers": [
      "Reference field",
      "Meaning"
    ],
    "rows": [
      [
        "SCAC",
        "Two to four alphabetic characters"
      ],
      [
        "USDOT number",
        "Separate federal motor carrier identifier"
      ],
      [
        "MC number",
        "Separate operating authority identifier"
      ],
      [
        "EDI / ASN",
        "Common business contexts for carrier identification"
      ]
    ],
    "use": "Store the verified SCAC separately from other carrier identifiers in a supplier or carrier master. Match it to the correct provider and service.",
    "limit": "No live or licensed SCAC directory is reproduced here. Confirm active assignments through NMFTA.",
    "url": "https://scac.nmfta.org/"
  },
  {
    "id": "locode",
    "name": "Seaport & trade location codes",
    "source": "UNECE",
    "overview": "UN/LOCODE identifies trade and transport locations, including many ports and inland terminals, with a country prefix and location suffix.",
    "headers": [
      "Example / format",
      "Meaning"
    ],
    "rows": [
      [
        "US + LAX",
        "Los Angeles, United States"
      ],
      [
        "BE + ANR",
        "Antwerp, Belgium"
      ],
      [
        "SG + SIN",
        "Singapore"
      ],
      [
        "First 2 characters",
        "Country identifier"
      ],
      [
        "Next 3 characters",
        "Location identifier"
      ]
    ],
    "use": "Use the applicable UN/LOCODE when a booking, bill of lading or logistics system requests a trade location code rather than an airport code.",
    "limit": "Illustrative entries only; verify current release, location name and function in UNECE listings.",
    "url": "https://unece.org/trade/uncefact/unlocode"
  }
];
const referenceLookupConfig={
 airport:{label:'Airport or airline',placeholder:'Enter airport code, city, airport name or airline',choices:[['airport','Airport code / city'],['airline','Airline code / name']],hint:'Airport searches can use the public-domain OurAirports dataset. Airline assignments require IATA.'},
 carrier:{label:'Carrier identifier or company name',placeholder:'Enter USDOT number, MC/MX number or company name',choices:[['dot','USDOT number'],['mc','MC / MX number'],['name','Company name']],hint:'Live carrier safety records must be retrieved directly from FMCSA.'},
 equipment:{label:'Container type or size',placeholder:'e.g. 20 ft, 40 ft, high cube, reefer',hint:'Search available fleet examples by container size or type.'},
 hazmat:{label:'Topic or material',placeholder:'e.g. packaging, training, lithium battery',choices:[['topic','General guidance topic'],['material','Specific material / UN number']],hint:'General topic guidance is available here; material-specific requirements must be checked with PHMSA and qualified personnel.'},
 hs:{label:'HS code or product description',placeholder:'e.g. 6 digits, 8481.80 or stainless steel valve',choices:[['format','Code format / structure'],['product','Product / tariff classification']],hint:'Code structure can be explained locally. Product-specific tariff classification requires the official schedule.'},
 incoterms:{label:'Incoterms® rule or name',placeholder:'e.g. FOB, Free on Board, DDP',hint:'Search any of the 11 Incoterms® 2020 rules by name or abbreviation.'},
 nmfc:{label:'Freight item, NMFC code or topic',placeholder:'e.g. density, handling, steel components',choices:[['topic','Freight classification topic'],['item','Commodity / NMFC item']],hint:'Look up educational factors here; the current NMFC item and class require NMFTA.'},
 scac:{label:'SCAC or carrier name',placeholder:'Enter a carrier code or company name',choices:[['code','SCAC code'],['name','Carrier name']],hint:'Active carrier assignments require the official NMFTA service.'},
 locode:{label:'Port or trade location',placeholder:'e.g. USLAX, Los Angeles, BEANR',hint:'Search selected local examples by full UN/LOCODE or location name.'}
};
const incotermNames={EXW:'Ex Works',FCA:'Free Carrier',CPT:'Carriage Paid To',CIP:'Carriage and Insurance Paid To',DAP:'Delivered at Place',DPU:'Delivered at Place Unloaded',DDP:'Delivered Duty Paid',FAS:'Free Alongside Ship',FOB:'Free On Board',CFR:'Cost and Freight',CIF:'Cost, Insurance and Freight'};
const normalizeReference=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function referenceMatches(row,query){
 const q=normalizeReference(query), text=normalizeReference(row.join(' '));
 return !!q&&q.split(/\s+/).every(word=>text.includes(word));
}
function referenceTable(headers,rows){
 return '<div class="table-scroll" tabindex="0" aria-label="Lookup results"><table style="white-space:normal"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
let airportDataPromise=null;
const airportDataUrl='https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv';
function parseAirportData(csv){
 const airports=[];let header=null,row=[],value='',quoted=false;
 function finishRow(){
  row.push(value);value='';
  if(!header){header=row.map(x=>x.replace(/^\uFEFF/,''));}
  else if(row.length===header.length){
   const get=k=>row[header.indexOf(k)]||'';
   const code=get('iata_code').toUpperCase(),type=get('type'),name=get('name');
   if(/^[A-Z]{3}$/.test(code)&&name&&type!=='closed')airports.push([code,name,get('municipality'),get('iso_country'),get('icao_code')||get('ident')]);
  }
  row=[];
 }
 for(let i=0;i<csv.length;i++){const c=csv[i];if(c==='"'){if(quoted&&csv[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(value);value='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&csv[i+1]==='\n')i++;finishRow();}else value+=c;}
 if(value||row.length)finishRow();
 if(!header||!header.includes('iata_code')||!airports.length)throw Error('Airport data unavailable');
 return airports;
}
async function loadAirportData(){
 if(!airportDataPromise){
  airportDataPromise=(async()=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{const response=await fetch(airportDataUrl,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Airport data unavailable');return parseAirportData(await response.text());}finally{clearTimeout(timer);}})();
  airportDataPromise.catch(()=>{airportDataPromise=null;});
 }
 return airportDataPromise;
}
function searchAirportData(rows,query){
 const q=normalizeReference(query), code=q.toUpperCase();
 const exact=rows.filter(r=>r[0]===code||r[4]===code);
 return exact.length?exact:rows.filter(r=>referenceMatches(r,query));
}
async function lookupReference(entry,mode,query){
 const normalized=normalizeReference(query), compact=normalized.replace(/\s/g,'');
 const result=(headers,rows,note='Selected reference information. Verify with the official source.',extra={})=>({headers,rows,note,...extra});
 const unavailable=(note)=>({headers:[],rows:[],note,official:true});
 if(!normalized)return unavailable('Enter a code, name or topic before searching.');
 if(entry.id==='airport'){
  if(mode==='airline')return unavailable('SCM OpenTools does not have an authorized live airline-code directory. Search the IATA airline directory for the current assignment.');
  try{
   const all=await loadAirportData(), matches=searchAirportData(all,query);
   if(matches.length)return result(['IATA','Airport','City','Country','ICAO / ident'],matches.slice(0,30),'Source: OurAirports public-domain community data, not an official IATA assignment record. '+(matches.length>30?'Showing first 30 of '+matches.length+' matches. Refine your search. ':'')+'Verify before booking.',{openData:true});
  }catch{
   const rows=entry.rows.filter(r=>/^[A-Z]{3}$/.test(r[0])&&referenceMatches(r,query));
   if(rows.length)return result(entry.headers,rows,'Airport data download unavailable. Showing matching built-in examples only; verify through IATA.');
   return unavailable('The public airport dataset could not be loaded and no built-in example matches. Continue to IATA for an official search.');
  }
  return unavailable('No matching airport was found in the public dataset. Search IATA for the current assignment.');
 }
 if(entry.id==='carrier')return unavailable('A live Company Snapshot is required. Open FMCSA SAFER and search using the '+(mode==='dot'?'USDOT number':mode==='mc'?'MC/MX number':'company name')+' you entered. No carrier record has been verified.');
 if(entry.id==='scac')return unavailable('SCM OpenTools cannot verify SCAC assignments or carrier status. Continue to the official NMFTA service and search the value you entered.');
 if(entry.id==='hazmat'&&mode==='material')return unavailable('Material-specific classification and shipping requirements must be established using authoritative regulations and qualified personnel. No shipping determination has been made.');
 if(entry.id==='hs'){
  if(mode==='product')return unavailable('No authoritative product classification or duty determination is available in SCM OpenTools. Consult the official HS, HTSUS or Schedule B resources.');
  const digits=query.replace(/[\s.\-]/g,'');
  if(/^\d+$/.test(digits)){
   const rows=entry.rows.filter(row=>row[0].startsWith(digits.length+' digits'));
   if(rows.length)return result(entry.headers,rows,'This identifies only the structural level of an entered code. It does not validate the code or assign a product or duty.',{official:true});
   return unavailable('The entered length does not match the reference levels available here. Check the applicable official schedule.');
  }
 }
 if(entry.id==='nmfc'&&mode==='item')return unavailable('An actual NMFC item and class require the current authorized classification service. No freight class has been assigned.');
 if(entry.id==='incoterms'){
  const rows=entry.rows.map(r=>[r[0],incotermNames[r[0]],r[1],['FAS','FOB','CFR','CIF'].includes(r[0])?'Sea / inland waterway':'Any transport mode']).filter(r=>referenceMatches(r,query));
  if(rows.length)return result(['Rule','Full name','Overview','Transport mode'],rows,entry.limit);
 }
 if(entry.id==='equipment'){
  const q=normalized.replace(/\b(feet|foot)\b/g,'ft').replace(/\b(hc|hq)\b/g,'high cube').replace(/(\d+)\s*ft\b/g,'$1');
  const rows=entry.rows.filter(r=>referenceMatches(r,q));
  if(rows.length)return result(entry.headers,rows,entry.limit);
 }
 if(entry.id==='locode'){
  const rows=[...entry.rows.filter(r=>/^[A-Z]{2} \+ [A-Z0-9]{3}$/.test(r[0])),['NL + RTM','Rotterdam, Netherlands']].map(r=>[r[0].replace(/[^A-Z0-9]/g,''),r[1]]);
  const matches=rows.filter(r=>r[0].toLowerCase()===compact||referenceMatches(r,query));
  if(matches.length)return result(['UN/LOCODE','Location'],matches,entry.limit);
 }
 if(!['equipment','locode','incoterms'].includes(entry.id)){
  const rows=entry.rows.filter(r=>referenceMatches(r,query));
  if(rows.length)return result(entry.headers,rows,entry.limit,{official:entry.id==='hazmat'||entry.id==='hs'||entry.id==='nmfc'});
 }
 return unavailable('No matching information is available in SCM OpenTools. Continue to the official source for a more complete or current lookup.');
}
function referenceLookupPanel(entry){
 const cfg=referenceLookupConfig[entry.id];
 return '<section class="panel"><div class="panel-head"><h2>Look up information</h2></div><form id="ref-lookup-form"><div class="form-grid">'+(cfg.choices?'<div class="field full"><label for="ref-mode">Search by</label><select id="ref-mode">'+cfg.choices.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select></div>':'')+'<div class="field full"><label for="ref-query">'+esc(cfg.label)+'</label><input id="ref-query" type="search" required maxlength="160" placeholder="'+esc(cfg.placeholder)+'" autocomplete="off"></div></div><div class="form-actions"><button id="ref-submit" class="btn primary" type="submit">Search reference</button><button class="btn" id="ref-clear" type="reset">Clear</button></div><p class="form-foot">'+esc(cfg.hint)+'</p></form><div id="ref-results" aria-live="polite"><div class="placeholder">Enter a value above to see matching information.</div></div></section>';
}
function wireReferenceLookup(entry,external){
 const form=document.getElementById('ref-lookup-form'), input=document.getElementById('ref-query'), mode=document.getElementById('ref-mode'), output=document.getElementById('ref-results'), submit=document.getElementById('ref-submit');
 let generation=0;
 const reset=()=>{generation++;submit.disabled=false;output.innerHTML='<div class="placeholder">Enter a value above to see matching information.</div>';};
 form.addEventListener('reset',reset);
 form.addEventListener('input',reset);
 form.addEventListener('submit',async event=>{
  event.preventDefault();const query=input.value.trim();if(!query)return;
  const run=++generation;submit.disabled=true;
  output.innerHTML='<div class="placeholder">Searching reference information…</div>';
  let result;
  try{result=await lookupReference(entry,mode?.value||'',query);}catch{result={rows:[],official:true,note:'The lookup could not be completed. Continue to the official source.'};}
  if(run!==generation)return;
  const found=result.rows.length>0;
  output.innerHTML='<div class="method"><h2>'+(found?'Matching results':'Official lookup required')+'</h2><p>'+esc(result.note)+'</p>'+(found?referenceTable(result.headers,result.rows):'')+'<div class="actions" style="margin-top:16px">'+external(entry.url,found&&!result.official?'Verify with '+entry.source:'Continue to '+entry.source,!found||result.official)+(result.openData?external('https://ourairports.com/data/','Open data source'):'')+'</div>'+(!found?'<p class="form-foot">Search again using the value entered above on the official site. This tool has not verified a result.</p>':'')+'</div>';
  submit.disabled=false;
 });
}
function references(id){
 const entry=referenceEntries.find(e=>e.id===id);
 const external=(url,label,primary=false)=>'<a class="btn'+(primary?' primary':'')+'" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
 if(entry){
  const toolLinks=(entry.tools||[]).map(id=>tools.find(t=>t.id===id)).filter(Boolean).map(t=>'<a class="btn primary" href="#tool/'+esc(t.id)+'">'+esc(t.name)+' →</a>').join('');
  main.innerHTML='<div class="crumb"><a href="#references">← All references</a><span>/</span><span>'+esc(entry.source)+'</span></div><div class="tool-heading"><div><h1>'+esc(entry.name)+'</h1><p>'+esc(entry.overview)+'</p></div></div><div class="workbench">'+referenceLookupPanel(entry)+'<div><section class="panel"><div class="panel-head"><h2>Using this reference</h2></div><p>'+esc(entry.use)+'</p><div class="advice">'+esc(entry.limit)+'</div>'+(toolLinks?'<h3>Related calculators</h3><div class="actions">'+toolLinks+'</div>':'')+'</section><section class="panel method"><h2>Official sources & further reading</h2><p>Go to the provider for complete guidance, current records and verification.</p><div class="actions">'+external(entry.url,entry.source)+(entry.more||[]).map(([label,url])=>external(url,label)).join('')+'</div></section></div></div>';
  wireReferenceLookup(entry,external);
  return;
 }
 main.innerHTML='<div class="crumb"><a href="#home">← All tools</a></div><div class="tool-heading"><div><h1>References</h1><p>Search reference information directly here. When a lookup is unavailable, continue to the official source.</p></div></div><div class="catalog-head"><h2>Reference library</h2><label class="search">'+icon('search')+'<input id="reference-search" type="search" aria-label="Search references" placeholder="Search codes, sources or topics"></label></div><p id="reference-count" class="form-foot" aria-live="polite"></p><div class="tool-grid" id="reference-grid"></div><p class="form-foot">Reference results use public open data or educational examples, not live official records. Official links open in a new tab; provider access conditions may apply.</p>';
 const grid=document.getElementById('reference-grid'), search=document.getElementById('reference-search'), count=document.getElementById('reference-count');
 function render(){
  const words=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=referenceEntries.filter(e=>words.every(w=>JSON.stringify(e).toLowerCase().includes(w)));
  count.textContent=matches.length+' of '+referenceEntries.length+' references';
  grid.innerHTML=matches.length?matches.map(e=>'<article class="tool-card" data-tool-category="References"><div class="tool-top"><span class="tag">'+esc(e.source)+'</span></div><h3>'+esc(e.name)+'</h3><p>'+esc(e.overview)+'</p><div class="actions" style="margin-top:auto"><a class="btn primary" href="#references/'+esc(e.id)+'">View reference →</a>'+external(e.url,'Official site')+'</div></article>').join(''):'<div class="empty">No matching references. Try a different search term.</div>';
 }
 search.addEventListener('input',render);render();
}

function navigate(){
 const route=location.hash.replace(/^#/,'');const id=route.startsWith('tool/')?route.slice(5):null;const t=tools.find(x=>x.id===id);const referenceRoute=route==='references'||route.startsWith('references/');const referenceId=route.startsWith('references/')?route.slice(11):null;
 main.dataset.route=t?t.id:route==='about'?'about':referenceRoute?'references':'home'; if(t){toolPage(t);document.title=t.name+' | SCM OpenTools';}else if(referenceRoute){references(referenceId);document.title='Official references | SCM OpenTools';}else if(route==='about'){about();projectLinks();document.title='About | SCM OpenTools';}else{home();document.title='SCM OpenTools — Practical tools for better operations';}
 window.scrollTo(0,0);
}
const footerLinks=document.querySelector('#footer-links'); if(footerLinks && window.SCM_PROJECT?.authorLink){try{const u=new URL(window.SCM_PROJECT.authorLink);if(u.protocol==='https:'){const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='LinkedIn';footerLinks.append(document.createTextNode(' · '),a);}}catch{}} window.addEventListener('hashchange',navigate);navigate();




