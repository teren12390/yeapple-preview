import {demoApi} from './demo-api.mjs';
import './theme.mjs';
import {checkoutPage,checkoutSummary,checkoutSuccess,customerOrderRows,adminOrderPanel} from './order-ui.mjs';
import {modelPicker,servicePrices,selectionSummary} from './service-ui.mjs';
import {freshRepairDraft,pickRepairDevice,pickRepairModel,backRepairStep,getRepairChoice,repairDialogProgress,repairDialogTitle,repairDialogBody} from './repair-dialog.mjs';
import {serviceStatuses} from './repair-models.mjs';
import {repairPriceText,repairEditor,adminRepairHTML,repairPayload} from './repair-ui.mjs';
import {inventoryHTML,inventoryEditor,inventoryPayload} from './inventory-ui.mjs';
import {categories,products,byId,options,validVariant,unitPrice,money,cartKey,filterProducts,sanitizeCart,subtotal,discountPrice,quoteCart,replaceCatalog,conditions,available,availabilityLabel,stockLimit} from './catalog.mjs';
const $=s=>document.querySelector(s);
const main=$('#main'), dialog=$('#cart-dialog'), cartContent=$('#cart-content');
const KEY='yeapple-github-preview-cart-v1';
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}}
const saved=read()||{};
let cart=Array.isArray(saved.cart)?saved.cart:[], favorites=Array.isArray(saved.favorites)?[...new Set(saved.favorites.filter(id=>typeof id==='string'))]:[];
let adminProducts=[],adminTab='products',adminRepairPrices=[],publicRepairs=[];
let repairDraft=freshRepairDraft(),repairChoice=null,repairPriceStatus='loading',returnService=false;
let current=null, variant=null, filters={}, drawerMode='cart', toastTimer, searchPending=false;
let user=null, viewVersion=0, requestId=null, orderBusy=false, checkoutQuote=null, returnCart=false, returnCheckout=false;
const discount=()=>user?.role==='customer'?user.discount:0;
async function api(path,method='GET',body){return demoApi(path,method,body);}
function updateUser(u){user=u;const b=$('#account-button');b.setAttribute('aria-label',u?'Особистий кабінет: '+u.name:'Особистий кабінет');
 const d=$('#account-discount');d.hidden=!discount();d.textContent=discount()+'%';
}
async function refreshCatalog(){const data=await api('products');replaceCatalog(data.products);cart=sanitizeCart(cart);save();updateCount();}
async function refreshUser(){const data=await api('me');updateUser(data.user);}
function displayPrice(base,pending=false){if(base===null||base===undefined)return '<span class="price pending-price">Ціна уточнюється</span>';const percent=pending?0:discount();return percent>0?'<span class="price-old">'+money(base)+'</span><span class="price">'+money(discountPrice(base,percent))+'</span>':'<span class="price">'+money(base)+'</span>';}

