import {repairDevices,repairGroups,modelChoices,consultationTopics,phoneFamilies,phoneFamily} from './repair-models.mjs';
import {publicPriceRows,repairPriceText} from './repair-ui.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function devicePicker(category){
 return repairDevices.map(d=>`<button type="button" data-repair-device="${esc(d.name)}" class="repair-device" aria-pressed="${category===d.name}">${d.photo===null?'<div class="repair-device-art other-device" aria-hidden="true">+</div>':`<div class="repair-device-art" aria-hidden="true" style="--photo-x:${d.photo%3*50}%;--photo-y:${Math.floor(d.photo/3)*50}%"></div>`}<div class="repair-device-copy"><strong>${esc(d.name)}</strong><span>${esc(d.description)}</span></div><span class="repair-selected" aria-hidden="true">${category===d.name?'✓':'↗'}</span></button>`).join('');
}
export function modelPicker(state,rows,catalog){
 const q=state.modelSearch.trim().toLowerCase(),series=state.modelSeries||'';
 const models=modelChoices(state.category,rows,catalog).filter(m=>(!q||m.toLowerCase().includes(q))&&(state.category!=='iPhone'||!series||phoneFamily(m)===series));
 const families=state.category==='iPhone'?`<div class="repair-series" aria-label="Серія iPhone">${[{key:'',label:'Усі'},...phoneFamilies,{key:'other',label:'Інші'}].map(f=>`<button class="series-chip" type="button" data-repair-series="${esc(f.key)}" aria-pressed="${series===f.key}">${esc(f.label)}</button>`).join('')}</div>`:'';
 return families+`<div class="repair-model-count">${models.length} моделей</div><div class="repair-model-grid">${models.map(model=>`<button class="model-option" data-repair-model="${esc(model)}" type="button" aria-pressed="${state.model===model}"><span class="model-mini-icon" data-kind="${esc(state.category)}" aria-hidden="true"></span><span class="model-name">${esc(model)}</span><span class="model-check" aria-hidden="true">${state.model===model?'✓':'↗'}</span></button>`).join('')}<button type="button" class="model-option custom-model" data-repair-custom aria-pressed="${state.custom}"><span>Інша модель</span><span aria-hidden="true">+</span></button></div>${models.length?'':'<p class="empty-note">Не знайшли модель? Вкажіть її у зверненні.</p>'}`;
}
export function servicePrices(state,rows){
 const model=state.model;
 if(!model&&!state.custom)return '<div class="repair-empty-state"><h3>Оберіть модель пристрою</h3><p>Покажемо відповідний прайс та можливість звернутися за консультацією.</p></div>';
 const matching=rows.filter(r=>r.category===state.category&&r.model.trim().toLowerCase()===model.trim().toLowerCase());
 const shown=matching.filter(r=>(!state.group||r.group===state.group)&&(!state.priceSearch||[r.service,r.details,r.partType].join(' ').toLowerCase().includes(state.priceSearch.toLowerCase().trim())));
 if(!matching.length){
 const topics=consultationTopics[state.category]||consultationTopics['Інша техніка'];
 return `<div class="repair-empty-state"><h3>Уточніть вартість для ${esc(model||'вашого пристрою')}</h3><p>Прайс для цієї моделі ще не опубліковано. Оберіть тему для тестового звернення; можливість ремонту та ціну підтверджує магазин.</p></div><div class="repair-consult-grid">${topics.map(t=>`<button class="consult-card" type="button" data-request-topic="${esc(t)}"><span><strong>${esc(t)}</strong><small>Ціна за запитом</small></span><span aria-hidden="true">↗</span></button>`).join('')}</div>`;
 }
 const groups=repairGroups.filter(g=>matching.some(p=>p.group===g));
 return `<div class="repair-group-filter" aria-label="Види ремонту">${['',...groups].map(g=>`<button type="button" class="chip ${state.group===g?'active':''}" data-repair-group="${esc(g)}" aria-pressed="${state.group===g}">${esc(g||'Усі роботи')}</button>`).join('')}</div><p class="repair-result-count">Знайдено послуг: ${shown.length}</p>${publicPriceRows(shown)}`;
}
export function selectionSummary(choice){
 if(!choice)return '<p>Оберіть послугу зі списку або опишіть несправність.</p>';
 return `<div class="selected-repair-summary"><div><small>Вибране звернення</small><strong>${esc(choice.service||choice.model||'Консультація')}</strong><p>${esc(choice.model||'Інша модель')}</p></div><div><strong>${choice.priceMode?esc(repairPriceText(choice)):'За запитом'}</strong><button type="button" class="text-link repair-clear" data-clear-repair>Скасувати вибір</button></div></div>`;
}
