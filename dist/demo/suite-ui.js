/* Common interaction primitives for the expanded terminal. */
(function(){
  'use strict';
  const root=document.documentElement;
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=value=>'Rp'+new Intl.NumberFormat('id-ID',{maximumFractionDigits:0}).format(Number(value)||0);
  const number=value=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(Number(value)||0);
  const date=value=>value?new Date(value+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'}):'Not set';
  const icon=name=>'<svg aria-hidden="true"><use href="#'+esc(name)+'"/></svg>';
  const reduced=()=>root.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const groups=new WeakMap();
  const activeAnimations=new Set();
  const tableLayers=new Map();
  function animate(node,frames,options){
    if(!node.animate)return;
    const animation=node.animate(frames,options);activeAnimations.add(animation);
    animation.finished.then(()=>{animation.cancel();activeAnimations.delete(animation);}).catch(()=>activeAnimations.delete(animation));
    return animation;
  }
  function directionalFrames(element,intent,distance=14){
    if(reduced()||element.contains(document.activeElement))return [{opacity:.55},{opacity:1}];
    const transform=intent?window.TerminalMotion.direction.translation(intent,distance,1.5):'translateY(4px)';
    return [{opacity:.45,transform},{opacity:1,transform:'none'}];
  }
  function settleTable(element){
    const record=tableLayers.get(element);if(!record)return;
    tableLayers.delete(element);
    record.animations.forEach(animation=>animation.cancel());
    record.layer.remove();element.style.opacity=record.opacity;
  }
  function settleTablesWithin(element){
    tableLayers.forEach((record,body)=>{if(!element||element===body||element.contains(body))settleTable(body);});
  }
  // Table transforms otherwise enlarge native scrollable overflow, even when
  // the final rows fit. Animate a bounded, non-interactive paint projection;
  // the real table always owns column sizes, scrolling, semantics and focus.
  function tableMotion(element,rows,positions,intent){
    const table=element.parentElement,viewport=table?.parentElement;
    if(element.tagName!=='TBODY'||table?.tagName!=='TABLE'||!viewport?.matches('.suite-scroll,.table-scroll')||!rows.length||element.contains(document.activeElement))return null;
    // Editable grids retain their live controls. Their update is a brief fade,
    // so no duplicate control can be initialized by the enhancement observers.
    if(element.querySelector('select,textarea,input:not([type="checkbox"]),[contenteditable="true"]'))return [];
    const cells=Array.from(rows[0].cells||[]);
    if(!cells.length||rows.length!==element.children.length||rows.some(row=>row.cells.length!==cells.length||Array.from(row.cells).some(cell=>cell.colSpan!==1)))return [];
    const bounds=element.getBoundingClientRect(),frame=viewport.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return [];
    const layer=document.createElement('div');layer.className='suite-table-motion-layer';layer.setAttribute('aria-hidden','true');layer.inert=true;
    Object.assign(layer.style,{left:(bounds.left-frame.left+viewport.scrollLeft-viewport.clientLeft)+'px',top:(bounds.top-frame.top+viewport.scrollTop-viewport.clientTop)+'px',width:bounds.width+'px',height:bounds.height+'px'});
    const copy=document.createElement('table');copy.className=table.className;copy.setAttribute('role','presentation');
    Object.assign(copy.style,{position:'absolute',inset:'0 auto auto 0',width:bounds.width+'px',minWidth:'0',maxWidth:'none',margin:'0',tableLayout:'fixed'});
    const columns=document.createElement('colgroup');cells.forEach(cell=>{const col=document.createElement('col');col.style.width=cell.getBoundingClientRect().width+'px';columns.append(col);});copy.append(columns);
    const body=element.cloneNode(true),originals=[element,...element.querySelectorAll('*')],copies=[body,...body.querySelectorAll('*')];
    const buttonStyles=['display','align-items','justify-content','gap','padding','border','border-radius','background','color','font','letter-spacing','text-align','line-height','width','height','box-sizing','white-space','vertical-align'];
    copies.forEach((node,index)=>{
      const original=originals[index];
      Array.from(node.attributes).forEach(attribute=>{if(/^(id|name|for|autofocus|tabindex|contenteditable|aria-.*|data-.*|on.*)$/.test(attribute.name))node.removeAttribute(attribute.name);});
      if(original.matches('input[type="checkbox"]')){
        // Freeze the purely visual Center Bloom state before removing its
        // native input. The projection never contains a second form control.
        const label=original.closest('.cb206'),visual=node.closest('.cb206');
        if(label&&visual){const from=[label,...label.querySelectorAll('*')],to=[visual,...visual.querySelectorAll('*')];from.forEach((part,i)=>{if(!to[i]||part.tagName==='INPUT')return;const style=getComputedStyle(part);['transform','opacity','display','color'].forEach(property=>to[i].style.setProperty(property,style.getPropertyValue(property)));});}
        node.remove();
      }else if(original.matches('button,a,label,summary')){
        const span=document.createElement('span');span.className=node.className;span.style.cssText=node.style.cssText;
        const style=getComputedStyle(original);buttonStyles.forEach(property=>span.style.setProperty(property,style.getPropertyValue(property)));
        while(node.firstChild)span.append(node.firstChild);node.replaceWith(span);
      }
    });
    const projected=Array.from(body.children),liveBounds=rows.map(row=>row.getBoundingClientRect());
    projected.forEach((row,i)=>{row.style.height=liveBounds[i].height+'px';Array.from(row.cells||[]).forEach(cell=>{cell.style.height=liveBounds[i].height+'px';});});
    copy.append(body);layer.append(copy);viewport.append(layer);
    const record={layer,rows:projected,keys:rows.map(row=>row.dataset.key),opacity:element.style.opacity,animations:[]};
    tableLayers.set(element,record);element.style.opacity='0';
    projected.forEach((row,i)=>{
      const before=positions.get(record.keys[i]),now=liveBounds[i],dx=before?before.left-now.left:0,dy=before?before.top-now.top:8;
      let frames;if(intent)frames=directionalFrames(row,intent,14);else if(Math.abs(dx)>.5||Math.abs(dy)>.5||!before)frames=[{transform:'translate('+dx+'px,'+dy+'px)',opacity:before?1:0},{transform:'none',opacity:1}];
      if(frames){const motion=animate(row,frames,{duration:intent?300:320,easing:'cubic-bezier(.16,1,.3,1)',delay:intent?Math.min(i*10,50):before?0:Math.min(i*12,72)});if(motion)record.animations.push(motion);}
    });
    if(!record.animations.length){settleTable(element);return [];}
    Promise.allSettled(record.animations.map(animation=>animation.finished)).then(()=>{if(tableLayers.get(element)===record)settleTable(element);});
    return record.animations;
  }
  // Explicit view changes use one plane, while record sorting retains FLIP.
  // Cancelling descendant refreshes avoids stacking two entrance translations.
  function enter(element,options={}){
    if(typeof element==='string')element=document.querySelector(element);
    const intent=options.intent||window.TerminalMotion?.direction.forUpdate(element);
    if(!element||!intent||element.closest('[hidden],.tm-route-enter'))return false;
    settleTablesWithin(element);
    activeAnimations.forEach(animation=>{const target=animation.effect?.target;if(target===element||element.contains(target))animation.cancel();});
    const animation=animate(element,directionalFrames(element,intent),{duration:reduced()?130:300,easing:'cubic-bezier(.16,1,.3,1)'});
    groups.set(element,animation?[animation]:[]);
    return true;
  }
  function refresh(element,mutate,options={}){
    if(typeof element==='string')element=document.querySelector(element);
    if(!element){mutate();return;}
    const intent=options.intent||window.TerminalMotion?.direction.forUpdate(element);
    const oldRows=Array.from(element.querySelectorAll(':scope > [data-key]'));
    const projection=tableLayers.get(element);
    const positions=projection?new Map(projection.rows.map((row,i)=>[projection.keys[i],row.getBoundingClientRect()])):new Map(oldRows.map(el=>[el.dataset.key,el.getBoundingClientRect()]));
    const focusID=element.contains(document.activeElement)?document.activeElement.id:null;
    settleTable(element);
    const previous=groups.get(element)||[];previous.forEach(a=>a&&a.cancel());
    mutate();
    if(focusID){const target=document.getElementById(focusID);if(target&&element.contains(target))target.focus({preventScroll:true});}
    if((!element.offsetParent&&getComputedStyle(element).position!=='fixed')||element.closest('.tm-route-enter'))return;
    const rows=Array.from(element.querySelectorAll(':scope > [data-key]'));
    const animations=[];
    if(reduced()){animations.push(animate(element,[{opacity:.6},{opacity:1}],{duration:130,easing:'ease-out'}));}
    else if(element.tagName==='TBODY'&&element.parentElement?.parentElement?.matches('.suite-scroll,.table-scroll')){
      const tableAnimations=tableMotion(element,rows,positions,intent);
      if(tableAnimations?.length)animations.push(...tableAnimations);
      else animations.push(animate(element,[{opacity:.65},{opacity:1}],{duration:150,easing:'ease-out'}));
    }
    else if(rows.length){
      rows.slice(0,60).forEach((el,i)=>{
        if(el.contains(document.activeElement))return;
        if(intent){
          animations.push(animate(el,directionalFrames(el,intent,14),{duration:300,easing:'cubic-bezier(.16,1,.3,1)',delay:Math.min(i*10,50)}));
          return;
        }
        const before=positions.get(el.dataset.key),now=el.getBoundingClientRect();
        const dy=before?before.top-now.top:8,dx=before?before.left-now.left:0;
        if(Math.abs(dx)>.5||Math.abs(dy)>.5||!before)animations.push(animate(el,[{transform:'translate('+dx+'px,'+dy+'px)',opacity:before?1:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)',delay:before?0:Math.min(i*12,72)}));
      });
    }else animations.push(animate(element,directionalFrames(element,intent),{duration:reduced()?130:220,easing:'cubic-bezier(.16,1,.3,1)'}));
    groups.set(element,animations.filter(Boolean));
    if(element.contains(document.activeElement))window.ControlFocus?.schedule();
    Promise.allSettled(animations.filter(Boolean).map(animation=>animation.finished)).then(()=>{if(element.contains(document.activeElement))window.ControlFocus?.schedule();});
  }
  const dialog=document.createElement('dialog');dialog.id='suite-dialog';dialog.className='suite-modal';document.body.append(dialog);
  let returnFocus=null,openOptions=null;
  let modalGeneration=0,entranceAnimation=null,exitAnimation=null,closeTimer=0;
  function restore(){if(document.querySelector('dialog[open]'))return;const target=returnFocus&&returnFocus.isConnected&&!returnFocus.closest('[hidden]')?returnFocus:document.querySelector('.view:not([hidden]) h1');if(target){if(!target.matches('a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]'))target.tabIndex=-1;target.focus({preventScroll:true});}returnFocus=null;}
  function cancelModalMotion(){
    modalGeneration++;
    clearTimeout(closeTimer);closeTimer=0;
    entranceAnimation?.cancel();exitAnimation?.cancel();
    entranceAnimation=null;exitAnimation=null;
    dialog.inert=false;
    dialog.style.removeProperty('--suite-modal-backdrop-start');
    delete dialog.dataset.modalPhase;
  }
  // Business flows keep an immediate close: a following save receipt, route,
  // or replacement dialog must never wait on an earlier visual callback.
  function close(){cancelModalMotion();if(dialog.open)dialog.close();}
  function settleEntrance(){
    if(!entranceAnimation||dialog.dataset.modalPhase==='closing')return;
    entranceAnimation.cancel();entranceAnimation=null;
    dialog.dataset.modalPhase='open';
    window.ControlFocus?.schedule();
  }
  function requestClose(){
    if(!dialog.open||dialog.dataset.modalPhase==='closing')return;
    // Native source BG/content tracks have separate reveal states. An early
    // dismissal cancels them directly instead of flashing a fully open plane
    // as the start of a normal exit animation.
    if(dialog.classList.contains('game-dialog')&&dialog.dataset.modalPhase==='opening'){close();return;}
    const gentle=reduced(),computed=getComputedStyle(dialog);
    const backdropOpacity=getComputedStyle(dialog,'::backdrop').opacity;
    const start={opacity:computed.opacity,transform:gentle?'none':computed.transform};
    const drawer=dialog.classList.contains('is-drawer');
    cancelModalMotion();
    const generation=modalGeneration;
    dialog.style.setProperty('--suite-modal-backdrop-start',backdropOpacity);
    dialog.dataset.modalPhase='closing';
    // Keep the modal in the top layer until its exit completes, while blocking
    // a second action or form submission during the brief closing interval.
    dialog.inert=true;
    const sourceDialog=dialog.classList.contains('game-dialog');
    const duration=gentle?130:sourceDialog?(dialog.dataset.gameDialog==='confirmation'?166.667:133.333):240;
    function finish(){
      if(generation!==modalGeneration||!dialog.open||dialog.dataset.modalPhase!=='closing')return;
      close();
    }
    exitAnimation=animate(dialog,sourceDialog&&!gentle?[{transform:'none'},{transform:'none'}]:[start,{opacity:0,transform:gentle?'none':drawer?'translateX(18px)':'scale(.98)'}],{duration,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    if(!exitAnimation){finish();return;}
    exitAnimation.finished.then(finish,finish);
    // A backgrounded document or interrupted animation must not leave an
    // inert dialog open. Generation checks make this fallback safe on reopen.
    closeTimer=setTimeout(finish,duration+80);
  }
  dialog.addEventListener('close',()=>{if(!dialog.open){cancelModalMotion();restore();}});
  dialog.addEventListener('cancel',event=>{event.preventDefault();requestClose();});
  window.ModalBackdrop.bind(dialog,{closeButton:()=>dialog.querySelector('.suite-close')});
  dialog.addEventListener('pointerdown',event=>{if(event.target.closest('input,select,textarea,[contenteditable="true"]'))settleEntrance();},true);
  dialog.addEventListener('keydown',event=>{if(event.key!=='Escape')settleEntrance();},true);
  function open(options){
    window.TerminalNavigation?.close({instant:true,restoreFocus:false});
    const previousFocus=document.activeElement;
    cancelModalMotion();
    if(dialog.open){dialog.close();}else returnFocus=previousFocus;
    openOptions=options;
    dialog.className='suite-modal'+(options.wide?' is-wide':'')+(options.drawer?' is-drawer':'');
    dialog.innerHTML='<header class="suite-modal-head"><div><p class="micro">'+esc(options.eyebrow||'SWEET TIMES / RECORD')+'</p><h2 id="suite-dialog-title">'+esc(options.title)+'</h2></div><button class="suite-close" type="button" aria-label="Close dialog">'+icon('icon-close')+'</button></header><div class="suite-modal-body">'+options.html+'</div>'+(options.actions?.length?'<footer class="suite-modal-actions">'+options.actions.map((action,index)=>'<button type="button" class="suite-button'+(action.primary?' is-primary':'')+'" data-dialog-action="'+index+'">'+esc(action.label)+(action.primary?icon(action.icon||'icon-check'):'')+'</button>').join('')+'</footer>':'');
    window.GameDialog?.decorate(dialog,options);
    dialog.setAttribute('aria-labelledby','suite-dialog-title');
    dialog.querySelector('.suite-close').addEventListener('click',requestClose);
    dialog.querySelectorAll('[data-dialog-action]').forEach(button=>button.addEventListener('click',()=>{if(button.type!=='submit')options.actions[Number(button.dataset.dialogAction)].run(dialog);}));
    const forms=Array.from(dialog.querySelectorAll('form'));
    const primaryIndex=options.actions?.findIndex(action=>action.primary)??-1;
    if(forms.length===1&&primaryIndex>=0){if(!forms[0].id)forms[0].id='suite-active-form';const submit=dialog.querySelector('[data-dialog-action="'+primaryIndex+'"]');submit.type='submit';submit.setAttribute('form',forms[0].id);}
    forms.forEach(form=>form.addEventListener('submit',event=>{event.preventDefault();const primary=options.actions?.find(action=>action.primary);if(primary)primary.run(dialog);}));
    mountChecks(dialog);
    window.SearchSelect?.enhance(dialog);
    window.DateControls?.refresh(dialog);
    dialog.dataset.modalPhase='opening';
    dialog.showModal();
    window.GameDialog?.measure(dialog);
    const gentle=reduced();
    const generation=modalGeneration;
    const sourceDialog=dialog.classList.contains('game-dialog');
    entranceAnimation=animate(dialog,gentle?[{opacity:.65},{opacity:1}]:sourceDialog?[{transform:'none'},{transform:'none'}]:[{opacity:0,transform:options.drawer?'translateX(18px)':'scale(.98)'},{opacity:1,transform:'none'}],{duration:gentle?130:sourceDialog?416.667:options.drawer?320:420,easing:'cubic-bezier(.16,1,.3,1)'});
    const finishEntrance=()=>{if(generation===modalGeneration&&dialog.open&&dialog.dataset.modalPhase==='opening'){entranceAnimation=null;dialog.dataset.modalPhase='open';window.ControlFocus?.schedule();}};
    if(entranceAnimation)entranceAnimation.finished.then(finishEntrance,finishEntrance);else finishEntrance();
    if(options.onOpen)options.onOpen(dialog);
    return dialog;
  }
  function mountChecks(element){element.querySelectorAll('.check-host').forEach(host=>{if(host.querySelector('input'))return;host.innerHTML=window.centerBloomMarkup({id:host.dataset.check,label:host.dataset.label||'',name:host.dataset.check,value:host.dataset.value,checked:host.dataset.checked==='true'});});}
  function downloadCSV(filename,headers,rows){
    const cell=value=>{if(typeof value==='number')return String(value);let text=String(value??'');if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
    const blob=new Blob(['\uFEFF'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  }
  const status=value=>'<span class="suite-pill is-'+esc(String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-'))+'"><i aria-hidden="true"></i>'+esc(String(value).replace(/(^|\s)\S/g,c=>c.toUpperCase()))+'</span>';
  const empty=(title,description)=>'<div class="suite-empty">'+icon('icon-search')+'<h3>'+esc(title)+'</h3><p>'+esc(description)+'</p></div>';
  const saved=(title,detail,record)=>{window.TerminalMotion.saved({title,detail,record});window.TerminalSound?.play('save');};
  const complete=options=>{close();window.TerminalMotion.complete(options);window.TerminalSound?.play('complete');};
  function settleReducedMotion(){if(dialog.dataset.modalPhase==='closing')close();else settleEntrance();settleTablesWithin();activeAnimations.forEach(a=>a.cancel());activeAnimations.clear();}
  new MutationObserver(()=>{if(reduced())settleReducedMotion();}).observe(root,{attributes:true,attributeFilter:['data-motion']});
  window.addEventListener('terminal:route',()=>{returnFocus=null;close();settleTablesWithin();activeAnimations.forEach(a=>a.cancel());activeAnimations.clear();});
  window.addEventListener('resize',()=>settleTablesWithin());
  document.addEventListener('focusin',event=>{tableLayers.forEach((record,body)=>{if(body.contains(event.target))settleTable(body);});});
  document.addEventListener('pointerdown',event=>{tableLayers.forEach((record,body)=>{if(body.contains(event.target))settleTable(body);});},true);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event=>{if(event.matches)settleReducedMotion();});
  window.SuiteUI=Object.freeze({esc,money,number,date,icon,status,empty,open,close,saved,complete,refresh,enter,downloadCSV,mountChecks,reduced});
})();