function save(){try{localStorage.setItem(KEY,JSON.stringify({cart,favorites}))}catch{}}
function flash(text){const toast=$('#toast');toast.textContent=text;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2600);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const catalogHref=category=>'#catalog'+(category?'?category='+encodeURIComponent(category):'');
const productHref=p=>'#product/'+p.id;
const photoStyle=p=>`--photo-x:${p.photo%3*50}%;--photo-y:${Math.floor(p.photo/3)*50}%`;
const photo=(p,cls='')=>p?.image?`<div class="photo actual-photo ${cls}"><img loading="lazy" src="${esc(p.image)}" alt="${esc(p.name)}"></div>`:p?.photo!==undefined?`<div role="img" aria-label="${esc(p.name)} — демонстраційне зображення" class="photo ${cls}" style="${photoStyle(p)}"></div>`:`<div class="photo no-photo ${cls}"><span>Фото незабаром</span></div>`;
function productCard(p){
 const on=favorites.includes(p.id);
 const v=options(p);if(conditions(p).includes(filters.condition))v.condition=filters.condition;
 return `<article class="product"><button class="heart" data-fav="${p.id}" aria-label="${on?'Видалити з обраного':'Додати в обране'}: ${esc(p.name)}" aria-pressed="${on}">${on?'♥':'♡'}</button><a class="product-link" href="${productHref(p)}">${photo(p)}<div class="product-copy"><h3>${esc(p.name)}</h3><p>${esc(p.subtitle)}</p>${p.previewSample?'<span class="stock-label">Тестова позиція</span>':p.fixed?`<span class="stock-label ${p.needsCheck?'pending-stock':available(p)?'':'unavailable'}">${availabilityLabel(p)}</span>`:'<span class="stock-label">Демо</span>'}<div class="product-bottom"><div>${discount()&&!p.needsCheck&&p.price!==null?`<span class="discount-label">−${discount()}%</span>`:''}${displayPrice(unitPrice(p,v),p.needsCheck)}${p.needsCheck&&p.price!==null?'<small class="source-price-note">Ціна з допису</small>':''}</div><span class="text-link">Деталі ↗</span></div></div></a></article>`;
}
function tile(category,id,extra=''){const samplePhoto={Mac:3,'Apple Watch':5,AirPods:6,iPad:4,iPhone:0,'Аксесуари':7};const p=byId(id)||products.find(p=>p.category===category&&p.image)||{photo:samplePhoto[category],name:category};return `<a class="category-card ${extra}" href="${catalogHref(category)}">${photo(p,'tile-photo')}<div class="tile-copy"><h3>${esc(category)}</h3><span class="tile-arrow" aria-hidden="true">↗</span></div></a>`}
const crumb=(label)=>`<div class="breadcrumb"><a href="#home">Головна</a><span>/</span><span>${esc(label)}</span></div>`;
function home(){
 filters={};return `<div class="page storefront"><section class="hero" aria-label="Вітрина YeApple"><div class="hero-content"><h1>Технології,<span>які надихають.</span></h1><p>Нова та вживана техніка Apple.<br>Знайди пристрій для свого ритму.</p><div class="hero-actions"><a class="btn" href="#catalog">Дослідити каталог <span aria-hidden="true">↗</span></a><a class="btn secondary" href="#service">Сервіс та ремонт</a></div></div></section>
 <section class="section"><div class="section-head"><h2>Знайди свій Apple</h2><a href="#catalog" class="text-link">Усі категорії ↗</a></div><div class="bento">${tile('Mac','macair','wide')}${tile('Apple Watch','watch')}${tile('AirPods','airpods')}${tile('iPad','ipadair')}<a href="#tradein" class="category-card trade"><div class="tile-copy"><h3>Trade-in</h3><p>Обмін та оцінка пристроїв.</p><span class="tile-arrow" aria-hidden="true">↗</span></div></a></div><div class="category-strip">${categories.map(c=>`<a href="${catalogHref(c)}">${esc(c)} ↗</a>`).join('')}</div></section>
 <section class="section"><div class="section-head"><div><h2>Добірка техніки</h2><p>Наявність і ціни уточнюйте у магазині.</p></div><a class="text-link" href="#catalog">Весь каталог ↗</a></div><div class="products">${[...products].sort((a,b)=>Number(Boolean(b.image))-Number(Boolean(a.image))||Number(b.price!==null)-Number(a.price!==null)).slice(0,4).map(productCard).join('')||'<p>Каталог скоро поповниться.</p>'}</div></section>
 <section class="section"><div class="section-head"><h2>Сервіс YeApple</h2><a href="#service" class="text-link">Послуги та ціни ↗</a></div><div class="service-strip"><a href="#service"><div><strong>Діагностика</strong><p>Розберемося з проблемою</p></div><span aria-hidden="true">↗</span></a><a href="#service"><div><strong>Ремонт техніки</strong><p>Оберіть модель та послугу</p></div><span aria-hidden="true">↗</span></a><a href="#service"><div><strong>Обслуговування</strong><p>Допомога після покупки</p></div><span aria-hidden="true">↗</span></a></div></section>
 <section class="section loyalty-banner"><div><h2>YeApple для постійних клієнтів.</h2><p>Персональна знижка, історія замовлень та звернення до сервісу — в одному особистому кабінеті.</p></div><div class="loyalty-detail"><span class="large-value">${user?.role==='customer'?discount()+'%':'Твоя знижка'}</span><p>${user?.role==='customer'?'Встановлюється магазином.':'Доступна лише для авторизованих клієнтів, яким її встановив магазин.'}</p><a class="btn" href="${user?'#account':'#register'}">${user?'Особистий кабінет':'Демо-вхід'} ↗</a></div></section></div>`;
}
function catalog(params){
 filters={category:categories.includes(params.get('category'))?params.get('category'):'',query:'',condition:'',sort:'popular',favoritesOnly:params.get('favorites')==='1'};
 return `<div class="page">${crumb('Каталог')}<div class="catalog-intro"><div><h1 class="page-title">${filters.favoritesOnly?'Обране':'Каталог'}</h1><p>Обирай свій пристрій. Позиції з Telegram потребують підтвердження наявності. Для перевірки покупки оберіть товар з позначкою «Демо».</p>${discount()?`<span class="loyalty-pill" style="margin-top:12px">Персональна знижка −${discount()}%</span>`:""}</div><button data-toggle-favorites class="btn secondary small">${filters.favoritesOnly?'Усі товари':'♡ Обране'}</button></div>
 <div class="filter-row" id="category-filters">${['',...categories].map(c=>`<button class="chip ${c===filters.category?'active':''}" data-category="${esc(c)}" aria-pressed="${c===filters.category}">${esc(c||'Усі')}</button>`).join('')}</div>
 <div class="toolbar"><input id="catalog-search" class="field search-field" type="search" placeholder="Пошук за назвою…" aria-label="Пошук товарів" autocomplete="off"><select id="condition" aria-label="Стан пристрою" class="field"><option value="">Будь-який стан</option><option>Новий</option><option>Вживаний</option><option>Не уточнено</option></select><select id="sort" aria-label="Сортування" class="field"><option value="popular">Популярні</option><option value="asc">Від дешевих</option><option value="desc">Від дорогих</option><option value="name">За назвою</option></select><span id="result-count" class="result-count" aria-live="polite"></span></div><div id="product-results"></div></div>`;
}
function results(){
 const section=$('#product-results');if(!section)return;
 const items=filterProducts({...filters,favorites});$('#result-count').textContent='Знайдено: '+items.length;
 section.innerHTML=items.length?`<div class="products">${items.map(productCard).join('')}</div>`:`<div class="empty-state"><h3>Нічого не знайдено</h3><p>${filters.favoritesOnly?'Додай улюблені товари до обраного.':'Спробуй змінити пошук або фільтри.'}</p><button class="btn secondary" data-reset-filters>Показати всі товари</button></div>`;
}
function choices(p,type,values){
 return values.map((row,i)=>{const val=typeof row==='string'?row:row.name;return `<button type="button" class="choice ${type==='color'?'color-choice':''}" data-choice="${type}" data-index="${i}" aria-pressed="${variant[type]===val}">${type==='color'?`<span class="swatch" style="background:${row.hex}" aria-hidden="true"></span>`:''}${esc(val)}</button>`}).join('');
}
function detail(p){
 current=p;variant=options(p);
 let conditionOptions=conditions(p);
 return `<div class="page"><div class="breadcrumb"><a href="#home">Головна</a><span>/</span><a href="${catalogHref(p.category)}">${esc(p.category)}</a><span>/</span><span>${esc(p.name)}</span></div>
 <div class="detail-grid"><div class="detail-visual">${photo(p)}<p class="visual-note">${p.image?'Фото товару':p.demo?'Ілюстративне зображення. Колір і комплектація можуть відрізнятися.':'Фото ще не додано.'}</p></div>
 <section class="detail-copy"><h1>${esc(p.name)}</h1><p class="detail-subtitle" id="variant-subtitle"></p>
 <div class="option-group"><h3>Колір</h3><div class="choices">${choices(p,'color',p.colors)}</div></div>
 ${p.storage.length?`<div class="option-group"><h3>Пам’ять</h3><div class="choices">${choices(p,'storage',p.storage)}</div></div>`:''}
 <div class="option-group"><h3>Стан</h3><div class="choices">${choices(p,'condition',conditionOptions)}</div></div>
 <div class="detail-pricing"><div class="price" id="detail-price"></div><p class="caption">${p.previewSample?'Умовна ціна та залишок для тестування.':p.fixed?(p.needsCheck?'Наявність уточнюється. '+(p.price!==null?'Ціна з допису, перевірте актуальність.':'Ціна за запитом.'):available(p)?'У наявності: '+p.stock+' шт.':'Немає в наявності'):'Демонстраційна ціна. Наявність не підтверджена.'}</p><div class="detail-actions"><button class="btn" data-add-cart ${available(p)?'':'disabled'}>${available(p)?'До кошика':p.needsCheck?'Наявність уточнюється':'Немає в наявності'}</button><a class="btn secondary" href="https://www.instagram.com/yeapple.krop/" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div></div>
 <div class="detail-info"><h3>Про товар</h3><p>${esc(p.description)}</p>${p.needsCheck&&p.sourceDate?`<p class="source-price-note">Дані з Telegram від ${esc(p.sourceDate)}. Не є підтвердженням поточної наявності.</p>`:''}<ul>${p.fixed?`<li>Стан: ${esc(p.condition)}</li>${p.battery!==null?`<li>Стан АКБ: ${p.battery}%</li>`:''}${p.bundle?`<li>Комплектація: ${esc(p.bundle)}</li>`:''}${p.warranty?`<li>Гарантія: ${esc(p.warranty)}</li>`:''}`:'<li>Стан та комплектація уточнюються.</li><li>Умови гарантії погоджуються з магазином.</li>'}</ul></div>
 </section></div><section class="section"><div class="section-head"><h2>Також зверни увагу</h2><a href="#catalog" class="text-link">Весь каталог ↗</a></div><div class="products">${products.filter(x=>x.id!==p.id).slice(0,4).map(productCard).join('')}</div></section></div>`;
}
function updateDetail(){
 if(!current||!variant)return;
 const base=unitPrice(current,variant);$('#detail-price').innerHTML=displayPrice(base,current.needsCheck)+(discount()&&!current.needsCheck&&base!==null?` <span class="discount-label">−${discount()}%</span>`:'');
 $('#variant-subtitle').textContent=[variant.storage,variant.color,variant.condition].filter(Boolean).join(' · ');
 main.querySelectorAll('[data-choice]').forEach(btn=>{const type=btn.dataset.choice;const vals=type==='color'?current.colors.map(c=>c.name):type==='storage'?current.storage:conditions(current);btn.setAttribute('aria-pressed',String(vals[Number(btn.dataset.index)]===variant[type]))});
}
function info(page){
 const titles={tradein:'Trade-in',service:'Сервіс',contacts:'Контакти'};
 const content={
 tradein:`<div class="info-panel"><h2>Обмін пристроїв</h2><p>YEAPPLE працює з новою та вживаною технікою. Дізнайся про умови оцінки та обміну пристрою безпосередньо в магазині.</p><a class="btn secondary" href="https://www.instagram.com/yeapple.krop/" target="_blank" rel="noopener noreferrer">Зв’язатися з магазином ↗</a></div><div class="info-panel"><h3>Що може знадобитися для консультації</h3><ul><li>Модель пристрою</li><li>Обсяг пам’яті</li><li>Стан і комплектація</li></ul><p>Остаточна оцінка залежить від перевірки пристрою.</p></div>`,
 service:`<div class="info-panel"><h2>Сервіс техніки</h2><p>Для консультації щодо обслуговування, ремонту або гарантії звернися до магазину. Конкретний перелік послуг і строки будуть додані після погодження.</p><a class="btn secondary" href="https://www.instagram.com/yeapple.krop/" target="_blank" rel="noopener noreferrer">Написати в Instagram ↗</a></div><div class="info-panel"><h3>Питання щодо пристрою?</h3><p>Підготуй назву моделі та короткий опис питання для консультації.</p><a class="text-link" href="#catalog">Перейти до каталогу ↗</a></div>`,
 contacts:`<div class="info-panel"><h2>Кропивницький</h2><p>Офіційний профіль магазину в Instagram:</p><a class="btn" href="https://www.instagram.com/yeapple.krop/" target="_blank" rel="noopener noreferrer">@yeapple.krop ↗</a></div><div class="info-panel"><h3>Адреса і графік</h3><p>Контактні дані та графік роботи будуть уточнені перед офіційним запуском сайту.</p><a href="#catalog" class="text-link">Дослідити каталог ↗</a></div>`};
 return `<div class="page">${crumb(titles[page])}<div class="catalog-intro"><div><h1 class="page-title">${titles[page]}</h1><p>YeApple · Кропивницький</p></div></div><div class="info-page">${content[page]}</div></div>`;
}
function render(){
 const old=location.hash.slice(1)||(location.pathname==='/admin'?'admin':'home');const [route,query='']=old.split('?');const params=new URLSearchParams(query);
 current=null;variant=null;filters={};
 const version=++viewVersion;
 const [name,id]=route.split('/');document.documentElement.dataset.page=name;
 if(name==='catalog')main.innerHTML=catalog(params);
 else if(name==='product'&&byId(id))main.innerHTML=detail(byId(id));
 else if(name==='checkout')loadCheckout(version);
 else if(name==='service'){repairPriceStatus='loading';publicRepairs=[];main.innerHTML=servicePage();loadRepairPrices(version);}
 else if(['tradein','contacts'].includes(name))main.innerHTML=info(name);
 else if(['login','register','setup'].includes(name))main.innerHTML=authPage(name);
 else if(name==='account')loadAccount(version);
 else if(name==='admin')loadAdmin(version);
 else main.innerHTML=home();
 if(name==='catalog'){results();if(searchPending){$('#catalog-search').focus();searchPending=false;}}
 if(current)updateDetail();
 const active=name==='product'?'catalog':name;
 document.querySelectorAll('.nav a').forEach(a=>{const on=a.getAttribute('href')==='#'+active;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(current?current.name:name==='catalog'?'Каталог':name==='checkout'?'Оформлення замовлення':name==='service'?'Сервіс':name==='tradein'?'Trade-in':name==='contacts'?'Контакти':name==='account'?'Особистий кабінет':name==='admin'?'Адміністрування':'Твоя техніка. Наш сервіс.')+' — YeApple';
 closeMenu();window.scrollTo({top:0,behavior:'instant'});
}
function updateCount(){
 const qty=cart.reduce((s,i)=>s+i.qty,0);
 $('#cart-count').hidden=!qty;$('#cart-count').textContent=qty;$('#cart-button').setAttribute('aria-label',qty?'Кошик, товарів: '+qty:'Кошик');
}
function updateCart(){
 cart=sanitizeCart(cart);save();updateCount();if(dialog.open&&drawerMode==='cart')drawCart();
}
function addCart(){
 if(!available(current)||!validVariant(current,variant))return;
 const key=cartKey(current.id,variant);const row=cart.find(x=>x.key===key);
 if(row){if(row.qty>=stockLimit(current)){flash('Досягнуто доступної кількості товару');return}row.qty+=1;}
 else cart.push({id:current.id,key,variant:{...variant},qty:1});
 updateCart();flash('Товар додано до кошика');
}
function drawCart(){
 drawerMode='cart';$('#drawer-title').textContent='Ваш кошик';
 if(!cart.length){cartContent.innerHTML=`<div class="empty-state"><h3>Кошик порожній</h3><p>Обери пристрій у каталозі.</p><button class="btn" data-go-catalog>До каталогу</button></div>`;return}
 cartContent.innerHTML=cart.map((item,i)=>{const p=byId(item.id);return `<div class="cart-item">${photo(p)}<div><h3>${esc(p.name)}</h3><p>${esc([item.variant.storage,item.variant.color,item.variant.condition].filter(Boolean).join(' · '))}</p><div class="cart-item-row"><div class="qty"><button aria-label="Зменшити кількість" data-qty="-1" data-line="${i}" ${item.qty<=1?'disabled':''}>−</button><span>${item.qty}</span><button aria-label="Збільшити кількість" data-qty="1" data-line="${i}" ${item.qty>=stockLimit(p)?'disabled':''}>+</button></div><strong>${money(discountPrice(unitPrice(p,item.variant),discount())*item.qty)}</strong></div><button class="remove-button" data-remove="${i}">Видалити</button></div></div>`}).join('')+`<div class="cart-summary"><div class="total"><span>Разом</span><strong>${money(quoteCart(cart,discount()).total)}</strong></div>${discount()?`<div class="total-row"><span>Без знижки</span><span>${money(quoteCart(cart,discount()).baseTotal)}</span></div><div class="total-row"><span>Знижка −${discount()}%</span><span>−${money(quoteCart(cart,discount()).savings)}</span></div>`:""}<p>Тестове замовлення. Реальний платіж не проводиться.</p><button class="btn" data-demo-checkout>Оформити замовлення ↗</button></div>`;
}
function checkout(){
 if(!cart.length||orderBusy)return;
 if(dialog.open)dialog.close();
 if(location.hash==='#checkout')loadCheckout(++viewVersion);else location.hash='checkout';
}
function toggleCheckoutDelivery(){
 const form=$('#checkout-form');if(!form)return;
 const branch=form.elements.delivery.value==='branch';
 $('#checkout-branch').hidden=!branch;$('#checkout-shipping-note').hidden=!branch;
 for(const name of ['city','branch']){form.elements[name].disabled=!branch;form.elements[name].required=branch;}
 $('#checkout-delivery-total').textContent=branch?'Тариф не підключено':'Самовивіз · 0 грн';
}
async function loadCheckout(version){
 main.innerHTML='<div class="page"><p>Перевіряємо кошик та актуальні ціни…</p></div>';
 try{
  await refreshUser();if(version!==viewVersion)return;
  if(!user){main.innerHTML=`<div class="page"><div class="auth-wrap"><div class="auth-card"><h1>Оформлення замовлення</h1><p>Увійдіть або зареєструйтеся, щоб зберегти історію та застосувати персональну знижку.</p><button type="button" class="btn" data-checkout-login style="margin-top:18px">Увійти до кабінету ↗</button><button class="btn secondary" data-edit-cart style="margin-top:10px">До кошика</button></div></div></div>`;return;}
  if(user.role!=='customer'){main.innerHTML='<div class="page"><div class="notice">Для замовлення потрібен акаунт клієнта.</div><a href="#account" class="btn secondary" style="margin-top:12px">До кабінету</a></div>';return;}
  if(!cart.length){main.innerHTML='<div class="page"><div class="empty-state"><h2>Кошик порожній</h2><p>Додайте доступний товар до кошика.</p><a href="#catalog" class="btn">До каталогу</a></div></div>';return;}
  const q=await api('quote','POST',{items:cart});if(version!==viewVersion)return;
  checkoutQuote=q;requestId=crypto.randomUUID();main.innerHTML=checkoutPage(q,user,photo);toggleCheckoutDelivery();
 }catch(e){if(version===viewVersion)main.innerHTML='<div class="page"><div class="notice">'+esc(e.message)+'</div><button data-edit-cart class="btn secondary" style="margin-top:15px">Перевірити кошик</button></div>';}
}
async function completeDemo(form){
 if(orderBusy||!checkoutQuote||!cart.length)return;
 const version=viewVersion,button=form.querySelector('button[type=submit]'),status=$('#order-status');
 const values=Object.fromEntries(new FormData(form));values.demoConsent=form.elements.demoConsent.checked;
 orderBusy=true;button.disabled=true;status.className='form-status';status.textContent='Створюємо замовлення…';
 const items=cart.map(item=>({...item,variant:{...item.variant}}));
 try{
  const {order}=await api('orders','POST',{items,requestId,expectedTotal:checkoutQuote.total,expectedQuote:checkoutQuote.fingerprint,checkout:values});
  cart=cart.map(item=>({...item,qty:item.qty-(items.find(x=>x.key===item.key)?.qty||0)})).filter(item=>item.qty>0);
  checkoutQuote=null;save();updateCount();
  try{await refreshCatalog();}catch{}
  if(version===viewVersion)main.innerHTML=checkoutSuccess(order);else flash('Тестове замовлення '+order.reference+' створено');
 }catch(e){
  if(version!==viewVersion)return;
  if(e.status===409&&e.data.quote){checkoutQuote=e.data.quote;$('#checkout-summary-body').innerHTML=checkoutSummary(checkoutQuote,photo);toggleCheckoutDelivery();status.textContent='Ціна або знижка змінилася. Перевірте підсумок та підтвердьте ще раз.';status.classList.add('error');}
  else{status.textContent=e.message;status.classList.add('error');}
 }finally{orderBusy=false;if(button.isConnected)button.disabled=false;}
}
main.addEventListener('change',e=>{if(e.target.form?.id==='checkout-form'&&e.target.name==='delivery')toggleCheckoutDelivery();});
main.addEventListener('submit',e=>{if(e.target.id==='checkout-form'){e.preventDefault();completeDemo(e.target);}});
main.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-edit-cart'))openCart();if(b.hasAttribute('data-checkout-login')){returnCheckout=true;location.hash='login';}});
async function openCart(){if(orderBusy){flash('Зачекайте, оформлюємо замовлення');return;}try{await Promise.all([refreshCatalog(),refreshUser()]);}catch(e){flash(e.message);return;}drawCart();if(!dialog.open)dialog.showModal();}
function closeMenu(){ $('#nav').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');$('#menu-button').setAttribute('aria-label','Відкрити меню');}
$('#menu-button').addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));$('#menu-button').setAttribute('aria-label',open?'Закрити меню':'Відкрити меню')});
$('#cart-button').addEventListener('click',openCart);
$('#account-button').addEventListener('click',()=>{location.hash=user?.role==='admin'?'admin':user?'account':'login'});$('#cart-close').addEventListener('click',()=>dialog.close());
$('#search-button').addEventListener('click',()=>{if($('#catalog-search')){$('#catalog-search').focus();return;}searchPending=true;location.hash='catalog';});
$('#favorites-button').addEventListener('click',()=>{location.hash='catalog?favorites=1';});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
window.addEventListener('hashchange',render);
$('.skip-link').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'});});
main.addEventListener('input',e=>{if(e.target.id==='catalog-search'){filters.query=e.target.value;results();}});
main.addEventListener('change',e=>{if(e.target.id==='condition'){filters.condition=e.target.value;results();}if(e.target.id==='sort'){filters.sort=e.target.value;results();}});
main.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.fav){const id=b.dataset.fav;const had=favorites.includes(id);favorites=had?favorites.filter(x=>x!==id):[...favorites,id];save();if(filters.favoritesOnly){results();}else{b.setAttribute('aria-pressed',String(!had));b.textContent=had?'♡':'♥';b.setAttribute('aria-label',(had?'Додати в обране: ':'Видалити з обраного: ')+byId(id).name);}flash(had?'Видалено з обраного':'Додано до обраного');}
 if(b.hasAttribute('data-category')){filters.category=b.dataset.category;main.querySelectorAll('[data-category]').forEach(x=>{const on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))});results();}
 if(b.hasAttribute('data-toggle-favorites'))location.hash=filters.favoritesOnly?'catalog':'catalog?favorites=1';
 if(b.hasAttribute('data-reset-filters')){if(filters.favoritesOnly){location.hash='catalog';}else{filters={category:'',query:'',condition:'',sort:'popular',favoritesOnly:false};$('#catalog-search').value='';$('#condition').value='';$('#sort').value='popular';main.querySelectorAll('[data-category]').forEach(x=>{const on=x.dataset.category==='';x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))});results();}}
 if(b.dataset.choice&&current){const type=b.dataset.choice;const vals=type==='color'?current.colors.map(c=>c.name):type==='storage'?current.storage:conditions(current);const v=vals[Number(b.dataset.index)];if(v!==undefined){variant[type]=v;updateDetail();}}
 if(b.hasAttribute('data-add-cart'))addCart();
});
cartContent.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-qty')){const i=Number(b.dataset.line);if(cart[i])cart[i].qty=Math.max(1,Math.min(stockLimit(byId(cart[i].id)),cart[i].qty+Number(b.dataset.qty)));updateCart();}
 if(b.hasAttribute('data-remove')){cart.splice(Number(b.dataset.remove),1);updateCart();}
 if(b.hasAttribute('data-demo-checkout'))checkout();
 if(b.hasAttribute('data-cart-back'))drawCart();
 if(b.hasAttribute('data-go-catalog')){dialog.close();location.hash='catalog';}
 if(b.hasAttribute('data-go-account')){dialog.close();location.hash='account';}
 if(b.hasAttribute('data-login-cart')){returnCart=true;dialog.close();location.hash='login';}
});
async function bootstrap(){try{await refreshCatalog();await refreshUser()}catch(e){replaceCatalog([]);cart=[];flash(e.message)}render();updateCount();}

