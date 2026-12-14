(function(){
 'use strict';
 const S=window.SuiteStore,U=window.SuiteUI,$=s=>document.querySelector(s),live='SO-261116-042';
 const state={query:'',status:[],channel:[],customerId:[],customer:'',from:'',to:'',productId:[],valueMode:'orders',sort:'date',direction:-1,page:1,selected:new Set()};
 const size=12;
 const values=select=>[...select.selectedOptions].map(option=>option.value).filter(value=>value&&value!=='all');
 const array=value=>(Array.isArray(value)?value:[value]).filter(item=>item&&item!=='all');
 const setValues=(select,items)=>[...select.options].forEach(option=>option.selected=items.includes(option.value));
 const matchingLines=()=>state.valueMode==='matching-lines'&&state.productId.length>0;
 function amounts(order){
  if(!matchingLines())return {total:order.total,quantity:order.quantity};
  return order.lines.filter(line=>state.productId.includes(line.productId)).reduce((result,line)=>({total:result.total+line.qty*line.price,quantity:result.quantity+line.qty}),{total:0,quantity:0});
 }
 function filtered(){
  return S.orderRecords().filter(o=>(!state.query||[o.id,o.customer,o.reference].join(' ').toLowerCase().includes(state.query))&&
   (!state.status.length||state.status.some(status=>status==='committed'?['confirmed','packing','completed'].includes(o.status):status==='open'?['confirmed','packing'].includes(o.status):o.status===status))&&
   (!state.channel.length||state.channel.includes(o.channel))&&(!state.customerId.length||state.customerId.includes(o.customerId))&&(!state.customer||o.customer===state.customer)&&
   (!state.from||o.date>=state.from)&&(!state.to||o.date<=state.to)&&(!state.productId.length||o.lines.some(l=>state.productId.includes(l.productId))))
   .sort((a,b)=>{const av=state.sort==='total'?amounts(a).total:a[state.sort],bv=state.sort==='total'?amounts(b).total:b[state.sort];const cmp=typeof av==='number'?av-bv:String(av).localeCompare(String(bv));return cmp*state.direction||b.id.localeCompare(a.id);});
 }
 function csv(rows,name='sweet-times-sales.csv'){
  const allocated=matchingLines(),products=allocated?S.state.products.filter(item=>state.productId.includes(item.id)).map(item=>item.name).join('; '):'';
  U.downloadCSV(name,['Order','Date','Customer','Delivery','Channel','Status',allocated?'Matched quantity':'Quantity',allocated?'Matched value IDR':'Value IDR','Reference','Value scope','Matching product'],rows.map(o=>{const value=amounts(o);return[o.id,o.date,o.customer,o.deliveryDate,o.channel,o.status,value.quantity,value.total,o.reference,allocated?'Matching product lines only':'Full order',products];}));
 }
 function selectors(){
  const customer=$('#sales-customer');
  customer.innerHTML='<option value="">All customers</option>'+S.state.contacts.filter(c=>c.type==='customer').map(c=>'<option value="'+U.esc(c.id)+'">'+U.esc(c.name)+'</option>').join('');setValues(customer,state.customerId);
  $('#sales-product').innerHTML='<option value="">All products</option>'+S.state.products.map(p=>'<option value="'+U.esc(p.id)+'">'+U.esc(p.name)+'</option>').join('');setValues($('#sales-product'),state.productId);window.SearchSelect?.refresh();
 }
 function bulk(){
  const rows=filtered(),slice=rows.slice((state.page-1)*size,state.page*size),input=$('#sales-check-all');
  // Selection is a state of the permanent register toolbar, never a new row.
  $('#sales-bulk').dataset.hasSelection=String(Boolean(state.selected.size));
  $('#sales-selected-count').textContent=state.selected.size+' selected';
  $('#sales-selected-export').disabled=!state.selected.size;
  $('#sales-clear-selection').disabled=!state.selected.size;
  $('#sales-bulk-packing').disabled=!S.orderRecords().some(o=>state.selected.has(o.id)&&o.status==='confirmed'&&o.id!==live);
  if(input){input.checked=!!slice.length&&slice.every(o=>state.selected.has(o.id));input.indeterminate=!input.checked&&slice.some(o=>state.selected.has(o.id));}
 }
 function syncSelection(){
  $('#order-register-list').querySelectorAll('input[type="checkbox"]').forEach(input=>{
   input.checked=state.selected.has(input.id.replace(/^select-/,''));
  });
  bulk();
 }
 function render(){
  const rows=filtered();const pageCount=Math.max(1,Math.ceil(rows.length/size));state.page=Math.min(state.page,pageCount);const current=rows.slice((state.page-1)*size,state.page*size);
  const allocated=matchingLines(),valueTotal=rows.reduce((sum,order)=>sum+amounts(order).total,0),quantityTotal=rows.reduce((sum,order)=>sum+amounts(order).quantity,0);
  $('#sales-count').textContent=U.number(rows.length);$('#sales-total').textContent=U.money(valueTotal);$('#sales-quantity').textContent=U.number(quantityTotal);
  $('#sales-total').closest('.suite-kpi').querySelector('span').textContent=allocated?'Matched value':'Order value';
  $('#sales-total').closest('.suite-kpi').querySelector('small').textContent=allocated?'Selected products only · IDR':'Current filters · IDR';
  $('#sales-quantity').closest('.suite-kpi').querySelector('span').textContent=allocated?'Matched units':'Units ordered';
  $('#sales-quantity').closest('.suite-kpi').querySelector('small').textContent=allocated?'Selected product lines only':'Across all order lines';
  $('[data-sales-sort="total"] button').textContent=allocated?'Matched value':'Value';
  $('#sales-open-count strong').textContent=U.number(S.orderRecords().filter(o=>['confirmed','packing'].includes(o.status)).length);
  $('#sales-result-count').textContent=rows.length+' matching orders · '+U.money(valueTotal)+(allocated?' matched value':'');
  $('#sales-filter-note').textContent=allocated?'Allocated to '+(S.state.products.filter(product=>state.productId.includes(product.id)).map(product=>product.name).join(', ')||'selected products')+' only · open a record for the full order':state.productId.length?'Contains any selected product · values include all order lines':'Click a column heading to sort.';
  $('#sales-range-error').hidden=!(state.from&&state.to&&state.from>state.to);
  U.refresh($('#order-register-list'),()=>{$('#order-register-list').innerHTML=current.map(o=>{const value=amounts(o);return '<tr data-key="'+U.esc(o.id)+'"><td class="sales-check-cell">'+window.centerBloomMarkup({id:'select-'+o.id,label:'Select '+o.id,checked:state.selected.has(o.id)})+'</td><td><button type="button" class="sales-record-button" id="sales-record-'+U.esc(o.id)+'" data-sales-open="'+U.esc(o.id)+'">'+U.esc(o.customer)+'<small>'+U.esc(o.id)+' · '+U.date(o.date)+'</small></button></td><td>'+U.date(o.deliveryDate)+'</td><td>'+U.esc(o.channel)+'</td><td>'+U.status(o.status)+'</td><td class="numeric"><strong>'+U.money(value.total)+'</strong><small>'+U.number(value.quantity)+(allocated?' matched packs':' packs')+'</small></td><td><button type="button" class="suite-record-link" id="sales-inspect-'+U.esc(o.id)+'" data-sales-open="'+U.esc(o.id)+'" aria-label="Open '+U.esc(o.id)+'">↗</button></td></tr>';}).join('');});
  $('#order-empty').hidden=!!rows.length;$('#order-empty').innerHTML=rows.length?'':U.empty('No matching orders','Adjust the filters or create a new order.');
  $('#sales-page-count').textContent=rows.length?'Showing '+((state.page-1)*size+1)+'–'+Math.min(state.page*size,rows.length)+' of '+rows.length:'0 orders';$('#sales-page-number').textContent=state.page+' / '+pageCount;$('#sales-prev').disabled=state.page===1;$('#sales-next').disabled=state.page===pageCount;
  document.querySelectorAll('[data-sales-sort]').forEach(th=>th.setAttribute('aria-sort',th.dataset.salesSort===state.sort?(state.direction===1?'ascending':'descending'):'none'));
  bulk();window.SearchSelect?.refresh();
 }
 function clear(renderNow=true){Object.assign(state,{query:'',status:[],channel:[],customerId:[],customer:'',from:'',to:'',productId:[],valueMode:'orders',page:1});state.selected.clear();['#order-search','#sales-channel','#sales-customer','#sales-from','#sales-to','#sales-product'].forEach(s=>$(s).value='');$('#order-filter').value='';if(renderNow)render();window.SearchSelect?.refresh();}
 function sync(){const map={'#order-search':'query','#order-filter':'status','#sales-channel':'channel','#sales-customer':'customerId','#sales-from':'from','#sales-to':'to','#sales-product':'productId'};Object.entries(map).forEach(([id,key])=>$(id).multiple?setValues($(id),state[key]):$(id).value=state[key]);window.SearchSelect?.refresh();}
 function stageOrder(id,next){
  const order=S.state.orders.find(o=>o.id===id);const transitions={draft:'confirmed',confirmed:'packing',packing:'completed'};
  if(!order||transitions[order.status]!==next)return;
  const action=()=>{if(S.commit('Order '+next,order.customer+' · '+U.number(order.quantity)+' packs',draft=>draft.orders.find(o=>o.id===id).status=next,{record:id,path:'/sales'})){
   U.complete({eyebrow:'SALES / '+next.toUpperCase(),title:next==='confirmed'?'Order confirmed':next==='packing'?'Ready for packing':'Order completed',record:id,description:order.customer+' · '+U.date(order.deliveryDate),metrics:[{label:'Quantity',value:U.number(order.quantity)+' packs'},{label:'Order value',value:U.money(order.total)},{label:'Stage',value:next.charAt(0).toUpperCase()+next.slice(1)}],primary:{label:next==='confirmed'?'Create invoice':'Back to orders',run:()=>{if(next==='confirmed'){const inv=S.invoiceOrder(id);if(inv){window.TerminalRouter.go('/finance');window.SuiteCommerce.openInvoice(inv);}}else window.TerminalRouter.go('/sales');}},secondary:{label:'Inspect order',run:()=>openOrder(id)}});
  }};
  U.open({title:next==='confirmed'?'Confirm this order?':next==='packing'?'Move to packing?':'Complete this order?',eyebrow:id,html:'<p>'+U.esc(order.customer)+' · '+U.number(order.quantity)+' packs · '+U.money(order.total)+'</p><p>'+({confirmed:'The order becomes available for invoicing and production planning.',packing:'The order will appear in the packing queue.',completed:'Confirm that this order has been fulfilled. Its completed value will appear in sales reports.'}[next])+'</p>',actions:[{label:'Cancel',run:U.close},{label:{confirmed:'Confirm order',packing:'Move to packing',completed:'Complete order'}[next],primary:true,run:action}]});
 }
 function openOrder(id){
  if(id===live){U.close();window.TerminalRouter.go('/sales/'+live);return;}
  const o=S.orderRecords().find(x=>x.id===id);if(!o)return;
  const inv=S.state.invoices.find(x=>x.orderId===id);const next={draft:'confirmed',confirmed:'packing',packing:'completed'}[o.status];
  const actions=[{label:'Close',run:U.close}];if(o.status==='draft')actions.push({label:'Edit order',run:()=>createOrder(id)});if(next)actions.push({label:{confirmed:'Review & confirm',packing:'Move to packing',completed:'Complete order'}[next],primary:true,run:()=>stageOrder(id,next)});
  const dialog=U.open({title:o.customer,eyebrow:'SALES / '+o.id,drawer:true,html:U.status(o.status)+'<p class="sales-total-label">ORDER VALUE / IDR</p><div class="sales-detail-total">'+U.money(o.total)+'</div><dl class="suite-detail-list"><div><dt>Created</dt><dd>'+U.date(o.date)+'</dd></div><div><dt>Delivery</dt><dd>'+U.date(o.deliveryDate)+'</dd></div><div><dt>Channel</dt><dd>'+U.esc(o.channel)+'</dd></div><div><dt>Reference</dt><dd>'+U.esc(o.reference||'—')+'</dd></div></dl><div class="suite-scroll"><table class="suite-table"><thead><tr><th>Product</th><th class="numeric">Qty</th><th class="numeric">Amount</th></tr></thead><tbody>'+o.lines.map(l=>'<tr><td>'+U.esc(l.name)+'<small>'+U.money(l.price)+' / pack</small></td><td class="numeric">'+U.number(l.qty)+'</td><td class="numeric">'+U.money(l.qty*l.price)+'</td></tr>').join('')+'</tbody></table></div><div class="suite-heading-actions"><button type="button" class="suite-button" id="sales-contact-link">Customer record ↗</button>'+(['confirmed','packing','completed'].includes(o.status)?'<button type="button" class="suite-button" id="sales-invoice-link">'+(inv?'View '+U.esc(inv.id):'Create invoice')+' ↗</button>':'')+'</div>',actions});
  dialog.querySelector('#sales-contact-link').addEventListener('click',()=>{U.close();window.TerminalRouter.go('/contacts');window.SuiteOperations.openContact(o.customerId);});
  dialog.querySelector('#sales-invoice-link')?.addEventListener('click',()=>{const invoice=inv?.id||S.invoiceOrder(id);if(invoice){U.close();window.TerminalRouter.go('/finance');window.SuiteCommerce.openInvoice(invoice);}});
 }
 function createOrder(editID){
  const current=S.state.orders.find(o=>o.id===editID);if(current&&current.status!=='draft')return;
  const customers=S.state.contacts.filter(c=>c.type==='customer'&&c.status==='active');
  let lines=current?current.lines.map(l=>({...l})):[{productId:S.state.products[0].id,name:S.state.products[0].name,qty:60,price:S.state.products[0].price}];
  const html='<form id="sales-create-form"><div class="suite-form-grid"><label class="suite-field">Customer<select name="customer" required>'+customers.map(c=>'<option value="'+U.esc(c.id)+'"'+(current?.customerId===c.id?' selected':'')+'>'+U.esc(c.name)+'</option>').join('')+'</select></label><label class="suite-field">Channel<select name="channel">'+['Wholesale','Online','Retail'].map(c=>'<option'+(current?.channel===c?' selected':'')+'>'+c+'</option>').join('')+'</select></label><label class="suite-field">Order date<input name="date" type="date" required value="'+(current?.date||S.today)+'"></label><label class="suite-field">Delivery date<input name="delivery" type="date" required value="'+(current?.deliveryDate||S.shiftDate(S.today,2))+'"></label><label class="suite-field span-2">Customer reference<input name="reference" maxlength="60" value="'+U.esc(current?.reference||'')+'" placeholder="Optional purchase order reference"></label></div><div class="sales-lines-editor" id="sales-editor-lines"></div><button type="button" class="suite-button" id="sales-add-line">Add product ＋</button><div class="sales-editor-total"><span>Draft order total</span><strong id="sales-editor-total"></strong></div><p class="suite-error" id="sales-create-error" hidden role="alert"></p></form>';
  const dialog=U.open({title:current?'Edit draft order':'Create sales order',eyebrow:'SALES / DRAFT',wide:true,html,actions:[{label:'Cancel',run:U.close},{label:'Save draft',primary:true,run:()=>{
   const form=dialog.querySelector('form');if(!form.reportValidity())return;const error=dialog.querySelector('#sales-create-error');
   const data=new FormData(form);const fail=message=>{error.textContent=message;error.hidden=false;};
   if(!customers.length)return fail('Create an active customer before adding an order.');
   if(data.get('delivery')<data.get('date'))return fail('Delivery must be on or after the order date.');
   if(!lines.length||lines.some(l=>!Number.isInteger(l.qty)||l.qty<=0||l.qty>100000||!Number.isFinite(l.price)||l.price<0||l.price>100000000))return fail('Each line needs a whole quantity from 1 to 100,000 and a valid unit price.');
   if(new Set(lines.map(l=>l.productId)).size!==lines.length)return fail('Combine duplicate products into a single line.');
   const customer=S.state.contacts.find(c=>c.id===data.get('customer'));if(!customer)return fail('Select a valid customer.');
   const prefix='SO-'+S.today.replaceAll('-','').slice(2)+'-';const existingIDs=new Set(S.orderRecords().map(order=>order.id));let sequence=1;while(existingIDs.has(prefix+String(sequence).padStart(3,'0')))sequence++;const id=current?.id||prefix+String(sequence).padStart(3,'0');const order={id,customerId:customer.id,customer:customer.name,date:data.get('date'),deliveryDate:data.get('delivery'),status:'draft',channel:data.get('channel'),lines:lines.map(l=>({...l})),total:lines.reduce((sum,l)=>sum+l.qty*l.price,0),quantity:lines.reduce((sum,l)=>sum+l.qty,0),reference:String(data.get('reference')).trim(),owner:'Mira'};
   if(S.commit(current?'Order updated':'Sales order created',customer.name+' · '+U.number(order.quantity)+' packs',draft=>{if(current)draft.orders[draft.orders.findIndex(o=>o.id===id)]=order;else draft.orders.unshift(order);},{record:id,path:'/sales'})){U.close();U.saved(current?'Draft updated':'Draft created',customer.name+' · '+U.money(order.total),id);openOrder(id);}
  }}]});
  function renderLines(){const host=dialog.querySelector('#sales-editor-lines');host.innerHTML=lines.map((l,index)=>'<div class="sales-editor-line" data-line="'+index+'"><label class="suite-field">Product<select data-line-product>'+S.state.products.map(p=>'<option value="'+U.esc(p.id)+'"'+(p.id===l.productId?' selected':'')+'>'+U.esc(p.name)+'</option>').join('')+'</select></label><label class="suite-field">Quantity<input type="number" min="1" max="100000" step="1" value="'+l.qty+'" data-line-qty required></label><label class="suite-field">Unit price<input type="number" min="0" max="100000000" step="1" value="'+l.price+'" data-line-price required></label><button type="button" data-line-remove="'+index+'" aria-label="Remove product '+(index+1)+'"'+(lines.length===1?' disabled':'')+'>×</button></div>').join('');window.SearchSelect?.enhance(host);updateTotal();}
  function updateTotal(){dialog.querySelector('#sales-editor-total').textContent=U.money(lines.reduce((s,l)=>s+l.qty*l.price,0));}
  dialog.querySelector('#sales-editor-lines').addEventListener('change',event=>{const row=event.target.closest('[data-line]');if(!row)return;const l=lines[Number(row.dataset.line)];if(event.target.matches('[data-line-product]')){const p=S.state.products.find(p=>p.id===event.target.value);Object.assign(l,{productId:p.id,name:p.name,price:p.price});row.querySelector('[data-line-price]').value=p.price;}else if(event.target.matches('[data-line-qty]'))l.qty=Number(event.target.value);else if(event.target.matches('[data-line-price]'))l.price=Number(event.target.value);updateTotal();});
  dialog.querySelector('#sales-editor-lines').addEventListener('input',event=>{const row=event.target.closest('[data-line]');if(!row)return;const l=lines[Number(row.dataset.line)];if(event.target.matches('[data-line-qty]'))l.qty=Number(event.target.value);if(event.target.matches('[data-line-price]'))l.price=Number(event.target.value);updateTotal();});
  dialog.querySelector('#sales-editor-lines').addEventListener('click',event=>{const remove=event.target.closest('[data-line-remove]');if(remove&&lines.length>1){const index=Number(remove.dataset.lineRemove);lines.splice(index,1);renderLines();dialog.querySelector('[data-line="'+Math.min(index,lines.length-1)+'"] select').focus();}});
  dialog.querySelector('#sales-add-line').addEventListener('click',()=>{if(lines.length>=S.state.products.length)return;const p=S.state.products.find(p=>!lines.some(l=>l.productId===p.id));lines.push({productId:p.id,name:p.name,qty:12,price:p.price});renderLines();dialog.querySelector('.sales-editor-line:last-child select').focus();});renderLines();
 }
 window.SuiteSales=Object.freeze({render,openOrder,createOrder});
 const fields={'#order-search':'query','#order-filter':'status','#sales-channel':'channel','#sales-customer':'customerId','#sales-from':'from','#sales-to':'to','#sales-product':'productId'};
 Object.entries(fields).forEach(([selector,key])=>$(selector).addEventListener(selector==='#order-search'?'input':'change',()=>{state[key]=$(selector).multiple?values($(selector)):$(selector).value.trim();if(key==='query')state.query=state.query.toLowerCase();if(key==='customerId')state.customer='';if(key==='productId')state.valueMode='orders';state.page=1;state.selected.clear();render();}));
 $('#sales-reset').addEventListener('click',clear);$('#sales-new').addEventListener('click',()=>createOrder());$('#sales-export').addEventListener('click',()=>csv(filtered()));$('#sales-selected-export').addEventListener('click',()=>csv(S.orderRecords().filter(o=>state.selected.has(o.id)),'sweet-times-selected-orders.csv'));
 $('#sales-prev').addEventListener('click',()=>{state.page--;render();});$('#sales-next').addEventListener('click',()=>{state.page++;render();});
 document.querySelectorAll('[data-sales-sort]').forEach(th=>th.querySelector('button').addEventListener('click',()=>{state.direction=state.sort===th.dataset.salesSort?-state.direction:(th.dataset.salesSort==='total'?-1:1);state.sort=th.dataset.salesSort;render();}));
 $('#order-register-list').addEventListener('click',event=>{const button=event.target.closest('[data-sales-open]');if(button)openOrder(button.dataset.salesOpen);});
 $('#order-register-list').addEventListener('change',event=>{if(event.target.type!=='checkbox')return;const id=event.target.id.replace(/^select-/,'');event.target.checked?state.selected.add(id):state.selected.delete(id);bulk();});
 U.mountChecks($('#sales-select-all'));
 // mountChecks also accepts a containing element, so initialize the header host itself.
 if(!$('#sales-check-all'))$('#sales-select-all').innerHTML=window.centerBloomMarkup({id:'sales-check-all',label:'Select this page'});
 $('#sales-check-all').addEventListener('change',event=>{filtered().slice((state.page-1)*size,state.page*size).forEach(o=>event.target.checked?state.selected.add(o.id):state.selected.delete(o.id));syncSelection();});
 $('#sales-clear-selection').addEventListener('click',()=>{
  state.selected.clear();
  // Return keyboard focus before the Clear action becomes disabled. Reusing
  // the row nodes also keeps their focus and Center Bloom transitions intact.
  $('#sales-check-all').focus({preventScroll:true});
  syncSelection();
 });
 $('#sales-bulk-packing').addEventListener('click',()=>{const ids=S.state.orders.filter(o=>state.selected.has(o.id)&&o.status==='confirmed').map(o=>o.id);if(!ids.length)return;U.open({title:'Move '+ids.length+' orders to packing?',eyebrow:'SALES / BULK ACTION',html:'<p>Only the selected confirmed orders will change. Other selected stages remain as they are.</p>',actions:[{label:'Cancel',run:U.close},{label:'Move to packing',primary:true,run:()=>{if(S.commit('Orders moved to packing',ids.length+' confirmed orders',draft=>draft.orders.forEach(o=>{if(ids.includes(o.id))o.status='packing';}),{path:'/sales'})){state.selected.clear();U.close();render();U.saved('Packing queue updated',ids.length+' orders are ready for packing','SALES');}}}]});});
 $('#sales-open-count').addEventListener('click',()=>{clear(false);state.status=['open'];sync();render();});
 window.addEventListener('suite:sales-filter',event=>{
  clear(false);const d=event.detail||{};
  const namedCustomer=d.customer&&!d.customerId?S.state.contacts.find(contact=>contact.type==='customer'&&(contact.name===d.customer||contact.company===d.customer)):null;
  const productId=array(d.productIds||d.productId);
  Object.assign(state,{from:d.from||'',to:d.to||'',channel:array(d.channels||d.channel),productId,valueMode:productId.length&&d.valueMode==='matching-lines'?'matching-lines':'orders',customerId:array(d.customerIds||d.customerId||namedCustomer?.id),customer:'',query:!d.customerId&&!namedCustomer&&d.customer?String(d.customer).toLowerCase():'',status:array(d.statuses||d.scope||d.status)});
  selectors();sync();render();
 });
 S.subscribe(()=>{selectors();render();});window.addEventListener('terminal:route',event=>{if(event.detail.path==='/sales'){selectors();render();}});['erp:orderchange','erp:draftsaved','erp:orderreset'].forEach(name=>window.addEventListener(name,render));selectors();render();
})();
