export const deliveryMethods={pickup:'Самовивіз у Кропивницькому',branch:'Нова пошта · відділення (демо)'};
export const paymentMethods={receipt:'Під час отримання (демо)',online:'Онлайн-оплата (демо, без картки)'};
export const orderStages={
 legacy:'Архів · старе демо-замовлення',
 new:'Нове',
 awaiting:'Очікує оплати',
 paid:'Оплачено (тест)',
 packing:'Комплектується',
 ready:'Готове до видачі',
 shipped:'Відправлено (тест)',
 completed:'Виконано',
 cancelled:'Скасовано'
};
export function nextStages(order){
 const stage=order.stage||'legacy';
 if(stage==='legacy'||stage==='completed'||stage==='cancelled')return [];
 if(stage==='new')return order.payment_method==='online'?['awaiting','paid','cancelled']:['packing','cancelled'];
 if(stage==='awaiting')return ['paid','cancelled'];
 if(stage==='paid')return ['packing','cancelled'];
 if(stage==='packing')return [order.delivery_method==='pickup'?'ready':'shipped','cancelled'];
 if(stage==='ready')return ['completed','cancelled'];
 if(stage==='shipped')return ['completed'];
 return [];
}
export const stageLabel=o=>orderStages[o.stage]||o.status||orderStages.legacy;
export const paymentLabel=o=>o.payment_state==='simulated_paid'?'Оплачено (тест)':o.payment_state==='simulated_refunded'?'Повернено (тест)':o.stage==='legacy'?'Не зафіксовано':'Не оплачено';
