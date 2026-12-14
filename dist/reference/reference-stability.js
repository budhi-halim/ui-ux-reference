/** Browser containment shared by the adapted library.
 * Dimensions are measured from the rendered table, never a second row style.
 * Five visible records is the existing initial page-size preference.
 */
import {mountReservedScrollbar} from './reserved-scrollbar.js';

export function mountTableViewport(scroller,{fixed=false,visibleRows=5,signal}={}){
  const life=new AbortController(),rail=mountReservedScrollbar(scroller,{signal:life.signal});
  const table=scroller.querySelector('table');
  if(!table)return rail;
  scroller.classList.add('a-stable-table-viewport');
  let frame=0,disposed=false,lastRowHeight=0,layoutKey='';
  const measure=()=>{
    frame=0;if(disposed||!scroller.getClientRects().length)return;
    const rows=[...(table.tBodies[0]?.rows||[])].slice(0,visibleRows),row=rows[0],head=table.tHead;
    const rowHeight=row?.getBoundingClientRect().height||lastRowHeight;
    if(!rowHeight)return;
    lastRowHeight=rowHeight;
    const css=getComputedStyle(scroller);
    const type=getComputedStyle(table),cell=row?.cells[0]&&getComputedStyle(row.cells[0]);
    const key=[scroller.clientWidth,type.font,type.lineHeight,cell?.padding,cell?.font,cell?.lineHeight,document.documentElement.dataset.density,document.documentElement.dataset.text].join('|');
    // Paging and sorting must not use a differently wrapped first record to
    // resize the viewport. Only actual width/type/density changes reset its
    // budget. Measure all initially visible rows, not first-row height × count.
    if(fixed&&key===layoutKey&&scroller.style.blockSize){rail.refresh();return;}
    const border=(parseFloat(css.borderTopWidth)||0)+(parseFloat(css.borderBottomWidth)||0);
    const horizontal=scroller.scrollWidth>scroller.clientWidth+1?(parseFloat(css.getPropertyValue('--rs-track'))||12):0;
    const heights=rows.map(item=>item.getBoundingClientRect().height);
    const rowBudget=heights.reduce((sum,height)=>sum+height,0)+Math.max(0,visibleRows-heights.length)*Math.max(rowHeight,...heights);
    const size=(head?.getBoundingClientRect().height||0)+rowBudget+border+horizontal;
    layoutKey=key;
    const property=fixed?'blockSize':'maxBlockSize',value=`${size}px`;
    if(scroller.style[property]!==value)scroller.style[property]=value;
    rail.refresh();
  };
  const refresh=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(measure);};
  const resize=new ResizeObserver(refresh);resize.observe(scroller);resize.observe(table);
  const content=new MutationObserver(refresh);content.observe(table,{subtree:true,childList:true,characterData:true});
  document.addEventListener('referencepreferenceschange',refresh,{signal:life.signal});
  document.fonts?.ready.then(()=>{layoutKey='';refresh();});refresh();
  const dispose=()=>{if(disposed)return;disposed=true;life.abort();cancelAnimationFrame(frame);resize.disconnect();content.disconnect();rail.dispose();};
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();
  return{refresh,dispose};
}

/** Keep the existing list nodes/focus during a family change. Only searches
 * replace the result set; selection is a paint/ARIA update on the same nodes. */
export function paintCurrentFamily(list,attribute,id){
  for(const button of list.querySelectorAll(`[${attribute}]`)){
    if(button.getAttribute(attribute)===id)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  }
}
