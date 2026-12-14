/** The chosen ERP rule is contextual, not a global capsule skin.
 * Callers can state the local control group explicitly; the fallback inspects
 * editable neighbours, never the current selected value or transient popup.
 */
export function resolveDropdownStyle({preference='context',context='standalone'}={}) {
  if (preference==='native'||preference==='approved') return preference;
  return context==='form'?'approved':'native';
}

export function dropdownContextFor(select) {
  const explicit=select.closest('[data-dropdown-context]')?.dataset.dropdownContext;
  if (['form','standalone','capsule'].includes(explicit)) return explicit;
 // Enhancement wraps the native select, then may portal its visible button.
 // Resolve from the original control's stable row, never the inserted wrapper.
 const controlParent=select.closest('.ef-select')?.parentElement||select.parentElement;
 const group=select.closest('.a-card,.a-dialog-body,.a-source-confirmation,.ps-content,.ps-quick,.ef-icons-tools,.ef-icon-detail-tools,.ls-filter-row,fieldset,form')||(controlParent?.matches('label')?controlParent.parentElement:controlParent);
  const fields=group?.querySelectorAll('textarea,input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"])')||[];
  const besideField=[...fields].some(field=>!field.closest('.a-source-control-scene,[data-source-toggle],[hidden]'));
  return besideField?'form':'standalone';
}

export function dropdownStyleFor(select,preference='context') {
  return resolveDropdownStyle({preference,context:dropdownContextFor(select)});
}
