# Revision 5 integration contract

The existing terminal remains buildless. Root owns index HTML integration, navigation.js, shared suite-store.js, suite-ui.js, suite-shell.css, sales.js, and app.js adapters. Agents own only their named files. Do not change existing modules or publish.

## Load order
navigation + experience-motion + app + skins + workflow + suite-store + suite-ui + agent modules. All markup fragments are inserted into main before existing views. New routes are declared by root before TerminalRouter.start(). Listen to `terminal:route` and render only your own active view. Also subscribe to store. Call initial render once in case your route starts active.

## Shared state
`window.SuiteStore.state` (read-only getter), `.subscribe(fn)` returns unsubscribe, `.commit(title, detail, mutate, {record, path}={})` clones state, calls mutate(next), persists, appends event, publishes and returns boolean. On failure it reports an error and returns false. `.record(title,detail,{record,path})` appends only event. Do not mutate .state directly.

`SuiteStore.today` = '2026-11-16'. Fictional sample data only.

- products: [{id,name,sku,unit,price,cost,category}] IDs original,rendang,smoky,cheese,lime,balado,hygienic,katsu
- orders: [{id,customerId,customer,date,deliveryDate,status,channel,lines:[{productId,name,qty,price}],total,quantity,reference,owner}] status draft/confirmed/packing/completed/cancelled; channel Wholesale/Online/Retail
- contacts: [{id,name,type,company,email,phone,city,address,terms,contact,status}] type customer/supplier; status active/inactive
- purchases: [{id,supplierId,supplier,date,expected,status,lines:[{materialId,name,qty,price,unit}],total,reference}] status draft/ordered/received
- invoices: [{id,orderId,customer,date,due,amount,paid,status,payments:[{date,amount,method,reference}]}] status open/partial/paid
- movements: [{id,date,materialId,material,qty,unit,type,reference,location}] qty signed; type receipt/issue/adjustment
- batches: [{id,productId,product,date,due,quantity,stage,orderId,assignee,note}] stage planned/fermenting/packing/complete
- recipes: [{id,name,productId,yield,unit,version,lines:[{materialId,name,qty,unit}],stages:[{name,hours}],notes}]
- team: [{id,name,initials,role,department,status,shift}] status available/off
- requests: [{id,memberId,member,type,from,to,reason,status}] type leave/shift; status pending/approved/declined
- events: [{id,at,title,detail,record,path}]

`SuiteStore.orderRecords()` returns the orders combined with the original live form's SO-261116-042; use it for analytics. Original live record status draft/confirmed from revision4 storage. Amounts and quantities reflect the live form. Do not also seed that ID.
`SuiteStore.materials()` returns ERP.snapshot().batch.stock: [{id,name,code,qty,unit,required,location}]. IDs tempeh,seasoning,pouch,label,carton,oil (root will verify IDs).
`SuiteStore.receivePurchase(id)` atomically records receipt and updates existing material balances; returns boolean. Called only for an ordered PO; no-op if already received. Root implements.
`SuiteStore.invoiceOrder(id)` creates an invoice once from a confirmed/packing/completed order; returns invoice id or null. Root implements.

## Shared UI
`window.SuiteUI` exposes:
- esc(text), money(number), number(number), date('YYYY-MM-DD'), icon('icon-name'), status(value), empty(title,description)
- open({title,eyebrow,html,wide=false,drawer=false,actions:[{label,primary=false,run(dialog)}],onOpen(dialog)}) -> native dialog. Include a form inside html if needed. Buttons are type button; a form's submit invokes primary action. Use form.reportValidity() and new FormData(form). Escape/close restores focus. Click actions call your callback; close on success yourself with .close().
- close(), saved(title,detail,record), complete(options) -> delegates existing TerminalMotion completion after closing inspector.
- refresh(element, mutate, {kind='filter'}={}) -> synchronously mutates rendered content; bounded keyed row FLIP/opacity animation; reduced-motion fade. Put data-key on reorderable direct children. Does not touch controls outside element.
- downloadCSV(filename,headers,rows) -> proper CSV escaping and formula-neutralized text values.
- mountChecks(element) -> upgrades .check-host using the existing Center Bloom markup.

Use standard native controls. For component classes, root supplies `.suite-card`, `.suite-toolbar`, `.suite-field`, `.suite-button`, `.suite-button.is-primary`, `.suite-subnav`, `.suite-tabs`, `.suite-pill`, `.suite-kpis`, `.suite-kpi`, `.suite-table`, `.suite-scroll`, `.suite-empty`, `.suite-form-grid`, `.suite-modal`, `.suite-detail-list`. Agents can add uniquely prefixed CSS. All CSS uses --ink,--muted,--line,--surface,--surface-alt,--page,--body,--display,--peach. Preserve light/dark. No rainbow chart palette: peach + grayscale/dashes. No external dependencies or image generation. All real action results must persist before success animations. No fake progress delay. Keep readable states when motion is reduced. All new innerHTML from user data must be escaped.

Charts drill down using `window.dispatchEvent(new CustomEvent('suite:sales-filter',{detail:{from,to,channel,productId,customer}})); TerminalRouter.go('/sales');` Root implements filtering handler. User-facing sales data includes only noncancelled orders for revenue; be explicit if drafts excluded. Agent may use completed/confirmed/packing subset with consistent labels.

## Existing motion
TerminalMotion.saved({title,detail,record,metrics,target}); complete({eyebrow,title,record,description,metrics,primary:{label,run},secondary:{label,run}}). Reduced motion preference = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion==='reduced'. All animation handles must cancel/restart cleanly on rapid filtering/navigation.