const fmtDate=s=>{try{return new Intl.DateTimeFormat('uk-UA',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Kyiv'}).format(new Date(s))}catch{return ''}};
function authPage(mode){
 return `<div class="page"><div class="auth-wrap"><div class="auth-card"><h1>Демонстраційний вхід</h1><p>Оберіть тестову роль. Реєстрація, паролі та email не потрібні; усі зміни відбуваються лише в цій вкладці.</p><div class="stack-form" style="margin-top:24px"><button type="button" class="btn" data-demo-role="customer">Увійти як клієнт · демо</button><button type="button" class="btn secondary" data-demo-role="admin">Панель адміністратора · демо</button></div></div></div></div>`;
}
function servicePage(){
 return `<div class="page service-page">${crumb('Сервіс і ремонт')}
 <section class="repair-hero"><div class="repair-hero-copy"><h1>Повернемо техніці<br><span>її можливості.</span></h1><p>Знайди свою модель, переглянь вартість робіт та залиши звернення до сервісу YeApple у Кропивницькому.</p><div class="service-action-row"><button type="button" class="btn" data-open-repair>Обрати пристрій ↗</button><a class="btn secondary" href="https://www.instagram.com/yeapple.krop/" target="_blank" rel="noopener noreferrer">Зв’язок із магазином ↗</a></div></div></section>
 <section id="repair-price-list" class="repair-studio repair-entry"><div><h2>Підбір ремонту</h2><p>Оберіть пристрій, модель та послугу, щоб переглянути попередню вартість.</p><div class="repair-entry-path" aria-label="Послідовність вибору"><span>Пристрій</span><span aria-hidden="true">›</span><span>Модель</span><span aria-hidden="true">›</span><span>Ремонт</span></div><p id="repair-entry-selection" class="repair-entry-selection" ${repairChoice?'':'hidden'}>${repairChoice?esc(repairChoice.model+' · '+repairChoice.service):''}</p></div><button class="btn" id="repair-entry-open" data-open-repair type="button">${repairChoice?'Змінити вибір':'Підібрати ремонт'} ↗</button></section>
 <dialog id="repair-dialog" class="repair-dialog" aria-labelledby="repair-dialog-title"><header class="repair-dialog-header"><div class="repair-dialog-top"><ol class="repair-dialog-progress" id="repair-dialog-progress" aria-label="Етапи підбору"></ol><button class="icon-button repair-dialog-close" type="button" data-close-repair aria-label="Закрити діалог">×</button></div><h2 id="repair-dialog-title" tabindex="-1"></h2></header><div id="repair-dialog-body" class="repair-dialog-body"></div><footer class="repair-dialog-footer"><button class="btn secondary" type="button" id="repair-dialog-back" data-repair-back hidden>← Назад</button><button class="btn secondary repair-dialog-cancel" type="button" data-close-repair>Скасувати</button></footer></dialog>
 <section id="repair-request-panel" class="repair-request-panel"><div class="repair-request-copy"><h2>Звернення до сервісу</h2><p>Виберіть потрібну роботу та опишіть несправність. Звернення буде доступне в особистому кабінеті.</p><div id="repair-selection">${selectionSummary(repairChoice)}</div></div><div class="repair-form-box">${user?.role==='customer'?`<form data-service class="stack-form" method="post"><label>Модель пристрою<input name="model" class="field" required minlength="2" maxlength="100" value="${esc(repairChoice?.model||'')}" placeholder="Вкажіть модель" ${repairChoice?.id?'readonly':''}></label><label>Послуга / тема<input class="field" name="service" maxlength="150" value="${esc(repairChoice?.service||'')}" placeholder="Наприклад, діагностика" ${repairChoice?.id?'readonly':''}></label><label>Опис проблеми<textarea name="issue" class="field" required minlength="5" maxlength="500" placeholder="Лише тестові дані (без особистих даних).">Тестовий опис несправності</textarea></label><button class="btn" type="submit">Створити тестове звернення ↗</button><p class="form-status" role="status"></p></form>`:`<p>Для збереження звернення увійдіть до клієнтського кабінету. Прайс доступний без авторизації.</p><button type="button" data-service-login class="btn">Увійти до кабінету ↗</button>`}<p class="service-demo-note">Демонстраційна версія · дані не надсилаються магазину чи Telegram.</p></div></section>
 <section class="repair-process"><h2>Як працює сервісне звернення</h2><div class="repair-process-grid"><article><h3>Оберіть пристрій</h3><p>Модель і бажаний вид ремонту.</p></article><article><h3>Надішліть звернення</h3><p>Опишіть проблему для уточнення умов.</p></article><article><h3>Стежте за статусом</h3><p>Перевіряйте оновлення у своєму кабінеті.</p></article></div></section>
 <section class="repair-faq"><h2>Питання про сервіс</h2><details><summary>Чи є ціна остаточною?</summary><p>Прайс містить попередню вартість або ціну за запитом. Остаточні роботи та суму потрібно погодити з магазином.</p></details><details><summary>Не знайшли потрібну модель?</summary><p>Оберіть «Інша модель» під час підбору та введіть назву вручну.</p></details><details><summary>Де побачити стан звернення?</summary><p>У розділі «Сервісні звернення» особистого кабінету після входу.</p></details></section></div>`;
}
const serviceQuote=o=>o.price_mode==='quote'||o.quoted_price==null?'За запитом':(o.price_mode==='from'?'від ':'')+money(o.quoted_price);
function accountHTML(data){
 const u=data.user;
 const orders=customerOrderRows(data.orders);
 const services=data.service.map(s=>`<div class="order-row"><div><h3>${esc(s.reference)} · ${esc(s.model)}</h3><p>${esc(s.service_name||"Консультація")} · ${esc(serviceQuote(s))}</p><p>${esc(s.issue)}</p><p>${fmtDate(s.created_at)} · <span class="loyalty-pill">${esc(s.status)}</span></p></div></div>`).join('');
 return `<div class="page">${crumb('Особистий кабінет')}<div class="catalog-intro"><div><h1 class="page-title">Особистий кабінет</h1><p>Керування вашим профілем та історією покупок</p></div><button class="btn secondary small" data-logout>Вийти</button></div><div class="account-layout"><aside class="account-sidebar"><div class="account-panel"><h2>${esc(u.name)}</h2><p>${esc(u.email)}</p><p>Клієнт YeApple</p>${u.role==='admin'?'<a href="#admin" class="btn secondary small" style="margin-top:12px">Адмін-панель ↗</a>':''}</div><div class="discount-card"><div><p>Ваша персональна знижка</p><strong>${u.discount}%</strong></div><p>${u.discount?'Застосовується автоматично до товарів, коли ви увійшли.':'Знижка поки не призначена. Її встановлює адміністратор магазину.'}</p></div></aside><div class="account-content"><section class="account-panel"><h2>Історія замовлень</h2>${orders||'<p class="empty-note">У вас ще немає замовлень.</p><a href="#catalog" class="btn secondary small">До каталогу ↗</a>'}</section><section class="account-panel"><h2>Сервісні звернення</h2>${services||'<p class="empty-note">Немає звернень до сервісу.</p>'}<a href="#service" class="btn secondary small" style="margin-top:10px">Сервіс та ремонт ↗</a></section></div></div></div>`;
}
async function loadAccount(version){
 main.innerHTML='<div class="page"><p>Завантаження кабінету…</p></div>';
 try{const data=await api('account');if(version!==viewVersion)return;updateUser(data.user);main.innerHTML=accountHTML(data);}
 catch(e){if(version!==viewVersion)return;if(e.status===401){updateUser(null);location.hash='login';return;}main.innerHTML='<div class="page"><div class="notice">'+esc(e.message)+'</div><a href="#home" class="btn secondary">На головну</a></div>'}
}
function notificationsHTML(n){
 return `<section class="account-panel"><h2>Сповіщення Telegram</h2><p style="margin:10px 0 18px">${n.ready?'Налаштування прийняті. Доставка перевіряється після першого нового звернення.':n.enabled?'Не вистачає коректних налаштувань бота.':'Вимкнено. У статичному демо Telegram вимкнено.'}</p><div class="order-stat-grid"><div><small>У черзі</small><strong>${n.pending}</strong></div><div><small>Надіслано</small><strong>${n.sent}</strong></div><div><small>Помилки</small><strong>${n.failed}</strong></div></div><p>У робочій версії можливі сповіщення в Telegram. Ця демонстрація не надсилає повідомлень і не підключена до бота.</p><div class="service-action-row" style="margin-top:16px"><button type="button" class="btn secondary small" data-notify-reload>Оновити ↻</button>${n.ready&&n.failed?`<button class="btn small" data-notify-retry type="button">Повторити помилки</button>`:''}</div></section>`;
}
function adminHTML(customers,orderData,notifications){
 const roster=customers.map(c=>`<div class="customer-row" data-customer-row data-search="${esc((c.name+' '+c.email).toLowerCase())}"><div><h3>${esc(c.name)} <span class="loyalty-pill">${c.discount}%</span></h3><p>${esc(c.email)} · ID ${c.id}</p><p>Реєстрація: ${fmtDate(c.created_at)}</p></div><form class="discount-form" data-discount="${c.id}" method="post"><label aria-label="Відсоток знижки"><input name="percent" type="number" min="0" max="100" step="1" required class="field" value="${c.discount}" aria-label="Знижка для ${esc(c.name)}"></label><span>%</span><button class="btn small" type="submit">Зберегти</button><p class="form-status" role="status"></p></form></div>`).join('');

 const serviceRows=orderData.service.map(o=>`<div class="order-row"><div><h3>${esc(o.reference)} · ${esc(o.model)}</h3><p>${esc(o.name)} · ${esc(o.email)} · ${fmtDate(o.created_at)}</p><p>${esc(o.service_name||'Консультація')} · ${esc(serviceQuote(o))}</p><p>${esc(o.issue)}</p><p>Статус: <span class="loyalty-pill" data-current-service-status>${esc(o.status)}</span></p></div><form data-service-status="${esc(o.reference)}" class="service-status-form" method="post"><label>Статус<select name="status" class="field">${serviceStatuses.filter(s=>s!=='Демо-звернення'||s===o.status).map(s=>`<option ${s===o.status?'selected':''}>${esc(s)}</option>`).join('')}</select></label><button class="btn small" type="submit">Зберегти</button><p class="form-status" role="status"></p></form></div>`).join('');
 return `<div class="page"><div class="catalog-intro"><div><h1 class="page-title">Панель адміністратора</h1><p>Інтерактивне демо · зміни не зберігаються після перезавантаження</p></div><button data-logout class="btn secondary small">Вийти</button></div><div class="admin-nav"><button type="button" class="chip" data-admin-tab="products">Товари</button><button type="button" class="chip" data-admin-tab="customers">Клієнти та знижки</button><button type="button" class="chip" data-admin-tab="orders">Замовлення</button><button type="button" class="chip" data-admin-tab="repair">Прайс ремонту</button><button type="button" class="chip" data-admin-tab="service">Сервісні звернення</button><button type="button" class="chip" data-admin-tab="notifications">Сповіщення</button></div><div class="admin-summary" data-admin-section="customers"><div class="account-panel"><strong>${customers.length}</strong><p>Клієнти</p></div><div class="account-panel"><strong id="discounted-count">${customers.filter(c=>c.discount>0).length}</strong><p>Зі знижкою</p></div><div class="account-panel"><strong>${orderData.orders.length}</strong><p>Замовлення</p></div></div><div class="admin-grid"><div data-admin-section="notifications">${notificationsHTML(notifications)}</div><div data-admin-section="products">${inventoryHTML(adminProducts,photo)}</div><div data-admin-section="repair">${adminRepairHTML(adminRepairPrices)}</div><section class="account-panel" data-admin-section="customers"><h2>База персональних знижок</h2><p style="margin-bottom:14px">Змініть знижку тестового клієнта, а потім відкрийте каталог у ролі клієнта. Значення діє лише в поточній вкладці.</p><input class="field" id="admin-search" aria-label="Пошук клієнтів" placeholder="Пошук за ім’ям або email" style="width:100%;margin-bottom:12px">${roster||'<p class="empty-note">Зареєстрованих клієнтів поки немає.</p>'}</section><div data-admin-section="orders">${adminOrderPanel(orderData.orders)}</div><section class="account-panel" data-admin-section="service"><h2>Звернення до сервісу</h2>${serviceRows||'<p class="empty-note">Звернень поки немає.</p>'}</section></div></div>`;
}
async function loadAdmin(version){
 main.innerHTML='<div class="page"><p>Завантаження панелі…</p></div>';
 try{await refreshUser();if(version!==viewVersion)return;if(!user){main.innerHTML=`<div class="page"><div class="auth-wrap"><div class="auth-card"><h1>Адміністрація</h1><p>Панель містить лише тестові дані; справжню авторизацію не підключено.</p><button type="button" data-demo-role="admin" class="btn" style="margin-top:20px">Відкрити демо-адмінку</button></div></div></div>`;return;}
 if(user.role!=='admin'){main.innerHTML='<div class="page"><div class="notice">Демонстраційний клієнтський акаунт.</div><button data-demo-role="admin" class="btn secondary" style="margin-top:15px">Перейти до демо-адміністратора</button></div>';return;}
 const [roster,orders,inventory,repairs,notifications]=await Promise.all([api('admin/customers'),api('admin/orders'),api('admin/products'),api('admin/repair-prices'),api('admin/notifications')]);if(version!==viewVersion)return;adminProducts=inventory.products;adminRepairPrices=repairs.prices;main.innerHTML=adminHTML(roster.customers,orders,notifications);showAdminTab(adminTab);
 }catch(e){if(version===viewVersion)main.innerHTML='<div class="page"><div class="notice">'+esc(e.message)+'</div></div>'}
}
async function reloadOrders(){
 const data=await api('admin/orders');
 const section=main.querySelector('[data-admin-section=orders]');
 if(!section||user?.role!=='admin')return;
 const search=$('#order-search')?.value||'',filter=$('#order-filter')?.value||'';
 section.innerHTML=adminOrderPanel(data.orders);$('#order-search').value=search;$('#order-filter').value=filter;filterOrderRows();
 await reloadInventory();
}
function filterOrderRows(){
 const q=$('#order-search')?.value.trim().toLowerCase()||'',stage=$('#order-filter')?.value||'';
 let shown=0;main.querySelectorAll('[data-order-row]').forEach(row=>{row.hidden=(!row.dataset.search.includes(q))||!!stage&&row.dataset.stage!==stage;if(!row.hidden)shown++});
 if($('#order-filter-empty'))$('#order-filter-empty').hidden=shown>0||!main.querySelector('[data-order-row]');
}
main.addEventListener('input',e=>{if(e.target.id==='order-search')filterOrderRows();});
main.addEventListener('change',e=>{if(e.target.id==='order-filter')filterOrderRows();});
main.addEventListener('click',async e=>{const b=e.target.closest('[data-reload-orders]');if(!b)return;b.disabled=true;try{await reloadOrders();}catch(err){flash(err.message);}finally{b.disabled=false;}});
main.addEventListener('submit',async e=>{
 const form=e.target;if(!form.hasAttribute('data-order-stage'))return;e.preventDefault();
 const btn=form.querySelector('button[type=submit]'),status=form.querySelector('.form-status'),stage=form.elements.stage.value;
 if(btn.disabled||!stage)return;
 if(stage==='cancelled'&&!confirm('Скасувати тестове замовлення та звільнити резерв?'))return;
 if(stage==='completed'&&!confirm('Завершити тестове замовлення та списати резервовані товари?'))return;
 btn.disabled=true;status.textContent='Збереження…';
 try{await api('admin/orders/'+form.dataset.orderStage,'PUT',{stage});await reloadOrders();flash('Статус замовлення оновлено');}
 catch(err){status.textContent=err.message;status.classList.add('error');}finally{btn.disabled=false;}
});
main.addEventListener('submit',async e=>{
 const form=e.target;if(!form.matches('[data-auth],[data-discount],[data-service],[data-service-status]'))return;e.preventDefault();
 const button=form.querySelector('button[type=submit]');if(button.disabled)return;button.disabled=true;const status=form.querySelector('.form-status');status.className='form-status';status.textContent='Зачекайте…';
 const data=Object.fromEntries(new FormData(form));
 try{
 if(form.dataset.auth){const mode=form.dataset.auth;const result=await api(mode,'POST',data);updateUser(result.user);form.reset();location.hash=result.user.role==='admin'?'admin':returnCheckout?'checkout':returnService?'service':'account';returnService=false;returnCheckout=false;if(returnCart&&result.user.role==='customer'){returnCart=false;setTimeout(openCart,0);}}
 else if(form.hasAttribute('data-discount')){const result=await api('admin/discount','PUT',{userId:Number(form.dataset.discount),percent:Number(data.percent)});const row=form.closest('[data-customer-row]');row.querySelector('.loyalty-pill').textContent=result.discount+'%';$('#discounted-count').textContent=[...main.querySelectorAll('[data-customer-row] .loyalty-pill')].filter(p=>parseInt(p.textContent)>0).length;status.textContent='Знижку збережено';status.classList.add('success-text');flash('Знижку збережено');}
 else if(form.hasAttribute('data-service')){if(repairChoice?.id)Object.assign(data,{repairId:repairChoice.id,expectedPrice:repairChoice.price,expectedMode:repairChoice.priceMode,expectedUpdatedAt:repairChoice.updatedAt});const d=await api('service','POST',data);form.reset();repairChoice=null;updateRepairSelection();status.textContent='Звернення '+d.reference+' збережено в кабінеті.';status.classList.add('success-text');}
 else if(form.hasAttribute('data-service-status')){const result=await api('admin/service/'+form.dataset.serviceStatus,'PUT',{status:data.status});form.closest('.order-row').querySelector('[data-current-service-status]').textContent=result.status;status.textContent='Статус збережено';status.classList.add('success-text');}
 }catch(error){status.textContent=error.message;status.classList.add('error');}
 finally{button.disabled=false;}
});
main.addEventListener('input',e=>{if(e.target.id==='admin-search'){const s=e.target.value.trim().toLowerCase();main.querySelectorAll('[data-customer-row]').forEach(row=>{row.hidden=!row.dataset.search.includes(s)});}});
main.addEventListener('click',async e=>{const button=e.target.closest('[data-logout]');if(!button)return;button.disabled=true;try{await api('logout','POST',{});updateUser(null);returnCart=false;returnCheckout=false;returnService=false;location.hash='home';flash('Ви вийшли з акаунта');}catch(error){flash(error.message);button.disabled=false;}});

main.addEventListener('click',async e=>{
 const b=e.target.closest('[data-notify-reload],[data-notify-retry]');if(!b||b.disabled)return;b.disabled=true;
 try{if(b.hasAttribute('data-notify-retry'))await api('admin/notifications/retry','POST',{});const n=await api('admin/notifications');const section=main.querySelector('[data-admin-section=notifications]');if(section)section.innerHTML=notificationsHTML(n);flash('Стан сповіщень оновлено');}
 catch(err){flash(err.message);}finally{b.disabled=false;}
});
function showAdminTab(tab){
 adminTab=tab;
 main.querySelectorAll('[data-admin-tab]').forEach(b=>{const active=b.dataset.adminTab===tab;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 main.querySelectorAll('[data-admin-section]').forEach(el=>{el.hidden=el.dataset.adminSection!==tab;});
}
function editInventory(p){
 const editor=$('#inventory-editor');if(!editor)return;editor.hidden=false;editor.innerHTML=inventoryEditor(p);editor.scrollIntoView({block:'nearest'});editor.querySelector('input[name=name]').focus({preventScroll:true});
}
async function reloadInventory(){
 await refreshCatalog();
 if(user?.role==='admin'&&$('#inventory-editor')){const data=await api('admin/products');adminProducts=data.products;const section=main.querySelector('[data-admin-section=products]');if(section)section.innerHTML=inventoryHTML(adminProducts,photo);}
}
main.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.adminTab)showAdminTab(b.dataset.adminTab);
 if(b.hasAttribute('data-new-product'))editInventory(null);
 if(b.dataset.editProduct)editInventory(adminProducts.find(p=>p.id===b.dataset.editProduct));
 if(b.hasAttribute('data-close-product')){$('#inventory-editor').hidden=true;$('#inventory-editor').replaceChildren();}
 if(b.dataset.productToggle||b.hasAttribute('data-hide-demo')){
  if(b.disabled)return;
  const p=adminProducts.find(x=>x.id===b.dataset.productToggle);
  if(!p&&!b.hasAttribute('data-hide-demo'))return;
  if(!p&&!confirm('Приховати всі демонстраційні товари? Реальні товари залишаться у каталозі.'))return;
  b.disabled=true;
  try{if(p)await api('admin/products/'+p.id+'/publish','PUT',{published:!p.published});else await api('admin/products/hide-demo','POST',{});await reloadInventory();flash('Каталог оновлено');}catch(err){flash(err.message);b.disabled=false;}
 }
});
function filterInventoryRows(){
 const q=$('#inventory-search')?.value.toLowerCase().trim()||'',status=$('#inventory-status')?.value||'';
 main.querySelectorAll('[data-inventory-row]').forEach(row=>{
 const match=!status||status==='public'&&row.dataset.published==='true'||status==='hidden'&&row.dataset.published==='false'||status==='pending'&&row.dataset.needsCheck==='true'||status==='archive'&&row.dataset.importGroup==='archive'||status==='demo'&&row.dataset.demo==='true';
 row.hidden=!match||!row.dataset.search.includes(q);
 });
}
main.addEventListener('input',e=>{if(e.target.id==='inventory-search')filterInventoryRows();});
main.addEventListener('change',e=>{if(e.target.id==='inventory-status')filterInventoryRows();});
main.addEventListener('submit',async e=>{
 const form=e.target;if(!form.hasAttribute('data-product-form'))return;e.preventDefault();
 const button=form.querySelector('button[type=submit]'),status=form.querySelector('.form-status');if(button.disabled)return;button.disabled=true;status.className='form-status';status.textContent='Збереження…';
 try{const payload=await inventoryPayload(form),id=form.dataset.productForm;await api('admin/products'+(id?'/'+id:''),id?'PUT':'POST',payload);await reloadInventory();flash('Товар збережено');}
 catch(err){status.classList.add('error');status.textContent=err.message;}
 finally{button.disabled=false;}
});
async function loadRepairPrices(version){
 repairPriceStatus='loading';
 if($('#repair-dialog')?.open&&repairDraft.step===3)renderRepairDialog();
 try{
  const data=await api('repair-prices');if(version!==viewVersion||!$('#repair-dialog'))return;
  publicRepairs=data.prices;repairPriceStatus='ready';
 }catch(err){
  if(version!==viewVersion||!$('#repair-dialog'))return;
  publicRepairs=[];repairPriceStatus='error';
 }
 if($('#repair-dialog')?.open){
  if(repairDraft.step===2&&!repairDraft.customEntry)updateRepairModels();
  if(repairDraft.step===3)renderRepairDialog();
 }
}
function renderRepairDialog(focus=false){
 const dlg=$('#repair-dialog');if(!dlg)return;
 $('#repair-dialog-progress').innerHTML=repairDialogProgress(repairDraft.step);
 $('#repair-dialog-title').textContent=repairDialogTitle(repairDraft);
 $('#repair-dialog-body').innerHTML=repairDialogBody(repairDraft,publicRepairs,products,repairPriceStatus);
 $('#repair-dialog-back').hidden=repairDraft.step===1&&!repairDraft.customEntry;
 $('#repair-dialog-body').scrollTop=0;
 if(focus)$('#repair-dialog-title').focus({preventScroll:true});
}
function openRepairDialog(){
 const dlg=$('#repair-dialog');if(!dlg||dlg.open)return;
 repairDraft=freshRepairDraft(repairChoice);
 renderRepairDialog();
 dlg.showModal();
 $('#repair-dialog-title').focus({preventScroll:true});
}
function closeRepairDialog(){const dlg=$('#repair-dialog');if(dlg?.open)dlg.close();}
function updateRepairModels(){
 if($('#repair-model-results'))$('#repair-model-results').innerHTML=modelPicker(repairDraft,publicRepairs,products);
}
function refreshRepairResults(){
 const results=$('#repair-results');if(results)results.innerHTML=servicePrices(repairDraft,publicRepairs);
}
function updateRepairSelection(){
 if(!$('#repair-selection'))return;
 $('#repair-selection').innerHTML=selectionSummary(repairChoice);
 const entry=$('#repair-entry-selection');entry.hidden=!repairChoice;entry.textContent=repairChoice?repairChoice.model+' · '+repairChoice.service:'';
 $('#repair-entry-open').textContent=(repairChoice?'Змінити вибір':'Підібрати ремонт')+' ↗';
 const form=main.querySelector('[data-service]');if(!form)return;
 form.elements.model.value=repairChoice?.model||'';
 form.elements.service.value=repairChoice?.service||'';
 form.elements.model.readOnly=form.elements.service.readOnly=!!repairChoice?.id;
}
function scrollRepair(el){el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
function selectRepairModel(model,custom=false){
 const next=pickRepairModel(repairDraft,model,custom);if(next===repairDraft)return;
 repairDraft=next;renderRepairDialog(true);
}
function finishRepairSelection(button){
 if(repairPriceStatus!=='ready')return;
 const choice=getRepairChoice(repairDraft,publicRepairs,{repairId:button.dataset.requestRepair,topic:button.dataset.requestTopic});
 if(!choice)return;
 repairChoice=choice;closeRepairDialog();updateRepairSelection();
 scrollRepair($('#repair-request-panel'));
 (main.querySelector('[data-service] textarea')||main.querySelector('[data-service-login]'))?.focus({preventScroll:true});
}
function openRepairEditor(p){
 const editor=$('#repair-editor');if(!editor)return;editor.hidden=false;editor.innerHTML=repairEditor(p);editor.scrollIntoView({block:'nearest'});editor.querySelector('[name=model]').focus({preventScroll:true});
}
async function reloadRepairAdmin(){
 const data=await api('admin/repair-prices');adminRepairPrices=data.prices;
 const section=main.querySelector('[data-admin-section=repair]');if(section)section.innerHTML=adminRepairHTML(adminRepairPrices);
}
main.addEventListener('input',e=>{
 if(e.target.id==='repair-model-search'){repairDraft.modelSearch=e.target.value;repairDraft.modelSeries='';updateRepairModels();}
 if(e.target.id==='repair-work-search'){repairDraft.priceSearch=e.target.value;refreshRepairResults();}
 if(e.target.id==='admin-repair-search'){const q=e.target.value.toLowerCase().trim();main.querySelectorAll('[data-repair-row]').forEach(r=>r.hidden=!r.dataset.search.includes(q));}
});
main.addEventListener('change',e=>{
 if(e.target.hasAttribute('data-repair-mode')){const price=e.target.closest('form').querySelector('[name=price]');price.disabled=e.target.value==='quote';price.required=!price.disabled;}
});
main.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-repair-new'))openRepairEditor(null);
 if(b.dataset.repairEdit)openRepairEditor(adminRepairPrices.find(p=>p.id===b.dataset.repairEdit));
 if(b.hasAttribute('data-repair-close')){$('#repair-editor').hidden=true;$('#repair-editor').replaceChildren();}
 if(b.hasAttribute('data-open-repair'))openRepairDialog();
 if(b.hasAttribute('data-close-repair'))closeRepairDialog();
 if(b.hasAttribute('data-repair-back')){
  repairDraft=repairDraft.customEntry?{...repairDraft,customEntry:false}:backRepairStep(repairDraft);
  renderRepairDialog(true);
 }
 if(b.hasAttribute('data-repair-retry'))loadRepairPrices(viewVersion);
 if(b.dataset.repairDevice){repairDraft=pickRepairDevice(repairDraft,b.dataset.repairDevice);renderRepairDialog(true);}
 if(b.hasAttribute('data-repair-series')){repairDraft.modelSeries=b.dataset.repairSeries;repairDraft.modelSearch='';$('#repair-model-search').value='';updateRepairModels();main.querySelector('[data-repair-series][aria-pressed=true]')?.focus({preventScroll:true});}
 if(b.dataset.repairModel)selectRepairModel(b.dataset.repairModel);
 if(b.hasAttribute('data-repair-custom')){repairDraft.customEntry=true;renderRepairDialog(true);$('#repair-custom-name')?.focus();}
 if(b.hasAttribute('data-repair-group')){repairDraft.group=b.dataset.repairGroup;refreshRepairResults();main.querySelector('[data-repair-group][aria-pressed=true]')?.focus({preventScroll:true});}
 if(b.dataset.requestRepair||b.dataset.requestTopic)finishRepairSelection(b);
 if(b.hasAttribute('data-clear-repair')){repairChoice=null;updateRepairSelection();main.querySelector('[data-service] input[name=model]')?.focus({preventScroll:true});}
 if(b.hasAttribute('data-service-login')){returnService=true;location.hash='login';}
 if(b.dataset.repairPublish&&!b.disabled){
  const p=adminRepairPrices.find(x=>x.id===b.dataset.repairPublish);if(!p)return;b.disabled=true;
  try{await api('admin/repair-prices/'+p.id+'/publish','PUT',{published:!p.published});await reloadRepairAdmin();flash('Прайс оновлено');}
  catch(err){flash(err.message);b.disabled=false;}
 }
});
main.addEventListener('submit',e=>{
 const form=e.target;if(!form.hasAttribute('data-repair-custom-form'))return;e.preventDefault();
 const input=form.elements.model;
 if(input.value.trim().length<2){input.setCustomValidity('Вкажіть назву моделі (від 2 символів)');input.reportValidity();return;}
 selectRepairModel(input.value,true);
});
main.addEventListener('input',e=>{if(e.target.id==='repair-custom-name')e.target.setCustomValidity('');});
main.addEventListener('submit',async e=>{
 const form=e.target;if(!form.hasAttribute('data-repair-form'))return;e.preventDefault();
 const b=form.querySelector('button[type=submit]'),status=form.querySelector('.form-status');if(b.disabled)return;b.disabled=true;status.className='form-status';status.textContent='Збереження…';
 try{const id=form.dataset.repairForm;await api('admin/repair-prices'+(id?'/'+id:''),id?'PUT':'POST',repairPayload(form));await reloadRepairAdmin();flash('Послугу збережено');}
 catch(err){status.textContent=err.message;status.classList.add('error');}finally{b.disabled=false;}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-demo-role]');if(!b)return;
 b.disabled=true;
 try{
  if(dialog.open)dialog.close();closeRepairDialog();
  const result=await api('demo-role','POST',{role:b.dataset.demoRole});updateUser(result.user);
  const isCustomer=result.user.role==='customer',backCart=returnCart&&isCustomer;
  const target=isCustomer?(returnCheckout?'checkout':returnService?'service':'account'):'admin';
  returnCart=false;returnCheckout=false;returnService=false;
  if(location.hash==='#'+target)render();else location.hash=target;
  if(backCart)setTimeout(openCart,0);
  flash(isCustomer?'Демо-режим клієнта':'Демо-режим адміністратора');
 }catch(error){flash(error.message)}finally{b.disabled=false}
});
bootstrap();
