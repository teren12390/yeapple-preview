export const categories=['iPhone','Mac','iPad','Apple Watch','AirPods','Аксесуари'];
const c=(name,hex)=>({name,hex});
export const products=[
 {id:'iphone16pro',name:'iPhone 16 Pro',category:'iPhone',subtitle:'Титан. Точність у деталях.',price:48999,photo:0,storage:['128 ГБ','256 ГБ','512 ГБ'],colors:[c('Desert Titanium','#b7a48e'),c('Natural Titanium','#a7aaa9'),c('White Titanium','#ececeb'),c('Black Titanium','#35363b')],used:true,description:'Смартфон у титановому корпусі. Виразний дизайн, зручна робота з фото та відео.'},
 {id:'iphone15',name:'iPhone 15',category:'iPhone',subtitle:'Легкість на кожен день.',price:26999,photo:1,storage:['128 ГБ','256 ГБ','512 ГБ'],colors:[c('Pink','#eeb4c8'),c('Black','#32343a'),c('Blue','#a6bfd3')],used:true,description:'Зручний смартфон для щоденних справ, спілкування та творчості.'},
 {id:'iphone16',name:'iPhone 16',category:'iPhone',subtitle:'Яскравий погляд на звичне.',price:34999,photo:2,storage:['128 ГБ','256 ГБ','512 ГБ'],colors:[c('Ultramarine','#5269df'),c('White','#ececec'),c('Black','#32343a')],used:true,description:'Виразний дизайн та можливості для роботи, відпочинку й творчості.'},
 {id:'macair',name:'MacBook Air',category:'Mac',subtitle:'Працюй у своєму ритмі.',price:42999,photo:3,storage:['256 ГБ','512 ГБ'],colors:[c('Midnight','#333d57'),c('Silver','#b5b7bd')],used:true,description:'Компактний ноутбук для навчання, роботи та повсякденних завдань.'},
 {id:'ipadair',name:'iPad Air',category:'iPad',subtitle:'Простір для твоїх ідей.',price:28999,photo:4,storage:['128 ГБ','256 ГБ'],colors:[c('Blue','#9cbedb'),c('Space Gray','#686b71')],used:true,description:'Планшет для творчості, роботи, навчання та перегляду контенту.'},
 {id:'watch',name:'Apple Watch',category:'Apple Watch',subtitle:'Твій день — під рукою.',price:16999,photo:5,storage:[],colors:[c('Midnight','#323741')],used:true,description:'Розумний годинник для сповіщень, активності та повсякденних справ. Модель уточнюється.'},
 {id:'airpods',name:'AirPods Pro',category:'AirPods',subtitle:'Занурся у звучання.',price:10999,photo:6,storage:[],colors:[c('White','#eee')],used:false,description:'Бездротові навушники з зарядним футляром. Версію та комплектацію уточнює магазин.'},
 {id:'charger',name:'Зарядний аксесуар',category:'Аксесуари',subtitle:'Енергія завжди поруч.',price:1899,photo:7,storage:[],colors:[c('Black','#32343a')],used:false,description:'Магнітний зарядний аксесуар. Сумісність і характеристики уточнюються.'},
 {id:'macpro',name:'MacBook Pro',category:'Mac',subtitle:'Для великих задумів.',price:72999,photo:8,storage:['512 ГБ','1 ТБ'],colors:[c('Silver','#b5b7bd'),c('Space Black','#3b3d42')],used:true,description:'Ноутбук для вимогливих завдань та творчих проєктів. Конфігурацію уточнює магазин.'}
];
export const byId=(id,catalog=products)=>catalog.find(p=>p.id===id);
export function replaceCatalog(rows){products.splice(0,products.length,...rows);}
export const conditions=p=>p.fixed?[p.condition]:['Новий',...(p.used?['Вживаний']:[])];
export const available=p=>!!p&&(!p.fixed||p.stock>0&&!p.needsCheck&&Number.isInteger(p.price)&&p.price>0&&p.condition!=='Не уточнено');
export const availabilityLabel=p=>p?.needsCheck?'Наявність уточнюється':available(p)?'В наявності':'Немає в наявності';
export const stockLimit=p=>p?.fixed?Math.min(10,p.stock):10;
export function options(p){return {storage:p.storage[0]||'',color:p.colors[0].name,condition:conditions(p)[0]}}
export function validVariant(p,v){return !!p&&!!v&&(p.storage.length?p.storage.includes(v.storage):v.storage==='')&&p.colors.some(c=>c.name===v.color)&&conditions(p).includes(v.condition);}
export function unitPrice(p,v){if(!validVariant(p,v))throw Error('Невідомий варіант');if(p.fixed)return p.price;const index=p.storage.indexOf(v.storage); return Math.round((p.price+Math.max(0,index)*4000)*(v.condition==='Вживаний'?0.82:1));}
export const money=n=>n===null||n===undefined?'Ціна уточнюється':new Intl.NumberFormat('uk-UA',{maximumFractionDigits:0}).format(n)+' ₴';
export function cartKey(id,v){return JSON.stringify([id,v.storage,v.color,v.condition]);}
export function filterProducts({category='',query='',condition='',sort='popular',favoritesOnly=false,favorites=[]}={}){
 const q=query.toLocaleLowerCase('uk-UA').trim();
 const result=products.filter(p=>(!category||p.category===category)&&(!q||[p.name,p.category,p.subtitle,...p.storage,...p.colors.map(c=>c.name)].join(' ').toLocaleLowerCase('uk-UA').includes(q))&&(!condition||conditions(p).includes(condition))&&(!favoritesOnly||favorites.includes(p.id)));
 if(sort==='asc'||sort==='desc')result.sort((a,b)=>a.price===null?(b.price===null?0:1):b.price===null?-1:(a.price-b.price)*(sort==='asc'?1:-1));if(sort==='name')result.sort((a,b)=>a.name.localeCompare(b.name,'uk'));return result;
}
export function sanitizeCart(value,catalog=products){
 if(!Array.isArray(value))return [];
 const result=[];
 for(const item of value.slice(0,100)){if(!item||typeof item!=='object')continue;const p=byId(item.id,catalog);if(!available(p)||!validVariant(p,item.variant))continue;const max=stockLimit(p);const qty=Math.min(max,Math.max(1,Math.floor(Number(item.qty)||1)));const key=cartKey(p.id,item.variant);const prev=result.find(x=>x.key===key);if(prev){prev.qty=Math.min(max,prev.qty+qty);continue}result.push({id:p.id,key,variant:{storage:item.variant.storage,color:item.variant.color,condition:item.variant.condition},qty})}return result;
}
export const subtotal=items=>sanitizeCart(items).reduce((s,i)=>s+unitPrice(byId(i.id),i.variant)*i.qty,0);
export function discountPrice(base,percent=0){if(!Number.isInteger(base)||base<0||!Number.isInteger(percent)||percent<0||percent>100)throw Error('Некоректна знижка');return Math.round(base*(100-percent)/100);}
export function quoteCart(items,percent=0,catalog=products){
 const cart=sanitizeCart(items,catalog);
 const lines=cart.map(item=>{const p=byId(item.id,catalog),base=unitPrice(p,item.variant),price=discountPrice(base,percent);return {...item,name:p.name,base,price,lineTotal:price*item.qty};});
 const baseTotal=lines.reduce((n,l)=>n+l.base*l.qty,0),total=lines.reduce((n,l)=>n+l.lineTotal,0);
 return {lines,discount:percent,baseTotal,savings:baseTotal-total,total};
}
