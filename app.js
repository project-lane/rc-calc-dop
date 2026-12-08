'use strict';
const $=id=>document.getElementById(id), calc=AddonsCalculator;
const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n)+' ₽';
const state={objects:4,ap:true,msg:true,bundlePromo:true,ttlock:false,okidoki:false,mode:'starting',term:12};
const productKeys=['ap','msg',...calc.integrations.map(({key})=>key)];
const query=new URLSearchParams(location.search);
state.bundlePromo=query.get('bundlePromo')!=='0';
if(query.has('objects')) state.objects=Number(query.get('objects'));
for(const key of productKeys) if(query.has(key)) state[key]=query.get(key)==='1';
if(['starting','full'].includes(query.get('mode')))state.mode=query.get('mode');
if(Object.hasOwn(calc.terms,query.get('term')))state.term=Number(query.get('term'));
function readStored(key){try{return localStorage.getItem(key)||''}catch{return ''}}
function store(key,value){try{localStorage.setItem(key,value)}catch{}}
$('manager').value=readStored('rc-addons-manager');$('contact').value=readStored('rc-addons-contact');
$('objects').value=state.objects;$('ap').checked=state.ap;$('msg').checked=state.msg;
const tierMinimums=[0,5,8,12,16,21,31,50,90,150];
calc.tiers.forEach((tier,index)=>{
  const button=document.createElement('button');button.type='button';button.textContent=tier.label;
  button.title=tier.label+' объектов';button.addEventListener('click',()=>{state.objects=tierMinimums[index];$('objects').value=state.objects;render()});$('tiers').append(button);
  const row=document.createElement('tr');for(const value of [tier.label,tier.ap,tier.msg]){const td=document.createElement('td');td.textContent=value;row.append(td)}$('ratesTable').append(row);
});
function proposal(r){
  const names=[state.ap?'Автопилот':'',state.msg?'Автосообщения':''].filter(Boolean);
  names.push(...r.selectedIntegrations.map(({name})=>name));
  const objects=`Количество объектов: ${state.objects}`;
  const lines=['Дополнительные продукты RealtyCalendar','',`Продукты: ${names.join(' + ')}`,objects,''];
  const mode=state.mode==='full'
    ?`Оплата за ${state.term} мес (${r.days} дней)`
    :'Стартовый платёж';
  const prices=[];
  if(state.mode==='full'){
    if(state.ap)prices.push(['Автопилот',money(r.apPrice)]);
    if(state.msg)prices.push(['Автосообщения',money(r.msgPrice-r.discount)+(r.bundle?' (со скидкой 30% за пакет)':'')]);
  }
  const integrationAmount=state.mode==='full'
    ?money(calc.integrationDaily*r.days)
    :money(calc.integrationDaily)+' / день';
  for(const {name} of r.selectedIntegrations)prices.push(['Интеграция с '+name,integrationAmount]);
  const savings=state.mode==='full'&&r.bundle?`Экономия за пакет: ${money(r.discount)}`:'';
  const daily=`Списание с баланса: ${money(r.daily)}/день (${money(r.monthly)} за 30 дней).`;
  const notes=[state.mode==='starting'
    ?'Стартовый платёж не является оплатой за весь период. Ежедневные списания оплачиваются с баланса отдельно.'
    :'Сумма за период рассчитана по ежедневным ставкам; стартовый платёж сверху не добавляется.',
    'Основной тариф RealtyCalendar в эту сумму не входит.'];
  if(state.objects>70&&state.msg)notes.push('Ставка Автосообщений для 71+ объектов требует подтверждения менеджером.');
  notes.push(...r.selectedIntegrations.map(({separate})=>separate));
  const until=new Date();until.setDate(until.getDate()+Number($('validity').value));
  const validity=`Предложение действительно до ${new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'long'}).format(until)} включительно.`;
  const contacts=['manager','contact'].map(id=>$(id).value.trim()).filter(Boolean);

  $('printObjects').textContent=objects+' · '+names.join(' + ');
  $('printMode').textContent=mode;
  $('printPrices').hidden=prices.length===0;
  $('printPrices').replaceChildren(...prices.map(([label, amount])=>{
    const row=document.createElement('div');
    const name=document.createElement('dt');
    const value=document.createElement('dd');
    name.textContent=label;
    value.textContent=amount;
    row.append(name,value);
    return row;
  }));
  $('printTotal').textContent=money(r.total);
  $('printDaily').textContent=daily;
  $('printValidity').textContent=validity;
  for(const [id, paragraphs] of [['printNotes',savings?[savings,...notes]:notes],['printContacts',contacts]]){
    $(id).replaceChildren(...paragraphs.map(text=>{
      const paragraph=document.createElement('p');
      paragraph.textContent=text;
      return paragraph;
    }));
  }
  $('printView').hidden=false;

  if(prices.length)lines.push((state.mode==='full'?mode:'Подключаемые интеграции')+':',...prices.map(([label,amount])=>`• ${label}: ${amount}`));
  if(savings)lines.push(savings);
  lines.push('',`Итого к оплате: ${money(r.total)}`,daily,...notes,'',validity,...contacts);
  return lines.join('\n');
}
const bundlePromoButtons=document.querySelectorAll('[data-bundle-promo]');
let currentProposal='';
function render(){
  $('status').textContent='';
  for(const button of bundlePromoButtons){
    button.setAttribute('aria-pressed',String((button.dataset.bundlePromo==='1')===state.bundlePromo));
  }
  $('bundleHint').textContent=state.bundlePromo
    ?'При выборе двух продуктов дневная ставка Автосообщений уменьшается на 30%'
    :'При выборе двух продуктов действует стандартная ставка Автосообщений';
  $('bundleTariffHint').textContent=state.bundlePromo
    ?'При подключении «Автопилота» и «Автосообщений» вместе сумма ежедневного списания за «Автосообщения» будет на 30% ниже тарифа в таблице'
    :'При совместном подключении «Автопилота» и «Автосообщений» действуют ставки из таблицы';
  $('integrationHint').hidden=state.ap;
  for(const {key} of calc.integrations){
    if(!state.ap)state[key]=false;
    $(key).checked=state[key];
    $(key).disabled=!state.ap;
  }
  const invalid=(!$('objects').validity.valid||$('objects').value===''||!$('validity').validity.valid||$('validity').value==='');
  let r;try{if(invalid)throw Error('Проверьте количество объектов и срок действия предложения.');r=calc.calculate(state)}catch(e){$('error').textContent=e.message;$('error').hidden=false;$('resultContent').hidden=true;disableProposal();return}
  $('error').hidden=true;$('resultContent').hidden=false;
  [...$('tiers').children].forEach((button,index)=>button.setAttribute('aria-pressed',String(calc.tiers[index]===r.tier)));
  $('objectHint').textContent=state.objects>70&&state.msg?'Условия Автосообщений для 71+ объектов уточните у менеджера':'Стоимость за все объекты в аккаунте';
  $('apRate').textContent=money(r.tier.ap)+' / день';
  $('msgRate').textContent=money((r.bundle?r.msgChargedDaily:r.tier.msg))+' / день'+(r.bundle?' · вместо '+money(r.tier.msg):'');
  $('bundleBadge').hidden=!r.bundle;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
  document.querySelectorAll('[data-term]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.term)===state.term)));
  $('termSection').hidden=state.mode!=='full';
  $('billingHint').textContent=state.mode==='starting'?'Единый стартовый платёж — 5 000 ₽ за один или оба продукта. Ежедневные списания рассчитываются отдельно.':'Ежедневная стоимость выбранных продуктов × число дней в периоде. Стартовый платёж сверху не добавляется.';
  $('daysHint').textContent=`${state.term} месяцев = ${r.days} дней, как в исходном калькуляторе`;
  $('resultObjects').textContent=state.objects+' объектов';
  $('resultMode').textContent=state.mode==='starting'?'Первое подключение':`${state.term} месяцев · ${r.days} дней`;
  $('lineItems').replaceChildren();
  function line(label,value,discount=false){const row=document.createElement('div');row.className='line'+(discount?' discount':'');const name=document.createElement('span');name.textContent=label;const amount=document.createElement('strong');amount.textContent=value;row.append(name,amount);$('lineItems').append(row)}
  if(state.mode==='full'){
    if(state.ap)line('Автопилот',money(r.apPrice));
    if(state.msg)line('Автосообщения',money(r.msgPrice));
    if(r.bundle)line('Скидка на Автосообщения · 30%','−'+money(r.discount),true);
  }
  for(const {name} of r.selectedIntegrations){
    const days=state.mode==='full'?r.days:1;
    line('Интеграция с '+name,money(calc.integrationDaily*days)+(state.mode==='full'?'':' / день'));
  }
  $('totalLabel').textContent=state.mode==='starting'?'Стартовый платёж':'Итого за период';$('total').textContent=money(r.total);
  $('totalNote').textContent=state.mode==='starting'?'Ежедневные списания оплачиваются отдельно':`За ${r.days} дней работы выбранных продуктов`;
  $('daily').textContent=money(r.daily)+' / день';$('monthly').textContent=money(r.monthly)+' за 30 дней';
  $('resultHint').textContent=state.ap||state.msg?'Без стоимости основного тарифа RealtyCalendar':'Выберите хотя бы один продукт, чтобы подготовить предложение';
  if(!state.ap&&!state.msg){disableProposal();return}
  currentProposal=proposal(r);$('proposal').value=currentProposal;
  for(const id of ['copy','print','share'])$(id).disabled=false;
}
function disableProposal(){currentProposal='';$('proposal').value='Выберите продукт и проверьте параметры расчёта.';$('printView').hidden=true;for(const id of ['copy','print','share'])$(id).disabled=true}
$('objects').addEventListener('input',()=>{state.objects=Number($('objects').value);render()});
for(const key of productKeys)$(key).addEventListener('change',()=>{state[key]=$(key).checked;render()});
$('both').addEventListener('click',()=>{state.ap=state.msg=true;$('ap').checked=$('msg').checked=true;render()});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{state.mode=b.dataset.mode;render()}));
document.querySelectorAll('[data-term]').forEach(b=>b.addEventListener('click',()=>{state.term=Number(b.dataset.term);render()}));
for(const id of ['manager','contact','validity'])$(id).addEventListener('input',()=>{if(['manager','contact'].includes(id))store('rc-addons-'+id,$(id).value);render()});
async function copyText(text,message){try{await navigator.clipboard.writeText(text);$('status').textContent=message}catch{$('status').textContent='Автокопирование недоступно. Выделите текст КП и скопируйте вручную.';$('proposal').focus();$('proposal').select()}}
$('copy').addEventListener('click',()=>copyText(currentProposal,'Коммерческое предложение скопировано.'));
$('print').addEventListener('click',()=>window.print());
$('share').addEventListener('click',()=>{const url=new URL(location.href);url.search='';for(const [key,value]of Object.entries(state))url.searchParams.set(key,typeof value==='boolean'?(value?'1':'0'):value);copyText(url.href,'Ссылка на расчёт скопирована.')});
for(const button of bundlePromoButtons){
  button.addEventListener('click',()=>{
    state.bundlePromo=button.dataset.bundlePromo==='1';
    render();
  });
}
const baseRates=$('baseRates');
const baseRatesToggle=$('baseRatesToggle');
let baseRatesPinned=false;
baseRatesToggle.addEventListener('pointerenter',event=>{
  if(event.pointerType==='mouse')baseRates.open=true;
});
baseRates.addEventListener('pointerleave',event=>{
  if(event.pointerType==='mouse'&&!baseRatesPinned)baseRates.open=false;
});
baseRatesToggle.addEventListener('click',event=>{
  event.preventDefault();
  baseRatesPinned=!baseRatesPinned;
  baseRates.open=baseRatesPinned;
});
document.addEventListener('click',event=>{
  if(!baseRates.contains(event.target)){
    baseRatesPinned=false;
    baseRates.open=false;
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&baseRates.open){
    if(baseRates.contains(document.activeElement))baseRatesToggle.focus();
    baseRatesPinned=false;
    baseRates.open=false;
  }
});
render();
