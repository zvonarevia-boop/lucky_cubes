"use strict";
const $ = id => document.getElementById(id);
const game = new DiceGame();
const format = value => new Intl.NumberFormat("ru-RU").format(value);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const PAGE_VIEWS=new Set(["game","guess","shop","achievements"]);
function showPage(view,{scroll=true}={}){
 if(!PAGE_VIEWS.has(view))return;
 const changing=document.body.dataset.view!==view;
 if(changing){
  document.querySelector(".page-glint")?.remove();
  if(!reducedMotion.matches){
   const glint=document.createElement("span");glint.className="page-glint";glint.setAttribute("aria-hidden","true");document.body.append(glint);
   glint.addEventListener("animationend",()=>glint.remove(),{once:true});setTimeout(()=>glint.remove(),3400);
  }
 }
 document.body.dataset.view=view;
 if(view==="guess")renderGuess();
 document.querySelectorAll(".page-tab").forEach(button=>{
  if(button.dataset.page===view)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
 });
 if(changing && view==="shop")requestAnimationFrame(()=>sizeSkinPreview());
 if(scroll)window.scrollTo({top:0,behavior:"instant"});
}
document.querySelectorAll(".page-tab").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.page)));
document.querySelector(".shop-link").addEventListener("click",event=>{event.preventDefault();showPage("shop");});
let brandWinkTimer=null,brandFaceTimer=null;
$("brand-btn").addEventListener("click",()=>{
 showPage("game");const logo=$("brand-btn"),die=$("brand-die"),last=Number(die.dataset.value);
 logo.classList.remove("wink","toss");void logo.offsetWidth;logo.classList.add("wink","toss");
 clearTimeout(brandFaceTimer);brandFaceTimer=setTimeout(()=>{die.dataset.value=String(1+(last+Math.floor(Math.random()*5))%6);},reducedMotion.matches?0:410);
 clearTimeout(brandWinkTimer);brandWinkTimer=setTimeout(()=>logo.classList.remove("wink","toss"),970);
});
let selectedId = null, generation = 0, bestScore = 0, newRecord = false;
let activeAnimations = [];
let resultSaved = false, finishCelebrated = false, resultDismissed = false;
let resultStorage;
try {resultStorage=window.localStorage;} catch {}
const archive=new ResultsArchive(resultStorage);
const wallet=new GameWallet(resultStorage);
game.unlockedCombos=new Set(wallet.profile.combos);
const PREF_KEY="lucky-cubes.settings.v1";
const LANGUAGES=["ru","en","zh","tt","pl","es","fr","de","it","pt","tr","ja","ko","ar","hi"];
let prefs={language:"ru"};
try{const saved=JSON.parse(localStorage.getItem(PREF_KEY)||"null");if(saved&&typeof saved==="object")prefs={language:LANGUAGES.includes(saved.language)?saved.language:"ru"};}catch{}
const UI_LINES=[
 ["Правила","Rules","规则","Кагыйдәләр","Zasady"],["Настройки","Settings","设置","Көйләүләр","Ustawienia"],["Новая игра","New game","新游戏","Яңа уен","Nowa gra"],
 ["Маленькая игра. Большая удача.","Small game. Big luck.","小游戏，大好运。","Кечкенә уен. Зур уңыш.","Mała gra. Wielkie szczęście."],
 ["Бросай кубики.","Roll the dice.","掷骰子。","Шакмакларны ыргыт.","Rzucaj kostkami."],["Лови","Catch a","抓住","Тот","Łap"],["комбо.","combo.","组合。","комбоны.","kombinację."],["Лови комбо.","Catch a combo.","抓住组合。","Комбо тот.","Łap kombinacje."],
 ["Шесть кубиков, немного удачи и твой лучший счёт.","Six dice, a little luck, and your best score.","六颗骰子，一点好运，冲击最高分。","Алты шакмак, бераз уңыш һәм иң яхшы нәтиҗә.","Sześć kostek, trochę szczęścia i twój rekord."],
 ["Длина партии","Game length","回合数","Уен озынлыгы","Długość gry"],["5 ходов · $3 500","5 turns · $3,500","5 回合 · $3,500","5 йөреш · $3 500","5 tur · $3 500"],["10 ходов · $7 000","10 turns · $7,000","10 回合 · $7,000","10 йөреш · $7 000","10 tur · $7 000"],["15 ходов · $10 000","15 turns · $10,000","15 回合 · $10,000","15 йөреш · $10 000","15 tur · $10 000"],
 ["ТВОЙ ПРОФИЛЬ","YOUR PROFILE","个人资料","СИНЕҢ ПРОФИЛЕҢ","TWÓJ PROFIL"],["Ник","Name","昵称","Исем","Nick"],["Сохранить","Save","保存","Сакларга","Zapisz"],["Магазин ↗","Shop ↗","商店 ↗","Кибет ↗","Sklep ↗"],
 ["Баланс всех игр","Total balance","总余额","Гомуми баланс","Saldo ogólne"],["Банк текущей серии","Series bank","当前连胜奖金","Серия банкы","Pula serii"],["Игровые деньги · баланс сохраняется","Game money · balance is saved","游戏币 · 余额已保存","Уен акчасы · баланс саклана","Waluta gry · saldo zapisane"],
 ["СЧЁТ ПАРТИИ","GAME SCORE","本局得分","УЕН ОЧКОЛАРЫ","WYNIK GRY"],["ТЕКУЩИЙ ХОД","CURRENT TURN","当前回合","ХӘЗЕРГЕ ЙӨРЕШ","BIEŻĄCA TURA"],["РЕКОРД","BEST SCORE","最高纪录","РЕКОРД","REKORD"],
 ["Твой игровой стол","Your game table","你的游戏桌","Синең уен өстәлең","Twój stół gry"],["В ожидании удачи","Waiting for luck","等待好运","Уңыш көтәбез","Czekamy na szczęście"],["Ну что, испытаем удачу?","Ready to try your luck?","准备好试试运气了吗？","Уңышны сынап карыйбызмы?","Spróbujemy szczęścia?"],
 ["Брось все шесть кубиков и найди своё комбо.","Roll all six dice and find your combo.","掷出六颗骰子，寻找组合。","Алты шакмакны ыргыт һәм комбо тап.","Rzuć sześcioma kostkami i znajdź kombinację."],
 ["Начать за $3 500","Start for $3,500","支付 $3,500 开始","$3 500 түләп башларга","Zacznij za $3 500"],["Бросить кубики","Roll dice","掷骰子","Шакмакларны ыргыт","Rzuć kostkami"],["Забрать очки","Claim points","领取分数","Очколарны алырга","Zbierz punkty"],
 ["Стоп · завершить партию","Stop · end game","停止 · 结束游戏","Тукта · уенны тәмамла","Stop · zakończ grę"],["Сыграть ещё","Play again","再玩一次","Тагын уйна","Zagraj ponownie"],["Итоги","Results","结果","Нәтиҗәләр","Wyniki"],
 ["Номер комбо","Combo number","组合编号","Комбо номеры","Numer kombinacji"],["Способности","Abilities","能力","Сәләтләр","Umiejętności"],["История партии","Game history","本局记录","Уен тарихы","Historia gry"],["Здесь появятся твои комбо и очки.","Your combos and points will appear here.","你的组合与分数将显示在这里。","Комболар һәм очколар монда күренәчәк.","Tu pojawią się kombinacje i punkty."],
 ["Карта комбо","Combo chart","组合表","Комбо картасы","Tabela kombinacji"],["Комбинация","Combination","组合","Комбинация","Kombinacja"],["Очки","Points","分数","Очколар","Punkty"],["Обычные комбо","Standard combos","普通组合","Гади комболар","Zwykłe kombinacje"],["Редкие · ещё в магазине","Rare · in the shop","稀有 · 商店待购","Сирәк · кибеттә","Rzadkie · w sklepie"],["Редкие · уже куплены","Rare · owned","稀有 · 已购买","Сирәк · сатып алынган","Rzadkie · kupione"],
 ["Магазин","Shop","商店","Кибет","Sklep"],["Значки для ника","Name badges","昵称徽章","Исем билгеләре","Odznaki nicku"],["Рамки для ника","Name frames","昵称边框","Исем кысалары","Ramki nicku"],["Скины кубиков","Dice skins","骰子皮肤","Шакмак тышлыклары","Skórki kostek"],["Редкие комбо","Rare combos","稀有组合","Сирәк комболар","Rzadkie kombinacje"],["Способности · заряды","Abilities · charges","能力 · 次数","Сәләтләр · зарядлар","Umiejętności · ładunki"],["Купить","Buy","购买","Сатып алырга","Kup"],["Купить заряд","Buy charge","购买一次","Заряд алырга","Kup ładunek"],["Куплено","Owned","已购买","Сатып алынган","Kupione"],["Надеть","Equip","装备","Кияргә","Załóż"],["Надет","Equipped","已装备","Киелгән","Założona"],["Открыто","Unlocked","已解锁","Ачык","Odblokowane"],
 ["🎲 Игра","🎲 Game","🎲 游戏","🎲 Уен","🎲 Gra"],["🛍 Магазин","🛍 Shop","🛍 商店","🛍 Кибет","🛍 Sklep"],["🏆 Достижения","🏆 Achievements","🏆 成就","🏆 Казанышлар","🏆 Osiągnięcia"],["Разделы игры","Game sections","游戏分区","Уен бүлекләре","Sekcje gry"],["Lucky Cubes — открыть игру","Lucky Cubes — open game","Lucky Cubes — 打开游戏","Lucky Cubes — уенны ачу","Lucky Cubes — otwórz grę"],
 ["Зал достижений","Achievements","成就大厅","Казанышлар","Osiągnięcia"],["История результатов","Result history","成绩记录","Нәтиҗәләр тарихы","Historia wyników"],["Твои прошлые победы","Your past victories","过往胜利","Элекке җиңүләрең","Twoje poprzednie zwycięstwa"],
 ["Топ игроков","Player leaderboard","玩家排行榜","Уенчылар топы","Ranking graczy"],["По балансу","By balance","按余额","Баланс буенча","Według salda"],["Рейтинг сохранённых ников в этом браузере по последнему балансу.","Saved names on this browser, ranked by their last balance.","此浏览器中保存的昵称按最近余额排名。","Бу браузерда сакланган исемнәр соңгы баланс буенча тезелгән.","Nicki zapisane w tej przeglądarce według ostatniego salda."],["Ты","You","你","Син","Ty"],
 ["Пауза","Paused","暂停","Тәнәфес","Pauza"],["Продолжить","Continue","继续","Дәвам итәргә","Kontynuuj"],["Сохранить игру","Save game","保存游戏","Уенны сакларга","Zapisz grę"],["Игра сохранена.","Game saved.","游戏已保存。","Уен сакланды.","Gra zapisana."],
 ["Язык игры","Game language","游戏语言","Уен теле","Język gry"],["Готово","Done","完成","Әзер","Gotowe"],
 ["ПОДАРОК НОВОМУ ИГРОКУ","WELCOME GIFT","新玩家礼物","ЯҢА УЕНЧЫГА БҮЛӘК","PREZENT POWITALNY"],["Открой кубический сундук","Open the dice chest","打开骰子宝箱","Шакмак сандыгын ач","Otwórz skrzynię kostki"],["Нажми на сундук пять раз и получи $5 000 для первой партии.","Tap the chest five times to receive $5,000.","点击宝箱五次，领取 $5,000。","$5 000 алу өчен сандыкка биш тапкыр бас.","Dotknij skrzyni pięć razy, aby otrzymać $5 000."],
 ["Две единицы","Two ones","两个一点","Ике берле","Dwie jedynki"],["Две двойки","Two twos","两个二点","Ике икеле","Dwie dwójki"],["Две тройки","Two threes","两个三点","Ике өчле","Dwie trójki"],["Две четвёрки","Two fours","两个四点","Ике дүртле","Dwie czwórki"],["Две пятёрки","Two fives","两个五点","Ике бишле","Dwie piątki"],["Две шестёрки","Two sixes","两个六点","Ике алтылы","Dwie szóstki"],
 ["Три двойки","Three twos","三个二点","Өч икеле","Trzy dwójki"],["Три тройки","Three threes","三个三点","Өч өчле","Trzy trójki"],["Три четвёрки","Three fours","三个四点","Өч дүртле","Trzy czwórki"],["Три пятёрки","Three fives","三个五点","Өч бишле","Trzy piątki"],["Три шестёрки","Three sixes","三个六点","Өч алтылы","Trzy szóstki"],["Три единицы","Three ones","三个一点","Өч берле","Trzy jedynki"],
 ["Фулл-хаус","Full house","葫芦","Фулл-хаус","Full house"],["Три пары","Three pairs","三对","Өч пар","Trzy pary"],["Каре","Four of a kind","四同号","Дүртәү бертөрле","Kareta"],["Два трио","Two triples","两个三同号","Ике трио","Dwie trójki"],["Каре с парой","Four plus pair","四同号加一对","Дүртәү һәм пар","Kareta z parą"],["Пять одинаковых","Five of a kind","五同号","Биш бертөрле","Pięć jednakowych"],["Шесть одинаковых","Six of a kind","六同号","Алты бертөрле","Sześć jednakowych"],["Шесть единиц","Six ones","六个一点","Алты берле","Sześć jedynek"],
 ["Обычная рамка","Basic frame","普通边框","Гади кыса","Zwykła ramka"],["Золотая рамка","Gold frame","金色边框","Алтын кыса","Złota ramka"],["Синяя рамка","Blue frame","蓝色边框","Зәңгәр кыса","Niebieska ramka"],["Неоновая рамка","Neon frame","霓虹边框","Неон кыса","Neonowa ramka"],["Классика","Classic","经典","Классика","Klasyczna"],["Океан","Ocean","海洋","Океан","Ocean"],["Галактика","Galaxy","银河","Галактика","Galaktyka"],
 ["ПРОСМОТР СКИНА","SKIN PREVIEW","皮肤预览","ТЫШЛЫКНЫ КАРАУ","PODGLĄD SKÓRKI"],["Выбери кубик ниже, затем нажми на него здесь, чтобы увидеть анимацию.","Choose a die below, then tap it here to see its animation.","选择下方的骰子，然后点击这里查看动画。","Аста шакмакны сайла, аннары монда басып анимацияне кара.","Wybierz kostkę poniżej, a potem kliknij ją tutaj, aby zobaczyć animację."],["Запустить анимацию скина","Play skin animation","播放皮肤动画","Тышлык анимациясен күрсәтергә","Odtwórz animację skórki"],["Посмотреть скин","Preview skin","预览皮肤","Тышлыкны карарга","Zobacz skórkę"],
 ["Как играть","How to play","玩法","Ничек уйнарга","Jak grać"],["Понятно, играем!","Got it, let's play!","明白了，开始吧！","Аңладым, уйныйбыз!","Rozumiem, gramy!"],["Начать заново?","Start over?","重新开始？","Яңадан башларгамы?","Zacząć od nowa?"],["Продолжить эту партию","Continue this game","继续本局","Бу уенны дәвам итәргә","Kontynuuj grę"],
 ["Вывести","Withdraw","提取","Чыгарырга","Wypłać"],["Играть ещё · рискнуть","Play again · risk it","再玩一次 · 冒险","Тагын уйна · тәвәккәллә","Zagraj dalej · zaryzykuj"],["Посмотреть историю","View history","查看记录","Тарихны карарга","Zobacz historię"],["Хорошая партия!","Great game!","精彩一局！","Яхшы уен!","Świetna gra!"],
 ["Все кубики брошены","All dice rolled","所有骰子已掷出","Бар шакмак ыргытылды","Wszystkie kostki rzucone"],["ТВОЙ ИТОГОВЫЙ СЧЁТ","YOUR FINAL SCORE","最终得分","СИНЕҢ НӘТИҖӘҢ","TWÓJ WYNIK"],["Можно вывести","Available to withdraw","可提取","Чыгарырга мөмкин","Do wypłaty"],
 ["Комбо есть. Выбор за тобой!","Combo found. Your choice!","组合出现了！由你选择。","Комбо бар. Сайлау синдә!","Jest kombinacja. Wybieraj!"],["Лови момент…","Here we go…","开始掷骰…","Мизгелне тот…","Rzucamy…"],["Партия восстановлена","Game restored","游戏已恢复","Уен торгызылды","Gra przywrócona"],["Партия остановлена","Game stopped","游戏已停止","Уен туктатылды","Gra zatrzymana"],
 ["Недостаточно денег","Not enough money","余额不足","Акча җитми","Za mało pieniędzy"],["Следующий ход","Next turn","下一回合","Киләсе йөреш","Następna tura"],["Выбери комбо","Choose a combo","选择组合","Комбо сайла","Wybierz kombinację"],["Ход завершён","Turn complete","回合结束","Йөреш тәмам","Tura zakończona"],["Разнобой","No combo","没有组合","Комбо юк","Brak kombinacji"],["Партия завершена","Game complete","本局结束","Уен тәмам","Gra zakończona"],
 ["Текущая партия сохраняется автоматически в этом браузере.","Your game saves automatically in this browser.","游戏会自动保存在此浏览器中。","Уен бу браузерда автоматик саклана.","Gra zapisuje się automatycznie w tej przeglądarce."],
 ["Выбранный язык сохраняется в этом браузере.","Your language choice is saved in this browser.","语言选择保存在此浏览器中。","Сайланган тел бу браузерда саклана.","Wybrany język zostaje zapisany w tej przeglądarce."],
 ["Искра удачи","Lucky spark","幸运火花","Уңыш очкыны","Iskra szczęścia"],["Малый бонус +100","Small bonus +100","小奖励 +100","Кечкенә бонус +100","Mały bonus +100"],["Переброс кубика","Reroll one die","重掷一颗骰子","Бер шакмакны яңадан ыргыту","Przerzut jednej kostki"],["Замена числа","Change a face","更改点数","Санны алыштыру","Zmień liczbę"],["Ещё один бросок","Extra roll","额外掷骰","Өстәмә ыргыту","Dodatkowy rzut"],["Бонус +1000","Bonus +1000","奖励 +1000","Бонус +1000","Bonus +1000"],["Удача ×2","Luck ×2","幸运 ×2","Уңыш ×2","Szczęście ×2"],
 ["Снять золотую рамку","Remove gold frame","卸下金色边框","Алтын кысаны салырга","Zdejmij złotą ramkę"],["Надеть золотую рамку","Equip gold frame","装备金色边框","Алтын кысаны кияргә","Załóż złotą ramkę"],["Бесплатно","Free","免费","Бушлай","Bezpłatnie"],["Значок возле ника","Badge beside your name","昵称旁的徽章","Исем янындагы билге","Odznaka obok nicku"],["Облик всех шести кубиков","Look for all six dice","全部六颗骰子的外观","Алты шакмак өчен тышлык","Wygląd sześciu kostek"],
 ["Янтарь","Amber","琥珀","Гәрәбә","Bursztyn"],["Роза","Rose","玫瑰","Роза","Róża"],["Лес","Forest","森林","Урман","Las"],["Иней","Frost","冰霜","Бәс","Szron"],["Рубин","Ruby","红宝石","Якут","Rubin"],["Аметист","Amethyst","紫水晶","Аметист","Ametyst"],["Обсидиан","Obsidian","黑曜石","Обсидиан","Obsydian"],["Королевское золото","Royal gold","皇家黄金","Патша алтыны","Królewskie złoto"],
 ["Кубик","Die","骰子","Шакмак","Kostka"],["Молния","Lightning","闪电","Яшен","Błyskawica"],["Алмаз","Diamond","钻石","Алмаз","Diament"],["Корона","Crown","王冠","Таҗ","Korona"],["Дракон","Dragon","龙","Аждаһа","Smok"],["Звезда","Star","星星","Йолдыз","Gwiazda"],["Пламя","Flame","火焰","Ялкын","Płomień"],["Луна","Moon","月亮","Ай","Księżyc"],["Комета","Comet","彗星","Комета","Kometa"],["Щит","Shield","盾牌","Калкан","Tarcza"],["Череп","Skull","骷髅","Баш сөяге","Czaszka"],["Феникс","Phoenix","凤凰","Феникс","Feniks"],["Планета","Planet","行星","Планета","Planeta"],["Созвездие","Constellation","星座","Йолдызлык","Gwiazdozbiór"],["Титан","Titan","泰坦","Титан","Tytan"],["Легенда","Legend","传奇","Риваять","Legenda"],
 ["Перебрось один случайный кубик. Выбора кубика нет.","Reroll one random die.","随机重掷一颗骰子。","Очраклы бер шакмакны яңадан ыргыт.","Przerzuć jedną losową kostkę."],["Добавь 100 очков к одному выбранному комбо.","Add 100 points to one combo.","为一个组合增加 100 分。","Бер комбо өчен 100 очко өстә.","Dodaj 100 punktów do kombinacji."],["Выбери один кубик и брось его снова.","Choose a die to reroll.","选择一颗骰子重掷。","Бер шакмакны сайлап яңадан ыргыт.","Wybierz kostkę do przerzutu."],["Выбери кубик и поставь нужное число.","Choose a die and set its face.","选择骰子并设定点数。","Шакмакны сайлап санын үзгәрт.","Wybierz kostkę i ustaw liczbę."],["Перебрось все шесть кубиков в этом ходу.","Reroll all six dice this turn.","本回合重掷全部六颗骰子。","Бу йөрештә алты шакмакны яңадан ыргыт.","Przerzuć wszystkie sześć kostek."],["Добавь 1000 очков к одному выбранному комбо.","Add 1,000 points to one combo.","为一个组合增加 1000 分。","Бер комбо өчен 1000 очко өстә.","Dodaj 1000 punktów do kombinacji."],["Удвой очки одного выбранного комбо.","Double one combo's points.","将一个组合的分数翻倍。","Бер комбо очколарын ике тапкыр арттыр.","Podwój punkty jednej kombinacji."],
 ["Пять тысяч в подарок!","Five thousand as a gift!","赠送五千！","Биш мең бүләк!","Pięć tysięcy w prezencie!"],
 ["Сундук открыт! $5 000 летят в общий баланс.","The chest is open! $5,000 is flying to your balance.","宝箱已打开！$5,000 正飞向总余额。","Сандык ачылды! $5 000 гомуми баланска оча.","Skrzynia otwarta! $5 000 leci do salda."],
 ["$5 000 получены! Можно начинать первую партию.","$5,000 received! Your first game awaits.","已领取 $5,000！可以开始第一局了。","$5 000 алынды! Беренче уенны башларга була.","Otrzymano $5 000! Możesz zacząć grę."],
 ["ШЕСТЬ КУБИКОВ. ОДИН ШАНС.","SIX DICE. ONE CHANCE.","六颗骰子，一次机会。","АЛТЫ ШАКМАК. БЕР МӨМКИНЛЕК.","SZEŚĆ KOSTEK. JEDNA SZANSA."],["КОГДА УДАЧА ВСТРЕЧАЕТСЯ С КУБИКАМИ","WHERE LUCK MEETS DICE","当好运遇上骰子","УҢЫШ ШАКМАКЛАР БЕЛӘН ОЧРАШКАНДА","GDY SZCZĘŚCIE SPOTYKA KOSTKI"],["Бросай. Собирай. Побеждай.","Roll. Collect. Win.","掷骰。收集。获胜。","Ыргыт. Җый. Җиң.","Rzucaj. Zbieraj. Wygrywaj."],["Пропустить вступление","Skip intro","跳过开场","Керешне үткәреп җибәр","Pomiń wstęp"],
 ["Тема","Theme","主题","Тема","Motyw"],["Светлая · бесплатно","Light · free","浅色 · 免费","Якты · бушлай","Jasny · bezpłatny"],["Тёмная · бесплатно","Dark · free","深色 · 免费","Караңгы · бушлай","Ciemny · bezpłatny"],["Неон · $5 000","Neon · $5,000","霓虹 · $5,000","Неон · $5 000","Neon · $5 000"],["Чёрная · $3 000","Black · $3,000","黑色 · $3,000","Кара · $3 000","Czarny · $3 000"],["VIP · $10 000","VIP · $10,000","VIP · $10,000","VIP · $10 000","VIP · $10 000"],["Купить тему","Buy theme","购买主题","Теманы алырга","Kup motyw"],
 ["Всё только начинается","Just getting started","一切才刚开始","Барысы да башлана","Dopiero zaczynamy"],["Вход: $3 500","Entry: $3,500","入场费：$3,500","Керү: $3 500","Wstęp: $3 500"],["Выигрыш поступает в общий баланс только после вывода.","Winnings reach your balance only after withdrawal.","奖金仅在提取后进入总余额。","Отыш гомуми баланска чыгарганнан соң гына керә.","Wygrane trafiają na saldo dopiero po wypłacie."],["Каждый бросок — новая возможность","Every roll is a new chance","每次掷骰都是新机会","Һәр ыргыту — яңа мөмкинлек","Każdy rzut to nowa szansa"],
 ["Новое число","New face","新点数","Яңа сан","Nowa liczba"],["Отмена","Cancel","取消","Кире кагу","Anuluj"],["Применить","Apply","使用","Кулланырга","Użyj"],["Пробел","Space","空格键","Бушлык","Spacja"],["Партия сохраняется автоматически в этом браузере.","Game saves automatically in this browser.","游戏自动保存在此浏览器中。","Уен бу браузерда автоматик саклана.","Gra zapisuje się automatycznie w tej przeglądarce."],
 ["После броска доступные комбо подсветятся.","Available combos light up after a roll.","掷骰后可选组合会高亮显示。","Ыргыткач мөмкин комболар яктыртыла.","Po rzucie dostępne kombinacje zostaną podświetlone."],["За ход можно забрать только","You may claim only","每回合只能领取","Һәр йөрештә бары тик","W każdej turze możesz wybrać tylko"],["одно комбо","one combo","一个组合","бер комбо","jedną kombinację"],["Баланс:","Balance:","余额：","Баланс:","Saldo:"],
 ["Собери свой стиль и свою удачу","Build your style and your luck","打造你的风格与好运","Үз стилеңне һәм уңышыңны җый","Zbuduj swój styl i szczęście"],["15 платных значков от $1 000 до $20 000. Кубик доступен бесплатно.","15 paid badges from $1,000 to $20,000. The basic die is free.","15 枚付费徽章，价格 $1,000 至 $20,000。基础骰子免费。","15 түләүле билге $1 000 нән $20 000 гә кадәр. Гади шакмак бушлай.","15 płatnych odznak od $1 000 do $20 000. Podstawowa kostka jest darmowa."],
 ["Золотая, синяя и неоновая рамки — по $2 000. Обычная рамка бесплатна.","Gold, blue, and neon frames cost $2,000 each. The basic frame is free.","金色、蓝色和霓虹边框各售价 $2,000。普通边框免费。","Алтын, зәңгәр һәм неон кысалар һәркайсы $2 000 тора. Гади кыса бушлай.","Złota, niebieska i neonowa ramka kosztują po $2 000. Zwykła ramka jest darmowa."],["Оформление ника в профиле","Style your profile name","装饰个人资料昵称","Профиль исемен бизәү","Wygląd nicku w profilu"],["Десять платных обликов от $1 000 до $10 000. Классические кубики бесплатны; скины не меняют результат броска.","Ten skins from $1,000 to $10,000. Classic dice are free; skins do not change results.","十款皮肤价格 $1,000 至 $10,000。经典骰子免费；皮肤不改变结果。","Ун тышлык $1 000 нән $10 000 гә кадәр. Классик шакмаклар бушлай; тышлык нәтиҗәне үзгәртми.","Dziesięć skórek od $1 000 do $10 000. Klasyczne kostki są darmowe i nie zmieniają wyniku."],
 ["Открытое комбо доступно в каждой следующей партии. Если оно уже выпало, его можно выбрать сразу после покупки.","Unlocked combos stay available. If one already rolled, you can choose it right after purchase.","已解锁的组合永久可用。如果本回合已掷出，购买后即可选择。","Ачылган комбо киләсе уеннарда да бар. Хәзер төшкән булса, сатып алгач сайларга мөмкин.","Odblokowane kombinacje zostają na stałe. Jeśli już wypadły, możesz je wybrać po zakupie."],
 ["Две начальные способности за $3 000 и $5 000, ещё пять усилений от $4 000 до $16 000. Применяй после броска до выбора комбо.","Two starter abilities cost $3,000 and $5,000; five more cost $4,000–$16,000. Use them after rolling.","两项初级能力分别售价 $3,000 和 $5,000；另有五项售价 $4,000 至 $16,000。掷骰后使用。","Ике башлангыч сәләт $3 000 һәм $5 000 тора; тагын бишесе $4 000–$16 000. Ыргытудан соң куллан.","Dwie umiejętności startowe kosztują $3 000 i $5 000; pięć kolejnych $4 000–$16 000. Użyj po rzucie."],
 ["Купленные заряды расходуются при применении. Удвоение и бонус работают на следующем выбранном комбо.","Charges are consumed on use. Bonuses and doubling affect your next chosen combo.","使用能力会消耗次数。加分与翻倍作用于下一个所选组合。","Зарядлар кулланганда тотыла. Бонус һәм икеләтү киләсе сайланган комбо өчен.","Ładunki zużywają się przy użyciu. Bonusy i podwojenie działają na następną kombinację."],
 ["Партии, входы и коллекция. Серия дней считается в этом браузере.","Games, visits, and collecting. Daily streaks count in this browser.","游戏、访问与收藏；连续登录天数在此浏览器计算。","Уеннар, керүләр һәм җыю. Көннәр сериясе бу браузерда санала.","Gry, wizyty i kolekcja. Seria dni jest liczona w tej przeglądarce."],
 ["Последние 50 партий сохраняются в этом браузере.","The latest 50 games are saved in this browser.","最近 50 局保存在此浏览器中。","Соңгы 50 уен бу браузерда саклана.","Ostatnie 50 gier zapisuje się w tej przeglądarce."],["Комбо / фейлы","Combos / misses","组合 / 失误","Комбо / уңышсызлык","Kombinacje / pudła"],["Ходов","Turns","回合","Йөрешләр","Tury"],["Счёт","Score","得分","Очколар","Wynik"],["Дата · МСК","Date · Moscow","日期 · 莫斯科时间","Дата · Мәскәү","Data · Moskwa"],
 ["Кубики решают, что выпадет. Ты решаешь, что забрать.","Dice decide what falls. You decide what to claim.","骰子决定结果，你决定领取什么。","Нәрсә төшәчәген шакмаклар хәл итә. Нәрсәне аласын син сайлыйсың.","Kostki decydują, co wypadnie. Ty wybierasz, co zbierzesz."],
 ["Игрок","Player","玩家","Уенчы","Gracz"],["СОБЕРИ СВОЮ УДАЧУ ✦","MAKE YOUR LUCK ✦","创造你的好运 ✦","УҢЫШЫҢНЫ ҖЫЙ ✦","ZBIERZ SWOJE SZCZĘŚCIE ✦"],["LUCKY CUBES · ПАУЗА","LUCKY CUBES · PAUSE","LUCKY CUBES · 暂停","LUCKY CUBES · ТӘНӘФЕС","LUCKY CUBES · PAUZA"],
 ["Партия добавлена в историю результатов.","Game added to result history.","本局已加入成绩记录。","Уен нәтиҗәләр тарихына өстәлде.","Gra dodana do historii wyników."],["Результаты завершённых партий","Completed game results","已结束游戏的成绩","Тәмамланган уен нәтиҗәләре","Wyniki zakończonych gier"],["ходов с комбо","turns with combos","组合回合","комбо белән йөреш","tur z kombinacją"],["пропусков хода","missed turns","失败回合","уңышсыз йөреш","nietrafionych tur"],
 ["Покупки списываются с общего баланса. Значки и комбо остаются с тобой в этом браузере.","Purchases use your balance. Badges and combos stay in this browser.","购买从总余额扣除。徽章和组合保存在此浏览器中。","Сатып алулар гомуми баланстан алына. Билгеләр һәм комболар бу браузерда кала.","Zakupy pobierane są z salda. Odznaki i kombinacje zostają w tej przeglądarce."],
 ["Текущая партия завершится досрочно. Применится сравнение с прошлой партией серии: при меньшем результате банк серии сгорит. Плата за вход не возвращается.","The current game will end early. A lower score than the previous game loses the series bank. The entry fee is not refunded.","当前游戏将提前结束。如果分数低于上一局，连胜奖金将失去。入场费不退还。","Хәзерге уен иртә тәмамлана. Нәтиҗә элеккесеннән түбән булса, серия банкы югала. Керү түләве кире кайтарылмый.","Obecna gra skończy się wcześniej. Niższy wynik niż poprzednio powoduje utratę puli serii. Opłata nie wraca."],
 ["✦ Новый личный рекорд","✦ New personal best","✦ 新个人纪录","✦ Яңа шәхси рекорд","✦ Nowy rekord osobisty"],
 ["СУПЕР КОМБО ✦","SUPER COMBO ✦","超级组合 ✦","СУПЕР КОМБО ✦","SUPER KOMBINACJA ✦"],["Тема активна","Theme active","主题已启用","Тема актив","Motyw aktywny"],["Тема доступна","Theme available","主题可用","Тема ачык","Motyw dostępny"],["Ник сохранён.","Name saved.","昵称已保存。","Исем сакланды.","Nick zapisany."],["Введи ник перед сохранением.","Enter a name before saving.","保存前请输入昵称。","Саклар алдыннан исем керт.","Wpisz nick przed zapisem."],
 ["Кубики в полёте…","Dice in flight…","骰子飞行中…","Шакмаклар оча…","Kostki w locie…"],["Кубики в полёте","Dice in flight","骰子飞行中","Шакмаклар оча","Kostki w locie"],["Продолжить серию","Continue series","继续连胜","Серияне дәвам итәргә","Kontynuuj serię"],["Сначала выбери: вывести или рискнуть","Withdraw or risk the bank first","先选择提取或冒险","Башта чыгарыргамы, тәвәккәлләргәме сайла","Najpierw wypłać lub zaryzykuj"],
 ["Нажми на комбо в таблице или введи номер и Enter","Choose a combo in the table or enter its number","在表格中选择组合或输入编号","Таблицадан комбо сайла яки номер керт","Wybierz kombinację w tabeli lub wpisz numer"],["Каждая новая партия — новый шанс на рекорд","Every new game is a chance at a record","每局都有机会刷新纪录","Һәр яңа уен — рекорд мөмкинлеге","Każda gra to szansa na rekord"],["Шесть кубиков — тысячи возможностей","Six dice, countless possibilities","六颗骰子，无限可能","Алты шакмак — мең мөмкинлек","Sześć kostek, tysiące możliwości"],["Пробел — бросить кубики","Space — roll dice","空格键 — 掷骰","Бушлык — шакмакларны ыргыту","Spacja — rzuć kostkami"],
 ["Обычные доступны сразу. Редкие открываются в магазине и переходят в купленные.","Standard combos are free. Buy rare ones in the shop.","普通组合立即可用；稀有组合在商店解锁。","Гади комболар шунда ук ачык. Сирәкләре кибеттә ачыла.","Zwykłe kombinacje są dostępne od razu. Rzadkie kupisz w sklepie."],["В каждой зоне выпавшие комбо подняты наверх. Замок ведёт в магазин.","Rolled combos rise to the top. Locked ones lead to the shop.","已掷出的组合置顶；锁定组合可前往商店。","Төшкән комболар өскә күтәрелә. Йозак кибеткә илтә.","Wylosowane kombinacje są na górze. Kłódka prowadzi do sklepu."],
 ["Открой редкое комбо в магазине — оно появится здесь.","Unlock a rare combo in the shop to see it here.","在商店解锁稀有组合后会显示在这里。","Кибеттә сирәк комбо ач — ул монда күренер.","Odblokuj rzadką kombinację w sklepie, a pojawi się tutaj."],["СУПЕР","SUPER","超级","СУПЕР","SUPER"],["Фейл — пропуск хода","Miss — turn skipped","失败 — 跳过回合","Уңышсызлык — йөреш үтте","Pudło — tura pominięta"],
 ["Смешиваем удачу и немного случайности","Mixing luck with a little chance","好运与随机正在交织","Уңыш белән очраклылыкны кушабыз","Mieszamy szczęście z odrobiną losowości"],["Нажми на комбо — очки сразу твои","Choose a combo to claim its points","点击组合即可领取分数","Комбога бас — очколар синеке","Wybierz kombinację, aby zdobyć punkty"],["Подсвеченные кубики принесли тебе очки","Highlighted dice earned you points","高亮骰子为你带来了分数","Яктыртылган шакмаклар очко бирде","Podświetlone kostki dały ci punkty"],["Нет ни одной пары — удача ждёт в следующем броске","No pair this time — try the next roll","没有对子，下次再试试好运","Бер пар да юк — киләсе ыргытуда уңыш көтә","Brak pary — szczęście czeka w następnym rzucie"],
 ["Без дополнительных эффектов","No extra effects","无额外效果","Өстәмә эффектлар юк","Bez dodatkowych efektów"],["Искры при броске","Sparks on roll","掷骰时的火花","Ыргытканда очкыннар","Iskry przy rzucie"],["Пузырьки воды","Water bubbles","水泡","Су күбекләре","Bąbelki wody"],["Лепестки роз","Rose petals","玫瑰花瓣","Роза таҗлары","Płatki róż"],["Лесные листья","Forest leaves","森林树叶","Урман яфраклары","Leśne liście"],["Снежинки и иней","Snowflakes and frost","雪花与冰霜","Кар бөртекләре һәм бәс","Śnieżynki i szron"],["Огненные искры","Fiery sparks","火焰火花","Ут очкыннары","Ogniste iskry"],["Магические руны","Magic runes","魔法符文","Тылсымлы руналар","Magiczne runy"],["Теневой след","Shadow trail","暗影轨迹","Күләгә эзе","Smuga cienia"],["Разлетающиеся звёзды","Flying stars","飞散的星星","Очучы йолдызлар","Rozbłyskujące gwiazdy"],["Золотые вспышки","Golden flashes","金色闪光","Алтын балкышлар","Złote błyski"],
 ["Выигрыш — после партии и кнопки «Вывести»","Winnings arrive after you press Withdraw","奖金在点击“提取”后到账","Отыш «Чыгарырга» төймәсеннән соң керә","Wygrana trafia na saldo po wypłacie"],["Значки, скины, темы, рамка, комбо и заряды покупаются за общий баланс и сохраняются в этом браузере.","Badges, skins, themes, frame, combos and charges use your balance and are saved here.","徽章、皮肤、主题、边框、组合和能力次数从总余额购买并保存在此浏览器。","Билгеләр, тышлыклар, темалар, кыса, комболар һәм зарядлар гомуми баланстан алына һәм монда саклана.","Odznaki, skórki, motywy, ramka, kombinacje i ładunki są kupowane z salda i zapisywane tutaj."],
 ["Покупки списываются с общего баланса и действуют до закрытия страницы.","Purchases use your balance and last until this page closes.","购买从总余额扣除，仅在关闭页面前有效。","Сатып алулар гомуми баланстан алына һәм бит ябылганчы эшли.","Zakupy obciążają saldo i działają do zamknięcia strony."],["Золотая рамка надета.","Gold frame equipped.","金色边框已装备。","Алтын кыса киелде.","Złota ramka założona."],["Обычная рамка надета.","Basic frame equipped.","普通边框已装备。","Гади кыса киелде.","Zwykła ramka założona."],
 ["Банк серии сгорел. Общий баланс не затронут.","Series bank lost. Your balance is safe.","连胜奖金失去，总余额不受影响。","Серия банкы югалды. Гомуми баланс сакланды.","Pula serii przepadła. Saldo pozostało bez zmian."],["Выигрыш выведен в общий баланс.","Winnings moved to your balance.","奖金已转入总余额。","Отыш гомуми баланска күчерелде.","Wygrana trafiła na saldo."],["Результат ниже предыдущего: банк серии сгорел. Общий баланс сохранён.","Lower score: series bank lost. Your balance is safe.","分数低于上一局：连胜奖金失去，总余额保留。","Түбәнрәк нәтиҗә: серия банкы югалды, баланс сакланды.","Niższy wynik: pula serii przepadła, saldo pozostało."],
 ["Выведено","Withdrawn","已提取","Чыгарылды","Wypłacono"],["Продолжить серию · рискнуть банком","Continue series · risk the bank","继续连胜 · 冒险使用奖金","Серияне дәвам итәргә · банк белән тәвәккәллә","Kontynuuj serię · zaryzykuj pulę"],["Новая серия · платный вход","New series · paid entry","新连胜 · 付费入场","Яңа серия · түләүле керү","Nowa seria · płatny wstęp"],
 ["Последний шанс!","Last chance!","最后机会！","Соңгы мөмкинлек!","Ostatnia szansa!"],["Автосохранение недоступно: хранилище браузера отключено.","Autosave unavailable: browser storage is disabled.","无法自动保存：浏览器存储已关闭。","Автосаклау юк: браузер хәтере сүндерелгән.","Automatyczny zapis niedostępny: pamięć przeglądarki jest wyłączona."],
 ["Отменить","Undo","取消","Кире алырга","Cofnij"],["Выбрано","Selected","已选择","Сайланган","Wybrano"],["Выбери кубик и нажми «Применить».","Choose a die and press Apply.","选择骰子并点击“使用”。","Шакмак сайла һәм «Кулланырга» бас.","Wybierz kostkę i naciśnij Użyj."],["Выбор способности отменён.","Ability selection canceled.","已取消选择能力。","Сәләт сайлау кире кагылды.","Wybór umiejętności anulowany."],["Способность снята — заряд сохранён.","Ability canceled; charge saved.","能力已取消，次数保留。","Сәләт кире алынды — заряд сакланды.","Umiejętność anulowana; ładunek zachowany."],
 ["Результат добавлен в историю этой сессии.","Result added for this session.","成绩已加入本次会话记录。","Нәтиҗә бу сессия тарихына өстәлде.","Wynik dodano do historii tej sesji."],["Партия сохранена в истории результатов.","Game saved in result history.","本局已保存到成绩记录。","Уен нәтиҗәләр тарихында сакланды.","Gra zapisana w historii wyników."],["Вот это результат!","What a score!","太棒了！","Менә бу нәтиҗә!","Co za wynik!"],["Удача ещё улыбнётся!","Luck will smile next time!","好运下次一定来！","Уңыш тагын елмаер!","Szczęście jeszcze się uśmiechnie!"],
 ["Все шесть чисел разные: пропуск хода, +0 очков.","All six faces differ: missed turn, +0 points.","六个点数各不相同：本回合失误，+0 分。","Алты сан төрле: йөреш үтте, +0 очко.","Wszystkie liczby różne: pusta tura, +0 punktów."],["Разнобой. Фейл!","No combo. Miss!","没有组合，失误！","Комбо юк. Уңышсыз!","Brak kombinacji. Pudło!"],
 ["Сейчас узнаем, что приготовили кубики.","Let's see what the dice have in store.","看看骰子带来了什么。","Шакмаклар нәрсә әзерләгәнен карыйбыз.","Zobaczmy, co przyniosą kostki."],["Твой прогресс сохранён в этом браузере","Your progress is saved in this browser","进度保存在此浏览器中","Нәтиҗәң бу браузерда сакланды","Postęp zapisany w tej przeglądarce"]
];
const EXTRA_UI_KEYS=["🎲 Игра","🛍 Магазин","🏆 Достижения","Настройки","Язык игры","Готово","Магазин","Сохранить","Ник","Игрок","Бросить кубики","Вывести","Как играть","Значки для ника","Рамки для ника"];
const EXTRA_UI_VALUES={
 es:["🎲 Juego","🛍 Tienda","🏆 Logros","Ajustes","Idioma","Listo","Tienda","Guardar","Apodo","Jugador","Lanzar dados","Retirar","Cómo jugar","Insignias","Marcos del apodo"],
 fr:["🎲 Jeu","🛍 Boutique","🏆 Succès","Paramètres","Langue","Terminé","Boutique","Enregistrer","Pseudo","Joueur","Lancer les dés","Retirer","Comment jouer","Badges","Cadres du pseudo"],
 de:["🎲 Spiel","🛍 Shop","🏆 Erfolge","Einstellungen","Sprache","Fertig","Shop","Speichern","Name","Spieler","Würfeln","Auszahlen","Spielregeln","Abzeichen","Namensrahmen"],
 it:["🎲 Gioco","🛍 Negozio","🏆 Obiettivi","Impostazioni","Lingua","Fatto","Negozio","Salva","Nome","Giocatore","Lancia i dadi","Ritira","Come giocare","Distintivi","Cornici del nome"],
 pt:["🎲 Jogo","🛍 Loja","🏆 Conquistas","Configurações","Idioma","Pronto","Loja","Salvar","Nome","Jogador","Lançar dados","Retirar","Como jogar","Emblemas","Molduras do nome"],
 tr:["🎲 Oyun","🛍 Mağaza","🏆 Başarılar","Ayarlar","Oyun dili","Tamam","Mağaza","Kaydet","Takma ad","Oyuncu","Zarları at","Çek","Nasıl oynanır","Rozetler","İsim çerçeveleri"],
 ja:["🎲 ゲーム","🛍 ショップ","🏆 実績","設定","言語","完了","ショップ","保存","ニックネーム","プレイヤー","サイコロを振る","受け取る","遊び方","バッジ","名前のフレーム"],
 ko:["🎲 게임","🛍 상점","🏆 업적","설정","언어","완료","상점","저장","닉네임","플레이어","주사위 굴리기","출금","게임 방법","배지","이름 테두리"],
 ar:["🎲 اللعبة","🛍 المتجر","🏆 الإنجازات","الإعدادات","لغة اللعبة","تم","المتجر","حفظ","اللقب","اللاعب","ارمِ النرد","اسحب","طريقة اللعب","شارات الاسم","إطارات الاسم"],
 hi:["🎲 खेल","🛍 दुकान","🏆 उपलब्धियाँ","सेटिंग्स","भाषा","हो गया","दुकान","सहेजें","नाम","खिलाड़ी","पासे फेंको","निकालें","कैसे खेलें","नाम के बैज","नाम के फ़्रेम"]
};
const EXTRA_GAME_KEYS=["ТВОЙ ПРОФИЛЬ","СЧЁТ ПАРТИИ","ТЕКУЩИЙ ХОД","РЕКОРД","Баланс всех игр","Банк текущей серии","Твой игровой стол","Карта комбо","Очки","Комбинация","История партии","Зал достижений","Топ игроков","Скины кубиков","Редкие комбо","Следующий ход"];
const EXTRA_GAME_VALUES={
 es:["TU PERFIL","PUNTOS DE PARTIDA","TURNO ACTUAL","RÉCORD","Saldo total","Bote de la serie","Mesa de juego","Tabla de combinaciones","Puntos","Combinación","Historial de partida","Sala de logros","Clasificación","Aspectos de dados","Combinaciones raras","Siguiente turno"],
 fr:["TON PROFIL","SCORE DE LA PARTIE","TOUR ACTUEL","RECORD","Solde total","Cagnotte de la série","Table de jeu","Table des combinaisons","Points","Combinaison","Historique de partie","Salle des succès","Classement","Apparences des dés","Combinaisons rares","Tour suivant"],
 de:["DEIN PROFIL","SPIELPUNKTE","AKTUELLER ZUG","REKORD","Gesamtguthaben","Seriengewinn","Spieltisch","Kombinationskarte","Punkte","Kombination","Spielverlauf","Erfolge","Bestenliste","Würfel-Skins","Seltene Kombinationen","Nächster Zug"],
 it:["IL TUO PROFILO","PUNTEGGIO","TURNO ATTUALE","RECORD","Saldo totale","Premio della serie","Tavolo di gioco","Tabella combinazioni","Punti","Combinazione","Cronologia partita","Sala obiettivi","Classifica","Aspetti dei dadi","Combinazioni rare","Turno successivo"],
 pt:["SEU PERFIL","PONTOS DA PARTIDA","TURNO ATUAL","RECORDE","Saldo total","Prêmio da série","Mesa de jogo","Tabela de combinações","Pontos","Combinação","Histórico da partida","Conquistas","Ranking","Visuais dos dados","Combinações raras","Próximo turno"],
 tr:["PROFİLİN","OYUN PUANI","MEVCUT TUR","REKOR","Toplam bakiye","Seri kasası","Oyun masası","Kombinasyon tablosu","Puan","Kombinasyon","Oyun geçmişi","Başarılar","Liderlik tablosu","Zar görünümleri","Nadir kombinasyonlar","Sonraki tur"],
 ja:["プロフィール","ゲームスコア","現在のターン","最高記録","合計残高","シリーズ賞金","ゲームボード","役の一覧","点数","役","プレイ履歴","実績","ランキング","サイコロのスキン","レアな役","次のターン"],
 ko:["내 프로필","게임 점수","현재 턴","최고 기록","전체 잔액","연속 게임 상금","게임 보드","조합 목록","점수","조합","게임 기록","업적","순위","주사위 스킨","희귀 조합","다음 턴"],
 ar:["ملفك الشخصي","نقاط الجولة","الدور الحالي","الرقم القياسي","الرصيد الكلي","رصيد السلسلة","لوحة اللعب","جدول التركيبات","النقاط","التركيبة","سجل الجولة","الإنجازات","ترتيب اللاعبين","مظاهر النرد","تركيبات نادرة","الدور التالي"],
 hi:["आपकी प्रोफ़ाइल","खेल का स्कोर","मौजूदा चाल","रिकॉर्ड","कुल बैलेंस","सीरीज़ का इनाम","खेल बोर्ड","कॉम्बो सूची","अंक","कॉम्बो","खेल इतिहास","उपलब्धियाँ","खिलाड़ियों की रैंकिंग","पासों की स्किन","दुर्लभ कॉम्बो","अगली चाल"]
};
const UI_MAP=Object.fromEntries(["en","zh","tt","pl"].map((lang,index)=>[lang,new Map(UI_LINES.map(row=>[row[0],row[index+1]]))]));
for(const [lang,values] of Object.entries(EXTRA_UI_VALUES)){
 const map=new Map(UI_LINES.map(row=>[row[0],row[1]]));
 EXTRA_UI_KEYS.forEach((key,index)=>map.set(key,values[index]));UI_MAP[lang]=map;
 EXTRA_GAME_KEYS.forEach((key,index)=>map.set(key,EXTRA_GAME_VALUES[lang][index]));
}
const GUESS_TITLES={en:"Guess the number",zh:"猜数字",tt:"Санны тап",pl:"Zgadnij liczbę",es:"Adivina el número",fr:"Devine le nombre",de:"Zahl erraten",it:"Indovina il numero",pt:"Adivinhe o número",tr:"Sayıyı tahmin et",ja:"数字を当てよう",ko:"숫자 맞히기",ar:"خمن الرقم",hi:"संख्या पहचानो"};
for(const [lang,title] of Object.entries(GUESS_TITLES)){UI_MAP[lang].set("Угадай число",title);UI_MAP[lang].set("🔢 Угадай число","🔢 "+title);}
function tr(source){
 if(prefs.language==="ru")return source;
 const map=UI_MAP[prefs.language];if(map.has(source))return map.get(source);
 for(const prefix of ["✦ ","⚙ ","■ "])if(source.startsWith(prefix))return prefix+tr(source.slice(prefix.length));
 if(source.startsWith("Золотая рамка · "))return tr("Золотая рамка")+" · "+source.slice("Золотая рамка · ".length);
 if(source.startsWith("Купить за "))return tr("Купить")+" "+source.slice("Купить за ".length);
 const langIndex=Math.max(0,["en","zh","tt","pl"].indexOf(prefs.language));
 let match;
 if((match=source.match(/^\+([\d\s]+) очков\. Отличный выбор!$/)))return ["+{n} points. Great choice!","+{n} 分。选得好！","+{n} очко. Яхшы сайлау!","+{n} punktów. Świetny wybór!"][langIndex].replace("{n}",match[1]);
 if((match=source.match(/^(.+) — очки в банке серии, до вывода\.$/)))return ["{c} — points are in the series bank until withdrawal.","{c} — 分数暂存在连胜奖池中，提取后到账。","{c} — очколар чыгарганчы серия банкында.","{c} — punkty są w puli serii aż do wypłaty."][langIndex].replace("{c}",tr(match[1]));
 if((match=source.match(/^Доступно: (\d+)\. Нажми комбо в таблице, чтобы забрать очки\.$/)))return ["Available: {n}. Choose a combo in the table.","可选：{n}。在表格中选择组合。","Мөмкин: {n}. Таблицадан комбо сайла.","Dostępne: {n}. Wybierz kombinację w tabeli."][langIndex].replace("{n}",match[1]);
 if((match=source.match(/^Партий: (\d+)$/)))return ["Games: {n}","局数：{n}","Уеннар: {n}","Gry: {n}"][langIndex].replace("{n}",match[1]);
 if((match=source.match(/^(\d+) зарядов$/)))return ["{n} charges","{n} 次","{n} заряд","{n} ładunków"][langIndex].replace("{n}",match[1]);
 if((match=source.match(/^Завершено: (\d+)$/)))return ["Completed: {n}","已完成：{n}","Тәмам: {n}","Ukończono: {n}"][langIndex].replace("{n}",match[1]);
 const patterns=[[/^Забрать \+(.*)$/,["Claim +$1","领取 +$1","+$1 алырга","Zbierz +$1"]],[/^Не хватает \$(.*)$/,["Need $1 more","还差 $1","Тагын $1 кирәк","Brakuje $1"]],[/^\+(.*) очков$/,["+$1 points","+$1 分","+$1 очко","+$1 punktów"]],[/^Кубик (\d+): (\d+)$/,["Die $1: $2","骰子 $1：$2","Шакмак $1: $2","Kostka $1: $2"]],[/^Ещё (\d+) (?:нажатие|нажатия|нажатий) — и сундук раскроется!$/,["$1 more taps to open the chest!","再点击 $1 次即可打开宝箱！","Сандыкны ачу өчен тагын $1 басу!","Jeszcze $1 dotknięć do otwarcia skrzyni!"]]];
 for(const [regex,values] of patterns)if(regex.test(source))return source.replace(regex,values[langIndex]);
 return source;
}
const RULES_LOCALES={
 en:["Roll six dice. Each turn gives one roll; choose one highlighted combo or enter its number.","Five turns cost $3,500, ten cost $7,000, and fifteen cost $10,000. The entry fee is paid on the first roll.","Locked rare combos can be bought in the shop. Dice skins and name badges are cosmetic.","If no combo appears, the turn scores zero. Abilities can be used after rolling and before choosing.","Your winnings stay in the series bank until you press Withdraw. Continuing risks the bank if the next game's score is lower.","The starter chest awards $5,000 once. Your active game and purchases are saved in this browser.","Press Escape to pause or save. Language is in Settings."],
 zh:["掷出六颗骰子。每回合掷一次，选择一个高亮组合或输入编号。","五回合 $3,500，十回合 $7,000，十五回合 $10,000；首次掷骰时扣费。","稀有组合可在商店解锁；骰子皮肤和昵称徽章仅改变外观。","没有组合时本回合得零分。掷骰后、选择组合前可使用能力。","奖金保存在连胜奖池中，点击“提取”后才进入总余额。继续游戏若分数低于上一局，奖池将失去。","新玩家宝箱仅赠送一次 $5,000。当前游戏和购买保存在此浏览器。","按 Escape 暂停或保存。语言可在设置中调整。"],
 tt:["Алты шакмакны ыргыт. Һәр йөрештә бер ыргыту; яктыртылган комбоны яки аның номерын сайла.","Биш йөреш $3 500, ун йөреш $7 000, унбиш йөреш $10 000 тора. Түләү беренче ыргытуда алына.","Сирәк комболар кибеттә ачыла. Шакмак тышлыклары һәм исем билгеләре тышкы күренешне генә үзгәртә.","Комбо булмаса, бу йөрештә ноль очко. Сәләтләрне ыргытудан соң кулланып була.","Отыш серия банкында кала. Аны гомуми баланска күчерү өчен «Чыгарырга» төймәсенә бас. Дәвам иткәндә түбәнрәк нәтиҗә банкны югалта.","Башлангыч сандык $5 000 не бер генә тапкыр бирә. Уен һәм сатып алулар бу браузерда саклана.","Тәнәфес яки саклау өчен Escape бас. Тел көйләүләрдә."],
 pl:["Rzuć sześcioma kostkami. W każdej turze jest jeden rzut; wybierz podświetloną kombinację lub wpisz jej numer.","Pięć tur kosztuje $3 500, dziesięć $7 000, a piętnaście $10 000. Opłata jest pobierana przy pierwszym rzucie.","Rzadkie kombinacje kupisz w sklepie. Skórki kostek i odznaki nicku zmieniają tylko wygląd.","Bez kombinacji tura daje zero punktów. Umiejętności używa się po rzucie, przed wyborem.","Wygrane pozostają w puli serii aż do naciśnięcia Wypłać. Kontynuacja grozi utratą puli, gdy następny wynik jest niższy.","Skrzynia startowa daje $5 000 tylko raz. Gra i zakupy zapisują się w tej przeglądarce.","Naciśnij Escape, aby wstrzymać lub zapisać grę. Język ustawisz w opcjach."]
};
const originalTextNodes=new WeakMap();
const renderedTextNodes=new WeakMap();
function translateTextNode(node){
 if(!node.parentElement||node.parentElement.closest("script,style,svg"))return;
 const current=node.nodeValue,old=originalTextNodes.get(node);
 if(old===undefined)originalTextNodes.set(node,current);
 else if(current!==old&&current!==renderedTextNodes.get(node))originalTextNodes.set(node,current);
 const source=originalTextNodes.get(node),match=source.match(/^(\s*)(.*?)(\s*)$/s);
 if(match){const target=match[1]+tr(match[2])+match[3];renderedTextNodes.set(node,target);if(node.nodeValue!==target)node.nodeValue=target;}
}
function translateTree(root){
 if(root.nodeType===Node.TEXT_NODE){translateTextNode(root);return;}
 if(root.nodeType!==Node.ELEMENT_NODE||root.matches("script,style,svg"))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode())translateTextNode(walker.currentNode);
}
const localeObserver=new MutationObserver(records=>{for(const record of records){if(record.type==="characterData")translateTextNode(record.target);else record.addedNodes.forEach(translateTree);}});
localeObserver.observe(document.body,{subtree:true,childList:true,characterData:true});
function applyLanguage(){
 document.documentElement.lang=prefs.language;document.documentElement.dir=prefs.language==="ar"?"rtl":"ltr";document.title="Lucky Cubes";
 const rules=$("rules-dialog"),localized=$("localized-rules")||document.createElement("div");localized.id="localized-rules";
 if(!localized.isConnected)rules.querySelector("h2").after(localized);
 const useLocal=prefs.language!=="ru";localized.hidden=!useLocal;
 rules.querySelectorAll(":scope > p,:scope > ol").forEach(el=>el.hidden=useLocal);
 if(useLocal)localized.replaceChildren(...(RULES_LOCALES[prefs.language]||RULES_LOCALES.en).map(line=>{const p=document.createElement("p");p.textContent=line;return p;}));
 translateTree(document.body);
 $("brand-btn").setAttribute("aria-label",tr("Lucky Cubes — открыть игру"));
 document.querySelector(".page-nav").setAttribute("aria-label",tr("Разделы игры"));
 showSkinPreview(selectedPreviewSkin);
 $("shop-skins").querySelectorAll(".skin-card").forEach(card=>{
  const id=card.dataset.item.slice(5),item=DICE_SKINS.find(skin=>skin.id===id)||{title:"Классика"};
  card.querySelector(".skin-swatch")?.setAttribute("aria-label",tr("Посмотреть скин")+" "+tr(item.title));
 });
 $("settings-btn").setAttribute("aria-label",tr("Настройки"));
 $("gift-chest").setAttribute("aria-label",tr("Открой кубический сундук")+" · "+Math.max(0,5-giftTaps));
 $("name-input").placeholder=({ru:"Как тебя зовут?",en:"Your name",zh:"你的昵称",tt:"Исемең ничек?",pl:"Twój nick",es:"Tu apodo",fr:"Ton pseudo",de:"Dein Name",it:"Il tuo nome",pt:"Seu nome",tr:"Adın",ja:"名前",ko:"이름",ar:"اسمك",hi:"आपका नाम"})[prefs.language];
 renderGuess();
}
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch{}}
function makeGameSnapshot(pendingDice=null){
 if(!["rolling","choosing","resolved"].includes(game.phase))return null;
 return {total:game.total,turn:game.turn,score:game.score,phase:game.phase,dice:[...game.dice],history:game.history.map(h=>({turn:h.turn,dice:[...h.dice],combo:h.combo?{...h.combo,indices:[...h.combo.indices]}:null,points:h.points})),entryFee:game.entryFee||0,pendingDice:pendingDice?[...pendingDice]:null};
}
function saveGameState(pendingDice=null){
 wallet.activeGame=wallet.series.phase==="playing"?makeGameSnapshot(pendingDice):null;wallet.save();
}
const achievementBook=new AchievementBook(resultStorage,archive.entries,wallet.profile);
let carryReady=false,achievementGameCounted=false,comboBusy=false;
let abilityMode=null;
const armedAbilities=new Set();
const animationClock={request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now()};
const scoreAnimator=new NumberAnimator(value=>{$("score").textContent=format(value);$("score").parentElement.classList.toggle("is-long",value>=10000);},animationClock);
const resultAnimator=new NumberAnimator(value=>{$("result-score").textContent=format(value);},animationClock);
const scoreEffects=new Set();
const walletAnimator=new NumberAnimator(value=>{$("wallet-value").textContent=format(value);},animationClock);
const LOCAL_TOP_KEY="lucky-cubes.local-top.v1";
let localTop=[];
try{
 const saved=JSON.parse(resultStorage?.getItem(LOCAL_TOP_KEY)||"[]");
 if(Array.isArray(saved))localTop=saved.filter(row=>row&&typeof row.name==="string"&&row.name.trim()&&row.name.length<=20&&Number.isSafeInteger(row.balance)&&row.balance>=0).slice(0,50);
}catch{}
function renderLocalTop(){
 const list=$("leaderboard-list");list.replaceChildren();
 [...localTop].sort((a,b)=>b.balance-a.balance||a.name.localeCompare(b.name,"ru")).slice(0,10).forEach((row,index)=>{
  const item=document.createElement("li"),rank=document.createElement("span"),name=document.createElement("span"),balance=document.createElement("strong");
  rank.className="rank";rank.textContent=["🥇","🥈","🥉"][index]||String(index+1);
  name.className="leader-name";name.textContent=row.name;
  if(row.name.toLocaleLowerCase()===wallet.profile.nickname.toLocaleLowerCase()){const you=document.createElement("small");you.textContent=tr("Ты");name.append(you);}
  balance.className="leader-balance";balance.textContent="$"+format(row.balance);
  item.append(rank,name,balance);list.append(item);
 });
}
function recordLocalTop(){
 const name=wallet.profile.nickname.trim()||"Игрок",balance=wallet.balance;
 const row=localTop.find(item=>item.name.toLocaleLowerCase()===name.toLocaleLowerCase());
 if(row&&row.name===name&&row.balance===balance&&row.badge===wallet.profile.badge){renderLocalTop();return;}
 if(row){row.name=name;row.balance=balance;row.badge=wallet.profile.badge;}
 else localTop.push({name,balance,badge:wallet.profile.badge});
 localTop.sort((a,b)=>b.balance-a.balance);localTop=localTop.slice(0,50);
 try{resultStorage?.setItem(LOCAL_TOP_KEY,JSON.stringify(localTop));}catch{}
 renderLocalTop();
}
function updateWallet(animate=true){
 walletAnimator.to(wallet.balance,{animate:animate&&!reducedMotion.matches});
 $("guess-balance").textContent="$"+format(wallet.balance);
 $("entry-price").textContent=carryReady?"Продолжение серии · без взноса":game.phase==="ready"&&wallet.balance<ENTRY_FEES[game.total]?`Не хватает $${format(ENTRY_FEES[game.total]-wallet.balance)}`:`Вход: $${format(ENTRY_FEES[game.total])}`;
 $("wallet-note").textContent="Выигрыш — после партии и кнопки «Вывести»";
 $("shop-persistence").textContent=wallet.persistent?"Значки, скины, темы, рамка, комбо и заряды покупаются за общий баланс и сохраняются в этом браузере.":"Покупки списываются с общего баланса и действуют до закрытия страницы.";
 renderShop();updateThemeChoice();updateFrameButton();recordLocalTop();
}
