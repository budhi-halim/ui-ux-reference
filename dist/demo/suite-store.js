/* Shared fictional ERP data. No network requests or live business mutations. */
(function () {
  'use strict';
  const KEY = 'sweet-times-erp-suite-v5';
  const today = '2026-11-16';
  const listeners = new Set();
  const clone = value => JSON.parse(JSON.stringify(value));
  const shiftDate = (raw, days) => { const d = new Date(raw + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const id = prefix => prefix + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const total = lines => lines.reduce((sum, line) => sum + line.qty * line.price, 0);
  function seeds() {
    const products = [
      { id:'original', name:'Tempe Chips Original', sku:'TC-ORG-065', price:20000, cost:9200, unit:'pack', category:'Tempe chips' },
      { id:'rendang', name:'Tempe Chips Rendang', sku:'TC-REN-065', price:20000, cost:9700, unit:'pack', category:'Tempe chips' },
      { id:'smoky', name:'Tempe Chips Smoky BBQ', sku:'TC-BBQ-065', price:20000, cost:9600, unit:'pack', category:'Tempe chips' },
      { id:'cheese', name:'Tempe Chips Cheese', sku:'TC-CHS-065', price:20000, cost:9900, unit:'pack', category:'Tempe chips' },
      { id:'lime', name:'Tempe Chips Kaffir Lime', sku:'TC-LIM-065', price:20000, cost:9400, unit:'pack', category:'Tempe chips' },
      { id:'balado', name:'Tempe Chips Balado', sku:'TC-BAL-065', price:20000, cost:9500, unit:'pack', category:'Tempe chips' },
      { id:'hygienic', name:'Tempe Higienis Reguler', sku:'TH-REG-001', price:15000, cost:7200, unit:'pack', category:'Fresh tempeh' },
      { id:'katsu', name:'Tempe Katsu', sku:'TK-REG-001', price:35000, cost:16800, unit:'pack', category:'Prepared food' }
    ];
    const contacts = [
      {id:'c-cahaya',name:'Cahaya Market',type:'customer',company:'Cahaya Market',contact:'Maya',email:'purchasing@cahaya.example',phone:'—',city:'Jakarta Barat',address:'Jl. Kebon Jeruk 42, Jakarta Barat',terms:'Net 14',status:'active'},
      {id:'c-taman',name:'Taman Rasa',type:'customer',company:'Taman Rasa',contact:'Adi',email:'orders@tamanrasa.example',phone:'—',city:'Jakarta Selatan',address:'Jakarta Selatan',terms:'Net 14',status:'active'},
      {id:'c-bekal',name:'Studio Bekal',type:'customer',company:'Studio Bekal',contact:'Rina',email:'hello@studiobekal.example',phone:'—',city:'Bekasi',address:'Bekasi',terms:'Net 30',status:'active'},
      {id:'c-lokal',name:'Rasa Lokal',type:'customer',company:'Rasa Lokal',contact:'Dimas',email:'buyer@rasalokal.example',phone:'—',city:'Jakarta Pusat',address:'Jakarta Pusat',terms:'Net 14',status:'active'},
      {id:'c-online',name:'Online customers',type:'customer',company:'Direct online orders',contact:'Customer service',email:'orders@example.invalid',phone:'—',city:'Jakarta',address:'Multiple delivery addresses',terms:'Prepaid',status:'active'},
      {id:'c-retail',name:'Kitchen counter',type:'customer',company:'Walk-in retail',contact:'Counter',email:'counter@example.invalid',phone:'—',city:'Jakarta Barat',address:'Main kitchen',terms:'Cash',status:'active'},
      {id:'s-soya',name:'Tani Soya',type:'supplier',company:'Tani Soya',contact:'Nina',email:'sales@tanisoya.example',phone:'—',city:'Bekasi',address:'Bekasi',terms:'Net 14',status:'active'},
      {id:'s-pack',name:'Prima Kemasan',type:'supplier',company:'Prima Kemasan',contact:'Fajar',email:'orders@primakemasan.example',phone:'—',city:'Tangerang',address:'Tangerang',terms:'Net 30',status:'active'},
      {id:'s-spice',name:'Rempah Nusantara',type:'supplier',company:'Rempah Nusantara',contact:'Sari',email:'sales@rempah.example',phone:'—',city:'Jakarta Barat',address:'Jakarta Barat',terms:'Net 14',status:'active'}
    ];
    const orders = [];
    let sequence = 101;
    for (let ago = 89; ago >= 1; ago--) {
      const date = shiftDate(today, -ago);
      const day = new Date(date + 'T12:00:00Z').getUTCDay();
      if (day === 0 || day === 6) continue;
      for (let j = 0; j < 3; j++) {
        const channel = ['Wholesale', 'Online', 'Retail'][j];
        const customer = contacts[j === 0 ? ago % 4 : j === 1 ? 4 : 5];
        const p = products[(ago + j * 3) % products.length];
        const p2 = products[(ago * 3 + j + 1) % 6];
        const qty = j === 0 ? 28 + (ago * 7 % 30) : j === 1 ? 12 + (ago * 3 % 22) : 5 + (ago * 2 % 12);
        const lines = [{productId:p.id,name:p.name,qty,price:p.price}];
        if (j === 0 && p2.id !== p.id) lines.push({productId:p2.id,name:p2.name,qty:12 + ago % 15,price:p2.price});
        const status = ago > 6 ? (ago % 23 === 0 && j === 2 ? 'cancelled' : 'completed') : ['confirmed','packing','draft'][(ago + j) % 3];
        orders.push({id:'SO-' + date.replaceAll('-','').slice(2) + '-' + sequence++,customerId:customer.id,customer:customer.name,date,deliveryDate:shiftDate(date,j === 0 ? 3 : 1),status,channel,lines,total:total(lines),quantity:lines.reduce((s,x)=>s+x.qty,0),reference:'PO-' + (1100 + sequence),owner:['Mira','Ari','Nadia'][j]});
      }
    }
    const materials = window.ERP.snapshot().batch.stock;
    const m = key => materials.find(x=>x.id===key);
    const po = (suffix,supplierId,date,expected,status,items) => {const supplier=contacts.find(x=>x.id===supplierId);const lines=items.map(([key,qty,price])=>({materialId:key,name:m(key).name,unit:m(key).unit,qty,price}));return{id:'PO-2611-'+suffix,supplierId,supplier:supplier.name,date,expected,status,lines,total:total(lines),reference:'Restock / main kitchen'};};
    const purchases = [
      po('018','s-pack','2026-11-13','2026-11-16','ordered',[['label',400,250],['pouch',600,650]]),
      po('019','s-soya','2026-11-16','2026-11-18','draft',[['tempeh',25,18000]]),
      po('020','s-spice','2026-11-14','2026-11-17','ordered',[['seasoning',3,65000],['oil',20,18500]]),
      po('015','s-pack','2026-11-10','2026-11-12','received',[['carton',50,4500]]),
      po('016','s-soya','2026-11-11','2026-11-13','received',[['tempeh',20,18000]]),
      po('021','s-pack','2026-11-16','2026-11-20','draft',[['pouch',1000,650],['label',1000,250]])
    ];
    const invoices = orders.filter(x=>x.channel==='Wholesale' && x.status==='completed' && x.date>='2026-09-25').map((order,i)=>{
      const amount=order.total,paid=i%4===0?0:i%4===1?Math.round(amount*.5):amount;
      return {id:'INV-2611-'+String(i+1).padStart(3,'0'),orderId:order.id,customer:order.customer,lines:clone(order.lines),date:order.date,due:shiftDate(order.date,14),amount,paid,status:paid===0?'open':paid<amount?'partial':'paid',payments:paid?[{date:shiftDate(order.date,7),amount:paid,method:i%2?'Bank transfer':'Cash',reference:'RCPT-'+String(i+1).padStart(3,'0')}]:[]};
    });
    const movements=materials.flatMap((item,i)=>[
      {id:'MOV-OPEN-'+i,date:'2026-11-13',materialId:item.id,material:item.name,qty:Math.round((item.qty+item.required)*100)/100,unit:item.unit,type:'receipt',reference:'Opening stock',location:item.location},
      {id:'MOV-ISSUE-'+i,date:'2026-11-16',materialId:item.id,material:item.name,qty:-item.required,unit:item.unit,type:'issue',reference:'PB-261116-03',location:item.location}
    ]);
    const team = [
      {id:'t-ari',name:'Ari Pratama',initials:'AP',role:'Production lead',department:'Production',status:'available',shift:'07:00–15:00'},
      {id:'t-mira',name:'Mira Santoso',initials:'MS',role:'Purchasing & finance',department:'Operations',status:'available',shift:'08:00–16:00'},
      {id:'t-rafi',name:'Rafi Wijaya',initials:'RW',role:'Production staff',department:'Production',status:'available',shift:'07:00–15:00'},
      {id:'t-nadia',name:'Nadia Putri',initials:'NP',role:'Sales & fulfillment',department:'Sales',status:'available',shift:'08:00–16:00'}
    ];
    const batches = [
      {id:'PB-261117-04',productId:'original',product:'Tempe Chips Original',date:'2026-11-15',due:'2026-11-17',quantity:100,stage:'fermenting',orderId:orders.at(-3)?.id||'',assignee:'Ari Pratama',note:'Keep fermentation rack A clear for this batch.'},
      {id:'PB-261118-05',productId:'rendang',product:'Tempe Chips Rendang',date:'2026-11-16',due:'2026-11-18',quantity:80,stage:'planned',orderId:'SO-261116-042',assignee:'Rafi Wijaya',note:'Reserve labels after receiving PO-2611-018.'},
      {id:'PB-261119-06',productId:'katsu',product:'Tempe Katsu',date:'2026-11-17',due:'2026-11-19',quantity:40,stage:'planned',orderId:'',assignee:'Ari Pratama',note:'Slice to 0.5 cm before coating.'},
      {id:'PB-261120-07',productId:'lime',product:'Tempe Chips Kaffir Lime',date:'2026-11-18',due:'2026-11-20',quantity:100,stage:'planned',orderId:'',assignee:'Rafi Wijaya',note:''},
      {id:'PB-261113-02',productId:'cheese',product:'Tempe Chips Cheese',date:'2026-11-10',due:'2026-11-13',quantity:120,stage:'complete',orderId:orders.at(-6)?.id||'',assignee:'Ari Pratama',note:'Dispatched on 13 November.'}
    ];
    const recipes = products.slice(0,6).map((product,i)=>({id:'BOM-'+product.sku,productId:product.id,name:product.name,yield:120,unit:'packs',version:1,lines:[{materialId:'tempeh',name:m('tempeh').name,qty:8.4,unit:'kg'},{materialId:'seasoning',name:m('seasoning').name,qty:Number((.2+i*.02).toFixed(2)),unit:'kg'},{materialId:'oil',name:m('oil').name,qty:3,unit:'L'},{materialId:'pouch',name:m('pouch').name,qty:120,unit:'pcs'},{materialId:'label',name:m('label').name,qty:120,unit:'pcs'},{materialId:'carton',name:m('carton').name,qty:10,unit:'pcs'}],stages:[{name:'Prepare & inoculate',hours:2},{name:'Ferment',hours:42},{name:'Slice, fry & season',hours:3},{name:'Pack & inspect',hours:2}],notes:'Sample production specification. Scale quantities to the planned output.'}));
    const requests = [
      {id:'REQ-016',memberId:'t-rafi',member:'Rafi Wijaya',type:'leave',from:'2026-11-20',to:'2026-11-20',reason:'Personal appointment',status:'pending'},
      {id:'REQ-017',memberId:'t-nadia',member:'Nadia Putri',type:'shift',from:'2026-11-18',to:'2026-11-18',reason:'Cover the afternoon dispatch window',requestedShift:'09:00–17:00',status:'pending'}
    ];
    return {version:5,products,orders,contacts,purchases,invoices,movements,batches,recipes,team,requests,events:[],savedViews:[]};
  }
  let state=seeds();
  try { const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved&&saved.version===5&&['orders','contacts','purchases','invoices','movements','batches','recipes','team','requests','events'].every(key=>Array.isArray(saved[key])))state={...state,...saved}; } catch (_) {}
  function publish(){listeners.forEach(fn=>{try{fn(state);}catch(error){console.error('ERP module refresh failed',error);}});window.dispatchEvent(new CustomEvent('suite:change'));}
  function commit(title,detail,mutate,options={}){
    const next=clone(state);
    try {
      if(mutate)mutate(next);
      next.events.unshift({id:id('EV'),at:new Date().toISOString(),title,detail,record:options.record||'',path:options.path||'/home'});
      next.events=next.events.slice(0,150);
      localStorage.setItem(KEY,JSON.stringify(next));
    }catch(error){window.ERP.notify(error.message||'This change could not be saved. Your entries remain available.');return false;}
    state=next;publish();window.dispatchEvent(new CustomEvent('suite:committed',{detail:next.events[0]}));return true;
  }
  function orderRecords(){
    const snap=window.ERP.snapshot().order;
    let status='draft';try{status=JSON.parse(localStorage.getItem('sweet-times-terminal-workflow-v4')||'{}').status==='confirmed'?'confirmed':'draft';}catch(_){}
    const match=state.contacts.find(c=>c.name.toLowerCase()===(snap.data.customer||'').toLowerCase());
    return [{id:snap.id,customerId:match?.id||'c-cahaya',customer:snap.data.customer||'Customer not set',date:snap.data.orderDate||today,deliveryDate:snap.data.deliveryDate||today,status,channel:'Wholesale',lines:snap.lines.map(x=>({productId:x.key,name:x.name,qty:x.qty,price:x.price})),total:snap.totals.amount,quantity:snap.totals.quantity,reference:snap.data.reference||'',owner:'Mira'},...state.orders];
  }
  function materials(){return window.ERP.snapshot().batch.stock;}
  function receivePurchase(purchaseID){
    const po=state.purchases.find(x=>x.id===purchaseID);
    if(!po||po.status!=='ordered'){window.ERP.notify('Only an ordered purchase can be received.');return false;}
    const previous=materials().map(x=>({id:x.id,qty:x.qty}));
    const next=clone(previous);
    for(const line of po.lines){const item=next.find(x=>x.id===line.materialId);if(!item||!Number.isFinite(line.qty)||line.qty<=0){window.ERP.notify('Check the material quantities before receiving.');return false;}item.qty=Math.round((item.qty+line.qty)*100)/100;}
    if(!window.ERP.applyStockBalances(next))return false;
    const ok=commit('Purchase received',po.supplier+' · '+po.lines.length+' material lines',draft=>{
      draft.purchases.find(x=>x.id===purchaseID).status='received';
      po.lines.forEach(line=>{const material=materials().find(x=>x.id===line.materialId);draft.movements.unshift({id:id('MOV'),date:today,materialId:line.materialId,material:line.name,qty:line.qty,unit:line.unit,type:'receipt',reference:purchaseID,location:material.location});});
    },{record:purchaseID,path:'/purchasing'});
    if(!ok)window.ERP.applyStockBalances(previous);
    return ok;
  }
  function invoiceOrder(orderID){
    const existing=state.invoices.find(x=>x.orderId===orderID);if(existing)return existing.id;
    const order=orderRecords().find(x=>x.id===orderID);
    if(!order||!['confirmed','packing','completed'].includes(order.status)){window.ERP.notify('Confirm this order before creating an invoice.');return null;}
    if(!Number.isFinite(order.total)||order.total<=0){window.ERP.notify('The order needs a valid total greater than zero before it can be invoiced.');return null;}
    const invoiceID='INV-2611-'+String(state.invoices.length+1).padStart(3,'0');
    return commit('Invoice created',order.customer+' · '+orderID,draft=>draft.invoices.unshift({id:invoiceID,orderId:orderID,customer:order.customer,lines:clone(order.lines),date:today,due:shiftDate(today,14),amount:order.total,paid:0,status:'open',payments:[]}),{record:invoiceID,path:'/finance'})?invoiceID:null;
  }
  function adjustMaterial(materialID,qty,reason){
    const material=materials().find(x=>x.id===materialID);
    if(!material||!Number.isFinite(qty)||qty<0||qty>999999||(material.unit==='pcs'&&!Number.isInteger(qty)))return false;
    const previous=material.qty;
    if(!window.ERP.applyStockBalances([{id:materialID,qty}]))return false;
    const ok=commit('Stock adjusted',material.name+' · '+reason,draft=>draft.movements.unshift({id:id('MOV'),date:today,materialId:material.id,material:material.name,qty:Math.round((qty-previous)*100)/100,unit:material.unit,type:'adjustment',reference:reason,location:material.location}),{record:material.code,path:'/movements'});
    if(!ok)window.ERP.applyStockBalances([{id:materialID,qty:previous}]);return ok;
  }
  window.SuiteStore=Object.freeze({today,get state(){return state;},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},commit,record:(title,detail,options)=>commit(title,detail,null,options),orderRecords,materials,receivePurchase,invoiceOrder,adjustMaterial,id,shiftDate});
  // A legacy inventory reset is a balance correction, not an erasure of history.
  // Ledger-based deltas also repair drift left by resets performed before this listener existed.
  window.addEventListener('erp:stockreset',event=>{
    const data=event.detail;
    if(!data?.persisted||!Array.isArray(data.balances))return;
    data.handled=true;
    const current=materials();
    const seen=new Set();
    const changes=[];
    for(const balance of data.balances){
      const material=current.find(item=>item.id===balance.id);
      if(!material||seen.has(balance.id)||!Number.isFinite(balance.qty)||balance.qty<0||balance.qty>999999||(material.unit==='pcs'&&!Number.isInteger(balance.qty))||material.qty!==balance.qty){
        window.ERP.notify('The stock reset could not be reconciled with the movement register.');return;
      }
      seen.add(balance.id);
      const recordedBalance=state.movements.filter(row=>row.materialId===balance.id).reduce((sum,row)=>sum+Number(row.qty),0);
      const difference=Math.round((balance.qty-recordedBalance)*100)/100;
      if(!Number.isFinite(difference)){window.ERP.notify('The stock history contains an invalid quantity. The reset was not saved.');return;}
      if(difference!==0)changes.push({material,qty:difference});
    }
    if(!changes.length){data.recorded=true;return;}
    data.recorded=commit('Sample inventory reset',changes.length+' material balances reconciled',draft=>{
      changes.forEach(({material,qty})=>draft.movements.unshift({id:id('MOV'),date:today,materialId:material.id,material:material.name,qty,unit:material.unit,type:'adjustment',reference:'Sample reset',location:material.location}));
    },{record:'INVENTORY / SAMPLE RESET',path:'/movements'});
  });
  // Existing stock inspector writes also join the movement register.
  window.addEventListener('erp:stockupdated',event=>{const d=event.detail;if(d.persisted&&d.qty!==d.previous)commit('Stock balance adjusted',d.name+' · '+d.previous+' → '+d.qty,draft=>draft.movements.unshift({id:id('MOV'),date:today,materialId:d.id,material:d.name,qty:Math.round((d.qty-d.previous)*100)/100,unit:d.unit,type:'adjustment',reference:'Balance count',location:materials().find(x=>x.id===d.id)?.location||'Main kitchen'}),{record:'MATERIAL / '+d.id.toUpperCase(),path:'/movements'});});
})();
