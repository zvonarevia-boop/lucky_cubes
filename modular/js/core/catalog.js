"use strict";
// Изменяй очки и комбинации здесь. Для каждого комбо указаны нужные кубики.
const COMBOS = [
 {id:1,title:"Две единицы",pattern:"1 + 1",score:116,face:1,count:2},
 {id:2,title:"Две двойки",pattern:"2 + 2",score:231,face:2,count:2},
 {id:3,title:"Две тройки",pattern:"3 + 3",score:347,face:3,count:2},
 {id:4,title:"Две четвёрки",pattern:"4 + 4",score:462,face:4,count:2},
 {id:5,title:"Две пятёрки",pattern:"5 + 5",score:578,face:5,count:2},
 {id:6,title:"Две шестёрки",pattern:"6 + 6",score:693,face:6,count:2},
 {id:7,title:"Три двойки",pattern:"2 + 2 + 2",score:462,face:2,count:3},
 {id:8,title:"Три тройки",pattern:"3 + 3 + 3",score:578,face:3,count:3},
 {id:9,title:"Три четвёрки",pattern:"4 + 4 + 4",score:803,face:4,count:3},
 {id:10,title:"Три пятёрки",pattern:"5 + 5 + 5",score:919,face:5,count:3},
 {id:11,title:"Три шестёрки",pattern:"6 + 6 + 6",score:1034,face:6,count:3},
 {id:12,title:"Три единицы",pattern:"1 + 1 + 1",score:1150,face:1,count:3,super:true},
 {id:13,title:"Фулл-хаус",pattern:"Тройка + другая пара",score:1320,kind:"full-house",super:true},
 {id:14,title:"Три пары",pattern:"3 разные пары",score:1650,kind:"pairs",super:true},
 {id:15,title:"Каре",pattern:"4 одинаковых кубика",score:1980,count:4,super:true},
 {id:16,title:"Два трио",pattern:"2 группы по 3 одинаковых",score:2420,kind:"two-triples",super:true},
 {id:17,title:"Каре с парой",pattern:"4 одинаковых + другая пара",score:2750,kind:"four-pair",super:true},
 {id:18,title:"Пять одинаковых",pattern:"5 одинаковых кубиков",score:3520,count:5,super:true},
 {id:19,title:"Шесть одинаковых",pattern:"6 одинаковых кубиков",score:5500,count:6,super:true},
 {id:20,title:"Шесть единиц",pattern:"1 + 1 + 1 + 1 + 1 + 1",score:7700,face:1,count:6,super:true}
];
const BADGES = [
 {id:"dice",title:"Кубик",price:0},
 {id:"spark",title:"Молния",price:1000},
 {id:"gem",title:"Алмаз",price:1200},
 {id:"crown",title:"Корона",price:1800},
 {id:"dragon",title:"Дракон",price:2600},
 {id:"star",title:"Звезда",price:1300},
 {id:"flame",title:"Пламя",price:1500},
 {id:"moon",title:"Луна",price:1100},
 {id:"comet",title:"Комета",price:2100},
 {id:"shield",title:"Щит",price:1700},
 {id:"skull",title:"Череп",price:2400},
 {id:"phoenix",title:"Феникс",price:3500},
 {id:"planet",title:"Планета",price:5000},
 {id:"constellation",title:"Созвездие",price:7500},
 {id:"titan",title:"Титан",price:12000},
 {id:"legend",title:"Легенда",price:20000}
];
const PREMIUM_COMBOS = [
 {id:13,price:1980},{id:14,price:2530},{id:15,price:2860},{id:16,price:3630},
 {id:17,price:3850},{id:18,price:4840},{id:19,price:6270},{id:20,price:7810}
];
const PREMIUM_PRICES = new Map(PREMIUM_COMBOS.map(item=>[item.id,item.price]));
const THEME_SHOP=[{id:"black",title:"Чёрная тема",price:3000},{id:"neon",title:"Неоновая тема",price:5000},{id:"vip",title:"VIP-тема",price:10000}];
const FRAMES=[{id:"basic",title:"Обычная рамка",price:0},{id:"gold",title:"Золотая рамка",price:2000},{id:"blue",title:"Синяя рамка",price:2000},{id:"neon",title:"Неоновая рамка",price:2000}];
const ABILITIES=[
 {id:"gentle-reroll",title:"Искра удачи",price:3000,detail:"Перебрось один случайный кубик. Выбора кубика нет."},
 {id:"small-bonus",title:"Малый бонус +100",price:5000,detail:"Добавь 100 очков к одному выбранному комбо."},
 {id:"reroll-one",title:"Переброс кубика",price:4000,detail:"Выбери один кубик и брось его снова."},
 {id:"replace",title:"Замена числа",price:6000,detail:"Выбери кубик и поставь нужное число."},
 {id:"extra-roll",title:"Ещё один бросок",price:9000,detail:"Перебрось все шесть кубиков в этом ходу."},
 {id:"bonus",title:"Бонус +1000",price:12000,detail:"Добавь 1000 очков к одному выбранному комбо."},
 {id:"double",title:"Удача ×2",price:16000,detail:"Удвой очки одного выбранного комбо."}
];
const DICE_SKINS=[
 {id:"amber",title:"Янтарь",price:1000,top:"#fff1c7",side:"#d99b42",pip:"#704118"},
 {id:"ocean",title:"Океан",price:1400,top:"#bcebf7",side:"#448db4",pip:"#163a66"},
 {id:"rose",title:"Роза",price:1800,top:"#ffdaed",side:"#d26d9e",pip:"#7a2957"},
 {id:"forest",title:"Лес",price:2200,top:"#d6f1c0",side:"#4f9568",pip:"#204737"},
 {id:"frost",title:"Иней",price:2700,top:"#f0fcff",side:"#93c4e6",pip:"#275d83"},
 {id:"ruby",title:"Рубин",price:3300,top:"#ffc4b7",side:"#bd404c",pip:"#601d35"},
 {id:"violet",title:"Аметист",price:4200,top:"#e9d8ff",side:"#8058b6",pip:"#3d276c"},
 {id:"obsidian",title:"Обсидиан",price:5500,top:"#4d5061",side:"#171925",pip:"#e7e5ff"},
 {id:"galaxy",title:"Галактика",price:7500,top:"#7573b9",side:"#26205f",pip:"#e0dbff"},
 {id:"royal",title:"Королевское золото",price:10000,top:"#fff0ae",side:"#b6772f",pip:"#683d16"}
];
