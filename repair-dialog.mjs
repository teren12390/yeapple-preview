import {repairDevices,modelChoices,consultationTopics} from './repair-models.mjs';
import {devicePicker,modelPicker,servicePrices,esc} from './service-ui.mjs';

export const repairSteps=['Пристрій','Модель','Ремонт'];
export const freshRepairDraft=(choice=null)=>({
 step:1,category:choice?.category||'',model:choice?.model||'',custom:false,
 customEntry:false,modelSearch:'',modelSeries:'',group:'',priceSearch:''
});
export function pickRepairDevice(draft,category){
 if(!repairDevices.some(d=>d.name===category))return draft;
 return {...freshRepairDraft(),category,step:2};
}
export function pickRepairModel(draft,model,custom=false){
 const value=String(model??'').trim();
 if(draft.step!==2||!draft.category||value.length<2||value.length>100)return draft;
 return {...draft,step:3,model:value,custom,customEntry:false,group:'',priceSearch:''};
}
export function backRepairStep(draft){
 return {...draft,step:Math.max(1,draft.step-1),customEntry:false,group:'',priceSearch:''};
}
export const matchingRepairs=(draft,rows)=>rows.filter(r=>r.category===draft.category&&r.model.trim().toLowerCase()===draft.model.trim().toLowerCase());
export function getRepairChoice(draft,rows,{repairId,topic}){
 if(draft.step!==3||!draft.category||!draft.model)return null;
 const matching=matchingRepairs(draft,rows);
 if(repairId)return matching.find(row=>row.id===repairId)||null;
 const topics=consultationTopics[draft.category]||consultationTopics['Інша техніка'];
 return topics.includes(topic)&&!matching.length?{category:draft.category,model:draft.model,service:topic}:null;
}
export function repairDialogProgress(step){
 return repairSteps.map((label,i)=>`<li class="repair-dialog-step${step===i+1?' current':step>i+1?' complete':''}"${step===i+1?' aria-current="step"':''}><span aria-hidden="true">${step>i+1?'✓':i+1}</span><span>${label}</span></li>`).join('');
}
export function repairDialogTitle(draft){
 if(draft.step===1)return 'Оберіть пристрій';
 if(draft.step===2)return draft.customEntry?'Вкажіть модель':'Оберіть модель';
 return 'Оберіть вид ремонту';
}
export function repairDialogBody(draft,rows,catalog,status='ready'){
 if(draft.step===1)return `<div class="repair-device-grid repair-dialog-devices">${devicePicker(draft.category)}</div>`;
 if(draft.step===2){
  if(draft.customEntry||!modelChoices(draft.category,rows,catalog).length){
   return `<form class="stack-form repair-custom-entry" data-repair-custom-form><label for="repair-custom-name">Назва або модель пристрою</label><input id="repair-custom-name" class="field" name="model" required minlength="2" maxlength="100" autocomplete="off" value="${esc(draft.custom?draft.model:'')}" placeholder="Наприклад, iPhone 15 Pro"><button class="btn" type="submit">Далі до послуг ↗</button></form>`;
  }
  return `<label class="repair-search-label" for="repair-model-search">Пошук у категорії ${esc(draft.category)}<input class="field" type="search" id="repair-model-search" placeholder="Введіть назву моделі…" value="${esc(draft.modelSearch)}" autocomplete="off"></label><div id="repair-model-results">${modelPicker(draft,rows,catalog)}</div>`;
 }
 if(status==='loading')return '<p class="repair-dialog-message" role="status">Завантажуємо актуальний прайс…</p>';
 if(status==='error')return '<div class="notice" role="status">Не вдалося завантажити прайс. Перевірте підключення та спробуйте ще раз.</div><button class="btn secondary" type="button" data-repair-retry>Оновити прайс</button>';
 const matching=matchingRepairs(draft,rows);
 return `<div class="repair-dialog-selected-model"><strong>${esc(draft.model)}</strong><span>${esc(draft.category)}</span></div><label class="repair-search-label" id="repair-work-search-wrap"${matching.length?'':' hidden'} for="repair-work-search">Знайти послугу<input class="field" id="repair-work-search" type="search" placeholder="Наприклад, акумулятор" value="${esc(draft.priceSearch)}" autocomplete="off"></label><div id="repair-results" aria-live="polite">${servicePrices(draft,rows)}</div>`;
}
