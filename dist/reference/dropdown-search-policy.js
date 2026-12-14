/** ERP selection policy, independent of the native game's SortNode owner.
 * Eight is a configurable browser default, not a recovered Endfield value. */
export const DROPDOWN_SEARCH_MODES = Object.freeze(['auto','always','never']);
export const DEFAULT_SEARCH_THRESHOLD = 8;
export function normalizeSearchMode(value, fallback = 'auto') {
  return DROPDOWN_SEARCH_MODES.includes(value) ? value : DROPDOWN_SEARCH_MODES.includes(fallback) ? fallback : 'auto';
}
export function validSearchThreshold(value) {
  if(!['string','number'].includes(typeof value)||String(value).trim()==='')return false;
  const number=Number(value);
  return Number.isSafeInteger(number)&&number>0;
}
export function normalizeSearchThreshold(value, fallback = DEFAULT_SEARCH_THRESHOLD) {
  return validSearchThreshold(value)?Number(value):validSearchThreshold(fallback)?Number(fallback):DEFAULT_SEARCH_THRESHOLD;
}
const optionGroup=option=>option.closest?.('optgroup');
export function visibleDropdownOptions(select) {
  return [...select.options].filter(option=>!option.hidden&&!optionGroup(option)?.hidden&&!(select.multiple&&(option.value===''||option.value==='all')));
}
export function selectableOptionCount(select) {
  return visibleDropdownOptions(select).filter(option=>!option.disabled&&!optionGroup(option)?.disabled).length;
}
export function resolveDropdownSearch({mode='auto',threshold=DEFAULT_SEARCH_THRESHOLD,count=0}={}) {
  const resolvedMode=normalizeSearchMode(mode),resolvedThreshold=normalizeSearchThreshold(threshold);
  const optionCount=Math.max(0,Math.trunc(Number(count)||0));
  return {mode:resolvedMode,threshold:resolvedThreshold,count:optionCount,searchable:resolvedMode==='always'||resolvedMode==='auto'&&optionCount>=resolvedThreshold};
}
/** Per-control API options > data attributes > installed/preview policy. */
export function dropdownSearchPolicy(select, defaults={}, overrides={}) {
  const mode=normalizeSearchMode(overrides.searchMode,normalizeSearchMode(select.dataset?.searchMode,defaults.mode));
  const threshold=normalizeSearchThreshold(overrides.searchThreshold,normalizeSearchThreshold(select.dataset?.searchThreshold,defaults.threshold));
  return resolveDropdownSearch({mode,threshold,count:selectableOptionCount(select)});
}
/** Hiding an editable search cannot leave either a hidden query or hidden focus.
 * Re-enabling it does not steal focus from the list, a chip or another control. */
export function searchPresentation(policy,{query='',focus='list'}={}) {
  return {searchable:policy.searchable,query:policy.searchable?query:'',focus:!policy.searchable&&focus==='search'?'list':focus};
}
const normalized=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
export function nextInitialMatch(options,current,key) {
  const initial=normalized(key);
  if(!initial)return current;
  for(let step=1;step<=options.length;step++){
    const index=(Math.max(-1,current)+step)%options.length,item=options[index];
    if(!item.disabled&&normalized(item.label).startsWith(initial))return index;
  }
  return current;
}
