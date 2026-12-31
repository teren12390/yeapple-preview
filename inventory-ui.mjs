import {categories,money,options} from './catalog.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const input=(label,name,value='',extra='')=>`<label>${label}<input class="field" name="${name}" value="${esc(value)}" ${extra}></label>`;
const select=(label,name,opts,value)=>`<label>${label}<select class="field" name="${name}">${opts.map(o=>`<option ${o===value?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
export function inventoryEditor(p){
 const v=p?options(p):{color:'',storage:'',condition:'Новий'};
 return `<div class="inventory-edit-head"><div><h3>${p?'Редагувати товар':'Новий товар'}</h3><p>${p?.demo?'Цей приклад стане окремим товаром з фіксованою ціною після збереження.':'Одна картка — одна комплектація та один стан пристрою.'}</p></div><button type="button" class="btn secondary small" data-close-product>Закрити</button></div>
 <form data-product-form="${p?.id||''}" class="stack-form inventory-form" method="post">
 <div class="inventory-form-grid">
 ${input('Назва товару','name',p?.name,'required minlength="2" maxlength="120" placeholder="iPhone 15 Pro"')}
 ${select('Категорія','category',categories,p?.category||'iPhone')}
 ${input('Ціна, грн','price',p?.price??'','type="number" min="1" max="10000000" step="1" placeholder="Не вказано"')}
 ${input('Загальна кількість на складі','stock',p?.stock??1,'type="number" min="0" max="999" step="1" required')}
 ${input('Обсяг пам’яті','storage',v.storage,'maxlength="40" placeholder="256 ГБ"')}
 ${input('Колір','color',v.color,'required minlength="2" maxlength="60" placeholder="Natural Titanium"')}
 ${select('Стан пристрою','condition',['Новий','Вживаний','Не уточнено'],v.condition)}
 ${input('Стан АКБ, % (необов’язково)','battery',p?.battery??'','type="number" min="0" max="100" step="1" placeholder="Наприклад, 92"')}
 ${input('Гарантія','warranty',p?.warranty,'maxlength="120" placeholder="За умовами магазину"')}
 ${input('Комплектація','bundle',p?.bundle,'maxlength="160" placeholder="Коробка, кабель"')}
 </div>
 ${p?.reservedStock? `<div class="notice">Резерв: ${p.reservedStock} шт. · вільно: ${p.availableStock} шт. Не можна зменшити залишок нижче резерву або змінити комплектацію до завершення / скасування замовлення.</div>`:''}
 <label>Опис<textarea class="field" name="description" maxlength="4000" placeholder="Особливості, стан корпусу, додаткова інформація">${esc(p?.description)}</textarea></label>
 ${input('Посилання на допис Telegram (необов’язково)','source',p?.source,'type="url" maxlength="500" placeholder="https://t.me/channel/123"')}
 <div class="inventory-photo-row">${p?.image?`<img src="${esc(p.image)}" alt="Поточне фото товару">`:''}<label>Фото товару (JPEG, PNG, WebP · до 2 МБ)<input class="field" name="image" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
 ${p?.image?'<label class="inventory-check"><input name="removePhoto" type="checkbox"> Видалити поточне фото</label>':''}
 ${p?.sourceDate?`<div class="notice"><strong>Telegram · ${esc(p.sourceDate)}</strong><p>Перевірте ціну, стан і залишок. У старому записі може бути інший пристрій.</p>${p.photoRef?`<p class="import-photo-ref">Файл фото: ${esc(p.photoRef.split('/').pop())}</p>`:''}</div>`:''}
 <label class="inventory-check"><input name="needsCheck" type="checkbox" ${p?.needsCheck?'checked':''}> Наявність та ціна ще потребують підтвердження</label>
 <label class="inventory-check"><input name="published" type="checkbox" ${p?.published===false?'':'checked'}> Показувати у каталозі після збереження</label>
 <button type="submit" class="btn">Зберегти товар</button><p class="form-status" role="status"></p></form>`;
}
export function inventoryHTML(products,photo){
 const rows=products.map(p=>`<article class="inventory-row" data-inventory-row data-published="${p.published}" data-needs-check="${!!p.needsCheck}" data-import-group="${esc(p.importGroup||'')}" data-demo="${!!p.demo}" data-search="${esc([p.name,p.category,p.subtitle,p.id].join(' ').toLowerCase())}"><div class="inventory-thumb">${photo(p)}</div><div class="inventory-item-copy"><h3>${esc(p.name)}</h3><p>${esc(p.category)} · ${esc(p.fixed?p.subtitle:'Демо-варіанти')}</p><div class="inventory-badges"><span class="loyalty-pill">${p.published?'Опубліковано':'Приховано'}</span>${p.demo?'<span class="loyalty-pill">Демо</span>':`<span class="loyalty-pill${p.needsCheck?' pending-stock':''}">${p.needsCheck?'Потребує перевірки':p.stock?'Вільно: '+(p.availableStock??p.stock)+' / '+p.stock:'Немає в наявності'}</span>`}${p.reservedStock?`<span class="loyalty-pill">Резерв: ${p.reservedStock}</span>`:''}${p.importGroup==='archive'?'<span class="loyalty-pill">Архів Telegram</span>':p.sourceDate?`<span class="loyalty-pill">Telegram · ${esc(p.sourceDate)}</span>`:''}</div></div><strong>${money(p.price)}</strong><div class="inventory-row-actions"><button type="button" class="btn secondary small" data-edit-product="${p.id}">Редагувати</button><button type="button" class="btn secondary small" data-product-toggle="${p.id}">${p.published?'Приховати':'Опублікувати'}</button></div></article>`).join('');
 return `<section class="account-panel inventory-panel"><div class="inventory-heading"><div><h2>Товари</h2><p>${products.length} позицій · ${products.filter(p=>p.published).length} у каталозі</p></div><button type="button" class="btn" data-new-product>+ Додати товар</button></div><div id="inventory-editor" class="inventory-editor" hidden></div><div class="inventory-tools"><input class="field" id="inventory-search" placeholder="Пошук товару…" aria-label="Пошук товару"><select class="field" id="inventory-status" aria-label="Статус товарів"><option value="">Усі позиції</option><option value="public">Опубліковані</option><option value="pending">Потребують перевірки</option><option value="archive">Архів Telegram</option><option value="hidden">Приховані</option><option value="demo">Демо</option></select>${products.some(p=>p.demo&&p.published)?'<button type="button" class="btn secondary small" data-hide-demo>Приховати всі демо-товари</button>':''}</div><div class="inventory-list">${rows||'<p class="empty-note">Каталог порожній. Додайте перший товар.</p>'}</div></section>`;
}
export async function inventoryPayload(form){
 const data=new FormData(form),file=data.get('image');
 const payload={};
 for(const key of ['name','category','description','storage','color','condition','warranty','bundle','source'])payload[key]=String(data.get(key)??'');
 payload.price=data.get('price')===''?null:Number(data.get('price'));payload.needsCheck=data.has('needsCheck');payload.stock=Number(data.get('stock'));
 payload.battery=data.get('battery')===''?null:Number(data.get('battery'));payload.published=data.has('published');
 if(file?.size){
  if(file.size>2*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Оберіть фото JPEG, PNG або WebP до 2 МБ');
  payload.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не вдалося прочитати фото'));reader.readAsDataURL(file);});
 }else if(data.has('removePhoto'))payload.image=null;
 return payload;
}
