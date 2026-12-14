/** Source SortNodeUp / SortNodeDown list geometry. The disabled Image on List
 * is not a surface. Its active BG child includes both its fill and soft shadow.
 * See precision-sort-evidence.json: revision10Attachment and original prefabs. */
import {placePopup} from './adapted-popup-boundary.js';

export const SORT_MENU_SOURCE = Object.freeze({
  controlHeight: 63,
  directionWidth: 156,
  captionLeft: 32.5,
  captionFontSize: 26,
  arrowRight: 22,
  listInset: 4,
  optionFontSize: 30,
  optionInset: 1,
  optionLabelLeft: 28,
  optionCheckRight: 20,
  optionCheckSize: 40,
  optionLabelCheckGap: 20,
  backgroundExtraWidth: 50,
  backgroundSlice: 45,
  above: Object.freeze({viewportTop: 15, allowance: 105, backgroundTop: -27.500000953674316, backgroundExtraHeight: 33.500003814697266}),
  below: Object.freeze({viewportTop: 91, allowance: 137, backgroundTop: -8.000108242034912, backgroundExtraHeight: 3.000094413757324}),
});

/** Intrinsic width for a generic selector using the SortNode option owner.
 * The collapsed caption and expanded rows have different fonts and reserves.
 * Measure the whole option set, not the selected/filtered subset. Search and
 * footer widths come from their existing ERP styles; no guessed popup minimum.
 * The layout can constrain this preference without moving its live capsule. */
export function nativeSelectorWidth({unit=1,captionWidth=0,captionInsets=0,optionWidth=0,railWidth=0,searchWidth=0,footerWidth=0}={}) {
  const scale=Math.max(0,Number(unit)||0);
  const rowReserve=(SORT_MENU_SOURCE.optionLabelLeft+SORT_MENU_SOURCE.optionCheckRight+SORT_MENU_SOURCE.optionCheckSize+SORT_MENU_SOURCE.optionLabelCheckGap+2*SORT_MENU_SOURCE.optionInset)*scale+Math.max(0,railWidth);
  const menuInset=2*SORT_MENU_SOURCE.listInset*scale;
  return Math.ceil(Math.max(captionWidth+captionInsets,Math.max(optionWidth+rowReserve,searchWidth,footerWidth)+menuInset));
}

export function sortMenuMetrics(optionHeight, direction = 'above') {
  const side = direction === 'below' ? 'below' : 'above';
  const source = SORT_MENU_SOURCE[side];
  const viewportHeight = Math.max(0, Number(optionHeight) || 0);
  const height = viewportHeight + source.allowance;
  return {...source, direction: side, viewportHeight, height, exposedHeight: height - SORT_MENU_SOURCE.controlHeight};
}

/** Position the connected menu plus its live capsule. The original capsule's
 * layout slot stays in place. Both owners retain their original overlap, rather
 * than shortening the popup or covering the trigger with a square surface.
 * A sheet is only the existing browser fallback when neither side fits a row. */
export function placeSortMenu(bounds, anchor, width, scale, optionHeight, requested = 'auto', minViewportHeight = 66) {
  const zoom = Math.max(Number.EPSILON, Number(scale) || 1);
  const mode = ['up', 'down'].includes(requested) ? requested : 'auto';
  const physicalWidth = width * zoom;
  const candidates = Object.fromEntries(['above', 'below'].map(side => {
    const metrics = sortMenuMetrics(optionHeight, side);
    const minimum = sortMenuMetrics(minViewportHeight, side).exposedHeight * zoom;
    const placed = placePopup(bounds, anchor, physicalWidth, metrics.exposedHeight * zoom, minimum, 0, side === 'below' ? 'down' : 'up');
    return [side, {metrics, placed}];
  }));
  const belowRoom = Math.max(0, bounds.bottom - anchor.bottom);
  const aboveRoom = Math.max(0, anchor.top - bounds.top);
  let side = mode === 'up' ? 'above' : mode === 'down' ? 'below'
    : candidates.below.metrics.exposedHeight * zoom <= belowRoom ? 'below'
    : candidates.above.metrics.exposedHeight * zoom <= aboveRoom ? 'above'
    : belowRoom >= aboveRoom ? 'below' : 'above';
  const {metrics, placed} = candidates[side];
  const sheet = placed.direction === 'sheet';
  const capsuleHeight = SORT_MENU_SOURCE.controlHeight * zoom;
  const height = sheet ? Math.min(bounds.height,metrics.height*zoom) : placed.height + capsuleHeight;
  const menuHeight = height / zoom;
  const controlTop = side === 'above' ? Math.max(0, menuHeight - SORT_MENU_SOURCE.controlHeight) : 0;
  return {
    ...placed, direction: side, sheet, requestedDirection: mode,
    top: sheet ? bounds.top : side === 'above' ? placed.top : anchor.top,
    height, scale: zoom, menuHeight, controlTop,
    viewportTop: metrics.viewportTop,
    viewportHeight: Math.max(0, menuHeight - metrics.allowance),
    backgroundTop: metrics.backgroundTop,
    backgroundExtraHeight: metrics.backgroundExtraHeight,
  };
}

/** ERP-only fitting: retain readable height and the source endcaps, direction
 * segment, arrow and fonts; shorten the sliceable center.44px is the existing
 * browser target minimum, not a native game dimension. Extremely narrow owners
 * may scale below that only when even the source fixed segments cannot fit. */
export function compactSortLayout(availableWidth, geometry, zoom = 1, targetHeight = 44) {
  const available = Math.max(0, Number(availableWidth) || 0);
  const sourceMinimum = SORT_MENU_SOURCE.directionWidth + SORT_MENU_SOURCE.captionLeft + SORT_MENU_SOURCE.arrowRight + geometry.arrow;
  const preferredScale = Math.max(targetHeight / SORT_MENU_SOURCE.controlHeight, Math.min(1, available / geometry.width)) * zoom;
  const scale = Math.min(preferredScale, available / sourceMinimum);
  const width = scale > 0 ? Math.min(geometry.width, available / scale) : geometry.width;
  const criterionWidth = Math.max(0, width - SORT_MENU_SOURCE.directionWidth);
  const captionWidth = Math.max(0, Math.min(geometry.caption, criterionWidth - SORT_MENU_SOURCE.captionLeft - SORT_MENU_SOURCE.arrowRight - geometry.arrow));
  return {width, scale, criterionWidth, captionWidth, physicalWidth:width*scale, physicalHeight:SORT_MENU_SOURCE.controlHeight*scale};
}
