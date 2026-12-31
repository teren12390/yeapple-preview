// Isolated, in-memory preview. No server, no credentials, no requests or persistent business data.
import {publicCatalog} from './demo-data.mjs';
import {categories,quoteCart,available,validVariant,stockLimit} from './catalog.mjs';
import {nextStages,orderStages,deliveryMethods,paymentMethods} from './order-flow.mjs';
import {repairGroups,repairDevices,serviceStatuses} from './repair-models.mjs';
const now=()=>new Date().toISOString();
const fail=(message,status=400,data={})=>{throw Object.assign(new Error(message),{status,data})};
const clone=structuredClone;
const sample=(id,name,category,photo,price,storage)=>({id,name,category,photo,price,storage:[storage],colors:[{name:'Silver',hex:'#bbc3cf'}],fixed:true,stock:3,condition:'Новий',battery:null,needsCheck:false,demo:true,previewSample:true,published:true,description:'Вигадана позиція виключно для перевірки кошика та замовлення. Ціна й залишок умовні.',subtitle:'Тестова позиція · '+storage,source:'',warranty:'',bundle:'',image:null,updatedAt:now()});
const testRepair=(id,category,model,service,group,price)=>({id,category,model,service:'Демо · '+service,group,price,priceMode:'fixed',duration:'Тестовий час',warranty:'',partType:'',details:'Умовна ціна для демонстрації. Не є прайсом магазину.',published:true,updatedAt:now()});
const customer={id:1,role:'customer',name:'Тестовий клієнт',email:'client@example.test',discount:5,created_at:now()};
const manager={id:2,role:'admin',name:'Демо-адміністратор',email:'admin@example.test',discount:0};
let role=null;
let inventory=[sample('preview-iphone','iPhone 15 Pro · Демо','iPhone',0,20000,'256 ГБ'),sample('preview-mac','MacBook Air · Демо','Mac',3,30000,'256 ГБ'),...clone(publicCatalog)];
let repairs=[
 testRepair('preview-repair1','iPhone','iPhone 15 Pro','Заміна акумулятора','Акумулятор',1500),
 testRepair('preview-repair2','iPhone','iPhone 15 Pro','Заміна дисплея','Дисплей та скло',5000),
 testRepair('preview-repair3','iPhone','iPhone 13 Pro Max','Діагностика','Діагностика',300),
 testRepair('preview-repair4','Mac','MacBook Air 13″','Діагностика','Діагностика',400)
];
const orders=[],services=[],requestIds=new Map();
let serial=0;
const id=prefix=>prefix+'-'+(++serial);
const current=()=>role==='admin'?manager:role==='customer'?customer:null;
const requireRole=r=>{if(role!==r)fail('Оберіть відповідний демонстраційний акаунт.',role?403:401)};
const fingerprint=q=>JSON.stringify([q.discount,q.lines.map(l=>[l.id,l.variant.storage,l.variant.color,l.variant.condition,l.qty,l.base,l.price])]);
const holding=o=>!['cancelled','completed'].includes(o.stage);
const reserved=id=>orders.filter(holding).reduce((s,o)=>s+o.lines.filter(l=>l.id===id).reduce((n,l)=>n+l.qty,0),0);
const publicRows=()=>inventory.filter(p=>p.published).map(p=>({...p,stock:Math.max(0,p.stock-reserved(p.id))}));
const adminRows=()=>inventory.map(p=>({...p,reservedStock:reserved(p.id),availableStock:Math.max(0,p.stock-reserved(p.id))}));
const getRow=(list,id)=>{const p=list.find(x=>x.id===id);if(!p)fail('Позицію не знайдено',404);return p};
function quote(items){
 if(!Array.isArray(items)||!items.length||items.length>50)fail('Кошик порожній або недійсний',409);
 const rows=publicRows();const quantities=new Map();
 for(const i of items){
  const p=rows.find(p=>p.id===i.id);const qty=(quantities.get(i.id)||0)+Number(i.qty);
  if(!p||!available(p)||!validVariant(p,i.variant)||!Number.isInteger(i.qty)||i.qty<1||qty>stockLimit(p))fail('Перевірте кількість та наявність',409);
  quantities.set(i.id,qty);
 }
 const q=quoteCart(items,role==='customer'?customer.discount:0,rows);return {...q,fingerprint:fingerprint(q)};
}
function orderDTO(o){return {...o,reserved:holding(o)?o.lines.reduce((a,l)=>a+l.qty,0):0}}
const safeText=(value,max=120)=>String(value??'').trim().slice(0,max);
function updateProduct(data,original){
 const category=safeText(data.category),name=safeText(data.name),color=safeText(data.color,60),condition=safeText(data.condition);
 if(!categories.includes(category)||name.length<2||!color||!['Новий','Вживаний','Не уточнено'].includes(condition))fail('Перевірте назву, категорію, колір та стан');
 const price=data.price===null?null:Number(data.price),stock=Number(data.stock),battery=data.battery===null?null:Number(data.battery);
 if(price!==null&&(!Number.isInteger(price)||price<1||price>1e7)||!Number.isInteger(stock)||stock<0||stock>999||battery!==null&&(!Number.isInteger(battery)||battery<0||battery>100))fail('Перевірте числові поля');
 if(stock>0&&(price===null||data.needsCheck||condition==='Не уточнено'))fail('Підтвердьте ціну, стан і наявність');
 if(original&&stock<reserved(original.id))fail('Залишок не може бути меншим за тестовий резерв',409);
 const storage=safeText(data.storage,40);
 let image=original?.image??null;
 if(data.image===null)image=null;
 else if(typeof data.image==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.image)&&data.image.length<2900000)image=data.image;
 const p={...original,id:original?.id||id('demo-item'),name,category,price,stock,battery,storage:storage?[storage]:[],colors:[{name:color,hex:'#bbc3cf'}],condition,needsCheck:data.needsCheck===true,published:data.published===true,demo:true,previewSample:true,fixed:true,description:safeText(data.description,4000),warranty:safeText(data.warranty),bundle:safeText(data.bundle,160),source:'',subtitle:[storage,color,condition,battery===null?'':'АКБ '+battery+'%'].filter(Boolean).join(' · '),image,updatedAt:now()};
 if(original&&reserved(original.id)&&JSON.stringify([p.name,p.category,p.storage,p.colors,p.battery,p.condition])!==JSON.stringify([original.name,original.category,original.storage,original.colors,original.battery,original.condition]))fail('Спочатку скасуйте або завершіть тестове замовлення',409);
 return p;
}
function updateRepair(data,original){
 const category=safeText(data.category),model=safeText(data.model,100),service=safeText(data.service,150),group=safeText(data.group);
 if(!repairDevices.some(d=>d.name===category)||model.length<2||service.length<2||!repairGroups.includes(group)||!['fixed','from','quote'].includes(data.priceMode))fail('Перевірте поля послуги');
 const price=data.priceMode==='quote'?null:Number(data.price);
 if(price!==null&&(!Number.isInteger(price)||price<0||price>1000000))fail('Перевірте ціну');
 return {id:original?.id||id('demo-repair'),category,model,service,group,price,priceMode:data.priceMode,details:safeText(data.details,1000),duration:safeText(data.duration,100),warranty:safeText(data.warranty,100),partType:safeText(data.partType,100),published:!!data.published,updatedAt:now()};
}
function handle(path,method='GET',b={}){
 if(path==='products'&&method==='GET')return {products:publicRows()};
 if(path==='me'&&method==='GET')return {user:current()};
 if(path==='repair-prices'&&method==='GET')return {prices:repairs.filter(p=>p.published)};
 if(path==='demo-role'&&method==='POST'){role=b.role==='admin'?'admin':'customer';return {user:current()}}
 if(path==='logout'&&method==='POST'){role=null;return {ok:true}}
 if(path==='account'&&method==='GET'){
  if(!role)fail('Оберіть демонстраційний акаунт',401);
  return {user:current(),orders:role==='customer'?orders.map(orderDTO):[],service:role==='customer'?services:[]};
 }
 if(path==='quote'&&method==='POST')return quote(b.items);
 if(path==='orders'&&method==='POST'){
  requireRole('customer');
  if(requestIds.has(b.requestId))return {order:orderDTO(requestIds.get(b.requestId))};
  const q=quote(b.items);
  if(b.expectedQuote!==q.fingerprint||b.expectedTotal!==q.total)fail('Ціна змінилася',409,{quote:q});
  const c=b.checkout||{};
  if(!c.demoConsent||!Object.hasOwn(deliveryMethods,c.delivery)||!Object.hasOwn(paymentMethods,c.payment))fail('Підтвердьте тестовий режим');
  const time=now(),o={...q,reference:id('DEMO-ORDER'),name:customer.name,email:customer.email,recipient:customer.name,phone:'+380000000000',contact_email:customer.email,subtotal:q.baseTotal,stage:'new',status:orderStages.new,created_at:time,updated_at:time,delivery_method:c.delivery,payment_method:c.payment,payment_state:'unpaid',city:'Тестове місто',branch:c.delivery==='branch'?'Демо-відділення 1':'',note:'',events:[{stage:'new',actor:'Тестовий клієнт',created_at:time}]};
  orders.unshift(o);requestIds.set(b.requestId,o);return {order:orderDTO(o)};
 }
 if(path==='service'&&method==='POST'){
  requireRole('customer');
  let p=b.repairId?repairs.find(x=>x.id===b.repairId&&x.published):null;
  if(b.repairId&&(!p||b.expectedPrice!==p.price||b.expectedMode!==p.priceMode||b.expectedUpdatedAt!==p.updatedAt))fail('Оновіть тестовий прайс',409);
  const s={reference:id('DEMO-SERVICE'),model:p?.model||safeText(b.model,100)||'Інша модель',service_name:p?.service||safeText(b.service,150)||'Діагностика',quoted_price:p?.price??null,price_mode:p?.priceMode||'quote',status:'Нове',issue:'Тестовий опис несправності (без особистих даних)',created_at:now(),name:customer.name,email:customer.email};
  services.unshift(s);return {reference:s.reference};
 }
 if(path.startsWith('admin/')){
  requireRole('admin');
  if(path==='admin/customers')return {customers:[customer]};
  if(path==='admin/orders'&&method==='GET')return {orders:orders.map(orderDTO),service:services};
  if(path==='admin/discount'&&method==='PUT'){
   if(b.userId!==1||!Number.isInteger(b.percent)||b.percent<0||b.percent>100)fail('Невірна знижка');
   customer.discount=b.percent;return {discount:b.percent};
  }
  if(path==='admin/notifications'||path==='admin/notifications/retry')return {ready:false,enabled:false,pending:0,sent:0,failed:0};
  if(path==='admin/products'&&method==='GET')return {products:adminRows()};
  if(path==='admin/products'&&method==='POST'){const p=updateProduct(b);inventory.unshift(p);return {product:p}}
  if(path==='admin/products/hide-demo'&&method==='POST'){for(const p of inventory)if(p.demo)p.published=false;return {ok:true}}
  let match=path.match(/^admin\/products\/([\w-]+)(\/publish)?$/);
  if(match&&method==='PUT'){
   const p=getRow(inventory,match[1]);if(match[2])p.published=!!b.published;else Object.assign(p,updateProduct(b,p));return {product:p};
  }
  if(path==='admin/repair-prices'&&method==='GET')return {prices:repairs};
  if(path==='admin/repair-prices'&&method==='POST'){const p=updateRepair(b);repairs.unshift(p);return {price:p}}
  match=path.match(/^admin\/repair-prices\/([\w-]+)(\/publish)?$/);
  if(match&&method==='PUT'){const p=getRow(repairs,match[1]);if(match[2]){p.published=!!b.published;p.updatedAt=now()}else Object.assign(p,updateRepair(b,p));return {price:p}}
  match=path.match(/^admin\/orders\/([\w-]+)$/);
  if(match&&method==='PUT'){
   const o=orders.find(x=>x.reference===match[1]);if(!o)fail('Замовлення не знайдено',404);
   if(!nextStages(o).includes(b.stage))fail('Недоступний статус',409);
   if(b.stage==='completed')for(const l of o.lines)getRow(inventory,l.id).stock-=l.qty;
   o.stage=b.stage;o.status=orderStages[b.stage];o.updated_at=now();
   if(['paid','completed'].includes(b.stage))o.payment_state='simulated_paid';
   if(b.stage==='cancelled'&&o.payment_state==='simulated_paid')o.payment_state='simulated_refunded';
   o.events.push({stage:o.stage,actor:'Демо-адміністратор',created_at:o.updated_at});return {order:orderDTO(o)};
  }
  match=path.match(/^admin\/service\/([\w-]+)$/);
  if(match&&method==='PUT'){
   const s=services.find(x=>x.reference===match[1]);if(!s||!serviceStatuses.includes(b.status))fail('Перевірте статус',400);
   s.status=b.status;return {status:s.status};
  }
 }
 fail('Функція недоступна в статичній демоверсії',404);
}
export async function demoApi(path,method='GET',body={}){return clone(handle(path,method,body))}
