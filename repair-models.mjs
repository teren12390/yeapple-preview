// Independent model picker. The list is navigation, not a claim of service availability.
export const repairDevices=[
 {name:'iPhone',photo:0,description:'Смартфони'},
 {name:'Mac',photo:3,description:'MacBook та iMac'},
 {name:'iPad',photo:4,description:'Планшети'},
 {name:'Apple Watch',photo:5,description:'Розумні годинники'},
 {name:'AirPods',photo:6,description:'Навушники'},
 {name:'Аксесуари',photo:7,description:'Кабелі та інші аксесуари'},
 {name:'Інша техніка',photo:null,description:'Не знайшли пристрій?'}
];
export const repairGroups=['Діагностика','Дисплей та скло','Акумулятор','Корпус','Камера та звук','Живлення та заряджання','Програмне забезпечення','Інше'];
export const serviceStatuses=['Демо-звернення','Нове','Підтверджено','На діагностиці','Очікує погодження','У ремонті','Готово до видачі','Завершено','Скасовано'];
// Model names checked against Apple Support's model directory on 31 Dec 2026.
export const phoneFamilies=[
 {key:'duo',label:'Duo / Air',models:['iPhone Duo','iPhone Air']},
 {key:'18',label:'18',models:['iPhone 18 Pro Max','iPhone 18 Pro']},
 {key:'17',label:'17',models:['iPhone 17 Pro Max','iPhone 17 Pro','iPhone 17','iPhone 17e']},
 {key:'16',label:'16',models:['iPhone 16 Pro Max','iPhone 16 Pro','iPhone 16 Plus','iPhone 16','iPhone 16e']},
 ...[15,14].map(n=>({key:String(n),label:String(n),models:['Pro Max','Pro','Plus',''].map(x=>('iPhone '+n+' '+x).trim())})),
 ...[13,12].map(n=>({key:String(n),label:String(n),models:['Pro Max','Pro','','mini'].map(x=>('iPhone '+n+' '+x).trim())})),
 {key:'11',label:'11',models:['iPhone 11 Pro Max','iPhone 11 Pro','iPhone 11']},
 {key:'x',label:'X / XS / XR',models:['iPhone XS Max','iPhone XS','iPhone XR','iPhone X']},
 {key:'8',label:'8',models:['iPhone 8 Plus','iPhone 8']},
 {key:'7',label:'7',models:['iPhone 7 Plus','iPhone 7']},
 {key:'6',label:'6 / 6s',models:['iPhone 6s Plus','iPhone 6s','iPhone 6 Plus','iPhone 6']},
 {key:'se',label:'SE',models:['iPhone SE (2022)','iPhone SE (2020)','iPhone SE (2016)']}
];
const phones=phoneFamilies.flatMap(f=>f.models);
export function phoneFamily(model){
 const n=model.trim().toLowerCase();
 return phoneFamilies.find(f=>f.models.some(x=>x.toLowerCase()===n))?.key||'other';
}
export const modelDirectory={
 iPhone:phones,
 Mac:['MacBook Air 13″','MacBook Air 15″','MacBook Pro 13″','MacBook Pro 14″','MacBook Pro 16″','iMac','Mac mini','Mac Studio','Mac Pro'],
 iPad:['iPad Pro 13″','iPad Pro 12.9″','iPad Pro 11″','iPad Air 13″','iPad Air 11″','iPad Air 10.9″','iPad 10.9″','iPad 10.2″','iPad mini'],
 'Apple Watch':['Apple Watch Ultra 2','Apple Watch Ultra','Apple Watch Series 10','Apple Watch Series 9','Apple Watch Series 8','Apple Watch Series 7','Apple Watch Series 6','Apple Watch SE'],
 AirPods:['AirPods Pro 2','AirPods Pro','AirPods 4','AirPods 3','AirPods 2','AirPods Max'],
 'Аксесуари':['Зарядний пристрій','Кабель','Інший аксесуар'],
 'Інша техніка':[]
};
export function modelChoices(category,rows=[],catalog=[]){
 const found=new Map();
 for(const name of [...(modelDirectory[category]||[]),...rows.filter(r=>r.category===category).map(r=>r.model),...catalog.filter(r=>r.category===category).map(r=>r.name)]){
   if(typeof name==='string'&&name.trim())if(!found.has(name.trim().toLocaleLowerCase('uk-UA')))found.set(name.trim().toLocaleLowerCase('uk-UA'),name.trim());
 }
 return [...found.values()];
}
export function guessGroup(service){
 const s=String(service||'').toLowerCase();
 if(/діагност|огляд/.test(s))return repairGroups[0];
 if(/екран|диспле|скл[оа]|сенсор/.test(s))return repairGroups[1];
 if(/акумулятор|батаре|акб/.test(s))return repairGroups[2];
 if(/корпус|кришк/.test(s))return repairGroups[3];
 if(/камер|звук|динамік|мікрофон/.test(s))return repairGroups[4];
 if(/живлен|заряд|роз.єм/.test(s))return repairGroups[5];
 if(/програм|даних|оновлен|налаштуван/.test(s))return repairGroups[6];
 return repairGroups[7];
}
export const consultationTopics={
 iPhone: ['Діагностика','Дисплей та скло','Акумулятор','Корпус','Камера та звук','Живлення та заряджання','Програмне забезпечення'],
 Mac:['Діагностика','Дисплей та скло','Акумулятор','Живлення та заряджання','Програмне забезпечення','Інше'],
 iPad:['Діагностика','Дисплей та скло','Акумулятор','Корпус','Живлення та заряджання','Програмне забезпечення'],
 'Apple Watch':['Діагностика','Дисплей та скло','Акумулятор','Корпус','Інше'],
 AirPods:['Діагностика','Акумулятор','Камера та звук','Живлення та заряджання','Інше'],
 'Аксесуари':['Діагностика','Живлення та заряджання','Інше'],
 'Інша техніка':['Діагностика','Інше']
};
