import {repairGroups,guessGroup,modelDirectory} from './repair-models.mjs';
import {categories,money} from './catalog.mjs';
export const repairCategories=[...categories,'Інша техніка'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function repairPriceText(p){
 return p.priceMode==='quote'?'За запитом':(p.priceMode==='from'?'від ':'')+money(p.price);
}
export function filterRepairs(rows,query='',category=''){
 const q=query.trim().toLocaleLowerCase('uk-UA');
 return rows.filter(r=>(!category||r.category===category)&&(!q||[r.model,r.service,r.category,r.details].join(' ').toLocaleLowerCase('uk-UA').includes(q)));
}
function categoryOptions(selected='',all=false){
 return (all?'<option value="">Усі категорії</option>':'')+repairCategories.map(c=>`<option value="${esc(c)}" ${c===selected?'selected':''}>${esc(c)}</option>`).join('');
}
export function publicPriceRows(rows){
 if(!rows.length)return '<div class="empty-state repair-empty"><h3>Немає позицій за цим запитом</h3><p>Змініть фільтри або залиште звернення до сервісу.</p></div>';
 return repairGroups.map(group=>{
 const items=rows.filter(p=>(p.group||guessGroup(p.service))===group);
 if(!items.length)return '';
 return `<section class="repair-group"><h3>${esc(group)}</h3><div class="repair-price-cards">${items.map(p=>`<article class="repair-quote-card"><div class="repair-quote-top"><div><span class="repair-model">${esc(p.model)}</span><h4>${esc(p.service)}</h4></div><strong class="repair-price">${esc(repairPriceText(p))}</strong></div>${p.details?`<p>${esc(p.details)}</p>`:''}<div class="repair-meta">${[p.partType,p.duration,p.warranty?'Гарантія: '+p.warranty:''].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('')}</div><button class="btn secondary small repair-choose" type="button" data-request-repair="${esc(p.id)}">Обрати послугу <span aria-hidden="true">↗</span></button></article>`).join('')}</div></section>`;
 }).join('');
}
export function publicPricePanel(rows){
 if(!rows.length)return '<div class="notice">Прайс ще не опубліковано. Залиште звернення, щоб уточнити вартість ремонту.</div>';
 return `<div class="repair-filters"><input id="repair-search" class="field" type="search" placeholder="Пошук за моделлю або ремонтом…" aria-label="Пошук у прайсі"><select class="field" id="repair-category" aria-label="Категорія техніки">${categoryOptions('',true)}</select></div><div id="repair-results" aria-live="polite">${publicPriceRows(rows)}</div>`;
}
export function repairEditor(p){
 const input=(label,name,value,extra='')=>`<label>${label}<input name="${name}" class="field" value="${esc(value)}" ${extra}></label>`;
 const mode=p?.priceMode||'quote';
 return `<div class="inventory-edit-head"><div><h3>${p?'Редагувати послугу':'Нова послуга'}</h3><p>Вкажіть підтверджену вартість та умови ремонту.</p></div><button class="btn secondary small" type="button" data-repair-close>Закрити</button></div>
 <form class="stack-form" data-repair-form="${p?.id||''}" method="post">
 <div class="inventory-form-grid">
 <label>Категорія<select class="field" name="category">${categoryOptions(p?.category||'iPhone')}</select></label>
 ${input('Модель або серія','model',p?.model,'required minlength="2" maxlength="100" placeholder="iPhone 15 Pro" list="repair-model-options"')}<datalist id="repair-model-options">${Object.values(modelDirectory).flat().map(m=>`<option value="${esc(m)}"></option>`).join('')}</datalist>
 <label>Тип ремонту<select class="field" name="group">${repairGroups.map(g=>`<option ${g===(p?.group||guessGroup(p?.service))?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
 ${input('Назва послуги','service',p?.service,'required minlength="2" maxlength="150" placeholder="Заміна акумулятора"')}
 ${input('Орієнтовна тривалість','duration',p?.duration,'maxlength="100" placeholder="Наприклад, 1–2 години"')}
 ${input('Гарантія','warranty',p?.warranty,'maxlength="100" placeholder="За підтвердженими умовами"')}
 ${input('Варіант запчастини','partType',p?.partType,'maxlength="100" placeholder="За потреби"')}
 <label>Тип ціни<select name="priceMode" class="field" data-repair-mode><option value="fixed" ${mode==='fixed'?'selected':''}>Фіксована ціна</option><option value="from" ${mode==='from'?'selected':''}>Ціна від</option><option value="quote" ${mode==='quote'?'selected':''}>За запитом</option></select></label>
 ${input('Ціна, грн','price',p?.price??'',`type="number" min="0" max="1000000" step="1" ${mode==='quote'?'disabled':'required'}`)}
 </div><label>Примітка / умови<textarea name="details" class="field" maxlength="1000" placeholder="Що входить у вартість">${esc(p?.details)}</textarea></label>
 <label class="inventory-check"><input name="published" type="checkbox" ${p?.published?'checked':''}> Показувати на сайті</label>
 <button class="btn" type="submit">Зберегти послугу</button><p class="form-status" role="status"></p></form>`;
}
export function adminRepairHTML(rows){
 return `<section class="account-panel inventory-panel"><div class="inventory-heading"><div><h2>Прайс ремонту</h2><p>${rows.length} позицій · ${rows.filter(p=>p.published).length} опубліковано</p></div><button type="button" class="btn" data-repair-new>+ Додати послугу</button></div>
 <div class="inventory-editor" id="repair-editor" hidden></div><div class="inventory-tools"><input class="field" id="admin-repair-search" type="search" placeholder="Пошук за моделлю або послугою…" aria-label="Пошук послуг"></div>
 <div>${rows.map(p=>`<article class="repair-admin-row" data-repair-row data-search="${esc([p.category,p.model,p.service].join(' ').toLowerCase())}"><div><span class="repair-model">${esc(p.category)} · ${esc(p.model)}</span><h3>${esc(p.service)}</h3>${p.duration?`<p>${esc(p.duration)}</p>`:''}<span class="loyalty-pill">${p.published?'Опубліковано':'Приховано'}</span></div><strong>${esc(repairPriceText(p))}</strong><div class="inventory-row-actions"><button class="btn secondary small" type="button" data-repair-edit="${p.id}">Редагувати</button><button class="btn secondary small" type="button" data-repair-publish="${p.id}">${p.published?'Приховати':'Опублікувати'}</button></div></article>`).join('')||'<p class="empty-note">Додайте першу послугу. Реальні ціни магазину поки не внесені.</p>'}</div></section>`;
}
export function repairPayload(form){
 const d=new FormData(form);return {category:d.get('category'),model:d.get('model'),service:d.get('service'),priceMode:d.get('priceMode'),price:d.get('priceMode')==='quote'?null:Number(d.get('price')),duration:d.get('duration'),group:d.get('group'),warranty:d.get('warranty'),partType:d.get('partType'),details:d.get('details'),published:d.has('published')};
}
