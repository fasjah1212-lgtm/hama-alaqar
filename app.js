'use strict';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(id,size=21)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[id]||''}</svg>`
const href=(path,q={})=>{let s=new URLSearchParams(Object.entries(q).filter(([k,v])=>v!=null&&v!=='')).toString();return '#/'+path+(s?'?'+s:'')}
const pic=k=>'assets/p/'+k+'.webp'
const main=$('main'),modal=$('#dialog'),chat=$('#assistant')
const original='https://hama-alaqar.vercel.app'
const wa=t=>'https://wa.me/966555138301?text='+encodeURIComponent(t)
const out=(link,t,cl='link')=>`<a class="${cl}" target="_blank" rel="noopener noreferrer" href="${esc(link)}">${t} ${icon('ArrowUpLeft',17)}</a>`
const logo=`<a class="brand" href="#/" aria-label="هامة العقار، الرئيسية"><img width="53" height="53" src="assets/mark.svg" alt=""><span>هامة العقار<small lang="en">HAMA ALAQAR</small></span></a>`
const navs=[['','الرئيسية'],['list','العقارات'],['market','مؤشرات السوق'],['value','قيّم عقارك'],['about','من نحن'],['contact-us','تواصل معنا']]
const labels=Object.fromEntries([...navs,['map','خريطة العقارات'],['saved','المحفوظة'],['sell','اعرض عقارك'],['requests','طلبات الشراء'],['privacy','سياسة الخصوصية'],['district','دليل الحي'],['listing','تفاصيل العقار']])
const navLink=([k,t])=>`<a href="#/${k}" ${k===route?'aria-current="page"':''}>${t}</a>`
const actions=(k,t,i,cl='btn')=>`<a class="${cl}" href="#/${k}">${i?icon(i):''}${t}</a>`
const closeButton=`<button class="round" data-act="close" aria-label="إغلاق">${icon('X')}</button>`
function pop(title,html,cls=''){
 modal.className=cls;modal.innerHTML=`<div class="spread modalHead"><h2>${title}</h2>${closeButton}</div>${html}`
 if(!modal.open)modal.showModal()
}
const toast=t=>{const el=$('#notice');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2700)}
function get(k){try{return JSON.parse(localStorage.getItem('hama-'+k))||[]}catch{return []}}
function save(k,v){try{localStorage.setItem('hama-'+k,JSON.stringify(v));return true}catch{toast('تعذّر الحفظ في المتصفح');return false}}
const favorite=ref=>get('saved').includes(ref)
const heart=ref=>`<button data-act="favorite" data-id="${ref}" class="round favorite" aria-label="حفظ ${esc(nameOf(byRef(ref)))}" aria-pressed="${favorite(ref)}">${icon('Heart',20)}</button>`
let route='',q={},draft={},more=12
function header(){
 $('#head').innerHTML=`<div class="wrap spread bar">${logo}<nav>${navs.map(navLink).join('')}</nav><div class="row topActions"><a href="#/saved" class="round saves" aria-label="المحفوظة">${icon('Heart',22)}</a>${actions('sell','اعرض عقارك','Plus','btn gold')}<button class="mobile round" aria-label="القائمة" data-act="menu">${icon('Menu',25)}</button></div></div>`
}
function footer(){
 $('footer').innerHTML=`<div class="wrap"><div class="footgrid"><div>${logo}<p>مكتب هامة العقار للوساطة العقارية<br>المملكة العربية السعودية</p></div><div><b>استكشف</b>${['list','map','market','requests'].map(k=>navLink([k,labels[k]])).join('')}</div><div><b>خدماتنا</b>${['value','sell','saved'].map(k=>navLink([k,labels[k]])).join('')}${out(original+'/chats','رسائلي ومواعيدي')}</div><div><b>هامة العقار</b>${['about','contact-us','privacy'].map(k=>navLink([k,labels[k]])).join('')}${out(original+'/login','تسجيل الدخول')}</div><div><b>تواصل معنا</b><a href="tel:+966555138301" dir="ltr">055 513 8301</a>${out(wa('السلام عليكم، عندي استفسار عن خدمات هامة العقار'),'واتساب')}${out('https://hamatalaqar.com','hamatalaqar.com')}</div></div><div class="spread footnote"><span>© ${new Date().getFullYear()} هامة العقار</span><span>نسخة تجريبية. الأسعار والتقديرات استرشادية ومبنية على بيانات الموقع وقت النسخ.</span></div></div>`
}
function searchBox(){
 const location=[draft.city,draft.district,draft.text].filter(Boolean).join('، ')
 const budget=[draft.min?'من '+nf(draft.min):'',draft.max?'حتى '+nf(draft.max):''].filter(Boolean).join(' ')
 const field=(id,i,t,v)=>`<button class="field ${id}" data-act="field" data-id="${id}" aria-haspopup="dialog">${icon(i,25)}<span>${t}<strong>${esc(v)}</strong></span>${icon('ChevronDown',17)}</button>`
 return `<div class="find"><div class="modes">${[['buy','شراء'],['rent','إيجار'],['sell','بيع']].map(([k,t])=>`<button data-act="mode" data-id="${k}" aria-pressed="${(draft.mode||'buy')===k}">${t}</button>`).join('')}</div><div class="searchbox">${field('location','MapPin','الموقع',location||'المدينة أو الحي')}${field('type','Building2','نوع العقار',types[draft.type]||'جميع الأنواع')}${field('budget','Wallet','نطاق السعر',budget||'جميع الأسعار')}<div class="searchactions"><button class="filter ${draft.area||draft.beds||draft.neg||draft.photos?'active':''}" aria-label="فلاتر إضافية" data-act="field" data-id="more">${icon('SlidersHorizontal',22)}<span>الفلاتر</span></button><button class="btn go" data-act="go">${icon('Search',22)}بحث</button></div></div></div>`
}
function refreshSearch(){$('.find').outerHTML=searchBox()}
function chooseField(id){
 if(id==='location'){
  pop('المدينة أو الحي',`<form id="locForm"><input name="find" type="search" aria-label="ابحث بالمدينة أو الحي" autocomplete="off" placeholder="مثلاً، الرياض أو النرجس…" autofocus><div class="options" id="locations"></div><button type="submit" class="btn full">اختيار الموقع</button></form>`)
  let input=$('#locForm input')
  let choices=[]
  function update(){
   let v=norm(input.value)
   choices=[...(!v?[{}]:[]),...cities.filter(c=>matches(c,v)).map(city=>({city})),...(v?cities.flatMap(city=>market[city].filter(d=>matches(d[0],v)).map(d=>({city,district:d[0]}))):[])]
   $('#locations').innerHTML=choices.slice(0,80).map(({city,district},i)=>`<button type="button" data-index="${i}">${icon('MapPin',18)}${esc(district?district+'، '+city:city||'جميع المدن')}<small>${filterProps({city,district}).length} عرض</small></button>`).join('')||'<p>اضغط اختيار الموقع للبحث بالنص الذي أدخلته.</p>'
  }
  function select(i){delete draft.city;delete draft.district;delete draft.text;Object.assign(draft,choices[i]||{text:input.value.trim()});modal.close();refreshSearch()}
  input.oninput=update;update();$('#locations').onclick=e=>{let b=e.target.closest('[data-index]');if(b)select(+b.dataset.index)}
  $('#locForm').onsubmit=e=>{e.preventDefault();select(0)}
 }else if(id==='type'){
  pop('نوع العقار',`<div class="typegrid">${Object.entries({'':'جميع الأنواع',...types}).map(([k,v])=>`<button data-act="picktype" data-id="${k}" class="${(draft.type||'')===k?'selected':''}">${icon(({villa:'House',land:'LandPlot',apt:'Building2',farm:'Trees',rest:'KeyRound',warehouse:'Warehouse',building:'Hotel',shop:'HousePlus'})[k]||'LayoutGrid')}${v}</button>`).join('')}</div>`)
 }else{
  const budget=id==='budget'
  pop(budget?'نطاق السعر':'فلاتر إضافية',`<form id="filterform" class="stack">${budget?`<div class="pair">${numberField('min','من (ر.س)',draft.min)}${numberField('max','إلى (ر.س)',draft.max)}</div><div class="chips">${[500000,1000000,2000000,3000000,5000000].map(n=>`<button class="chip" type="button" data-act="cap" data-id="${n}">حتى ${nf(n)}</button>`).join('')}</div>`:`<div class="pair">${numberField('area','أقل مساحة (م²)',draft.area)}${numberField('beds','أقل عدد غرف',draft.beds)}</div>${[['neg','قابل للتفاوض'],['photos','عروض بصور فقط']].map(([k,t])=>`<label class="row"><input type="checkbox" name="${k}" value="1" ${draft[k]?'checked':''}>${t}</label>`).join('')}`}<div class="spread"><button class="link" type="button" data-act="clearfields">مسح التحديد</button><button class="btn">تطبيق</button></div></form>`)
  let form=$('#filterform')
  form.onsubmit=e=>{e.preventDefault();let vals=Object.fromEntries(new FormData(form));if(+vals.min>+vals.max&&vals.max){form.elements.max.setCustomValidity('الحد الأعلى أقل من الحد الأدنى');form.reportValidity();return}if(!budget){delete draft.neg;delete draft.photos} Object.assign(draft,vals);modal.close();refreshSearch()}
  form.oninput=()=>form.elements.max?.setCustomValidity('')
 }
}
function photo(p,index=0,full=false){
 return p.photos.length?`<img src="${pic(full||index?p.photos[index]:p.ref.slice(3)+'-cover')}" width="640" height="420" loading="lazy" alt="${esc(nameOf(p))}">`:`<div class="nopicture">${icon(p.type==='land'?'LandPlot':'House',38)}<span>لم تُرفق صور</span></div>`
}
function card(p){
 return `<article class="card" data-ref="${p.ref}"><div class="art">${photo(p)}<span class="sale">للبيع</span>${heart(p.ref)}${p.photos.length>1?`<button data-act="cycle" class="counter" aria-label="الصورة التالية" data-id="${p.ref}">${icon('Images',16)}<bdi>1 / ${p.photos.length}</bdi></button>`:''}</div><div class="caption"><div class="spread"><strong>${price(p)}</strong>${icon('ArrowUpLeft',22)}</div><h3><a href="#/listing/${p.ref}">${esc(nameOf(p))}</a></h3><div class="specs">${icon('MapPin',17)}${p.city}<i></i>${icon('Maximize',16)}${area(p.area)}${p.beds?`<i></i>${icon('BedDouble',19)}${nf(p.beds)} غرف`:''}</div></div></article>`
}
const cards=a=>`<div class="cards">${a.map(card).join('')}</div>`
const title=t=>`<h2 class="sectionTitle">${t}</h2>`
function home(){
 return `<section class="hero"><img class="scene" alt="أفق مدينة الرياض وقت الغروب" width="1344" height="756" fetchpriority="high" src="assets/riyadh.webp"><div class="heroContent wrap"><h1>عقارك، بقيمته الحقيقية</h1><p>اكتشف عقارات للبيع والإيجار في مدن المملكة، وقارن الأسعار بصفقات الحي</p>${searchBox()}</div><div class="heroFoot wrap spread"><div class="row sceneLabel">${icon('MapPin',19)}<span>الرياض، المملكة العربية السعودية</span></div></div></section>
 <section class="wrap section"><div class="spread sectionHead">${title('عقارات مختارة')}<a href="#/list" class="link">عرض كل العقارات ${icon('ArrowLeft')}</a></div>${cards(ordered.slice(0,6))}</section>
 <section class="valuation"><div class="wrap"><h2>كم يسوى عقارك اليوم؟</h2><p>اختر الحي ونوع العقار ومساحته، واحصل على تقدير مجاني من بيانات الصفقات.</p>${actions('value','قيّم عقارك','Calculator','btn gold')}</div></section>
 <section class="wrap section"><div class="spread sectionHead">${title('خدمات هامة العقار')}</div><div class="services">${[['market','ChartNoAxesCombined','مؤشرات السوق','تابع أسعار المتر وحركة الصفقات في '+priced.length+' مدينة.'],['requests','ClipboardList','طلبات الشراء','استعرض '+requests.length+' طلب شراء وابحث عن مشتري عقارك.'],['map','MapPinned','خريطة العقارات','تصفّح العروض التي حدّد المعلن موقعها على الخريطة.']].map(([k,i,t,p])=>`<a href="#/${k}">${icon(i,33)}<h3>${t} ${icon('ArrowUpLeft')}</h3><p>${p}</p></a>`).join('')}</div>
 <div class="balance"><div><h3>منصة التوازن العقاري</h3><p>تعرّف على مبادرة الأراضي السكنية في الرياض وشروط الاستحقاق والأسعار من المنصة الرسمية.</p></div>${out('https://tawazoun.rcrc.gov.sa/','زيارة المنصة')}</div></section>`
}
function go(path,params={}){let h=href(path,params);if(h===location.hash)render();else location.hash=h}
const pageHead=(t,d='')=>`<div class="intro"><div class="wrap"><a class="back" href="#/">الرئيسية ${icon('ChevronLeft',15)}</a><h1>${esc(t)}</h1>${d?`<p>${esc(d)}</p>`:''}</div></div>`
const empty=(t,s,k='list',label='كل العقارات')=>`<div class="empty">${icon('Search',36)}<h2>${t}</h2><p>${s}</p>${actions(k,label)}</div>`
const opt=(dict,value)=>Object.entries(dict).map(([k,v])=>`<option value="${esc(k)}" ${k==value?'selected':''}>${esc(v)}</option>`).join('')
const options=(a,val)=>opt(Object.fromEntries(a.map(t=>[t,t])),val)
const loadMore=(a,n=more)=>a.length>n?`<button class="btn pale load" data-act="load">عرض المزيد ${icon('ChevronDown',18)}</button>`:''
function results(){
 let list=filterProps(q),mapped=list.filter(p=>p.lat&&p.lng),isMap=route==='map'
 return `<div class="resultTop"><div class="wrap"><h1>${isMap?'خريطة العقارات':'استكشف العقارات'}</h1>${searchBox()}</div></div><section class="wrap section results"><div class="spread toolbar"><h2>${nf(list.length)} ${list.length>2&&list.length<=10?"عروض":"عرض"}${q.mode==='rent'?' للإيجار':' للبيع'}</h2><div class="row"><button class="chip" data-act="saveQuery">${icon('Bookmark',17)}حفظ البحث</button><a class="chip" href="${href(isMap?'list':'map',q)}">${icon(isMap?'LayoutGrid':'Map',18)}${isMap?'القائمة':'الخريطة'}</a>
 <select aria-label="ترتيب العروض" id="sort">${opt({featured:'المختارة',new:'الأحدث',low:'الأقل سعراً',high:'الأعلى سعراً',large:'الأكبر مساحة',fair:'الأفضل مقارنة بالتقدير'},q.sort)}</select></div></div>
 <div class="chips tags">${['area','beds','photos','neg','feature','maxBeds','advertiser'].map(k=>q[k]?`<button class="chip" data-act="removeFilter" data-id="${k}">${esc(({area:area(+q.area)+' فأكثر',beds:q.beds+' غرف فأكثر',photos:'بالصور',neg:'قابل للتفاوض',feature:q.feature,advertiser:q.advertiser,maxBeds:'حتى '+q.maxBeds+' غرف'})[k])} ${icon('X',14)}</button>`:'').join('')}${Object.keys(q).length?'<a class="link" href="#/list">مسح الفلاتر</a>':''}</div>
 ${isMap&&list.length?`<p>${mapped.length} من أصل ${list.length} عرض لها إحداثيات منشورة. المواقع تقريبية.</p>${mapped.length?'<div id="map"></div>':''}`:''}
 ${list.length?cards(list.slice(0,more))+loadMore(list):empty(q.mode==='rent'?'لا توجد عروض إيجار مطابقة':'ما لقينا عقار بهذي المواصفات','جرّب تغيير المدينة أو توسيع نطاق السعر، أو تواصل مع المكتب.')} </section>`
}
const scrollMemory=new Map()
let activeHash=''
function render(keep=false){
 if(!keep&&activeHash)scrollMemory.set(activeHash,{y:scrollY,n:more})
 modal.close();closeChat();$('#notice').classList.remove('show');cleanupPage()
 let [path,qs]=(location.hash.slice(1)||location.pathname+location.search).split('?')
 let [,r,id]=path.split('/');if(!Object.hasOwn(labels,r))r=''
 route=r;q=Object.fromEntries(new URLSearchParams(qs));draft={...q}
 if(!keep)more=12
 if(!location.hash&&route&&location.protocol!=='file:')history.replaceState(null,'','/'+href(route+(id?'/'+encodeURIComponent(id):''),q))
 let prev=scrollMemory.get(location.hash);if(!keep&&prev&&['list','map','requests'].includes(route))more=prev.n;activeHash=location.hash||'#/';document.body.classList.toggle('landing',!route)
 header()
 let property=route==='listing'?props.find(p=>p.ref===id||String(p.id)===id):null
 document.title=(property?nameOf(property)+'، '+property.city:labels[route]||'عقارك، بقيمته الحقيقية')+' | هامة العقار'
 if(!route)document.title='هامة العقار | عقارك، بقيمته الحقيقية'
 main.innerHTML=route==='listing'?detail(property):({list:results,map:results,market:marketPage,district:districtPage,requests:requestsPage,sell:()=>estimatePage(true),value:()=>estimatePage(false),saved:savedPage,about:infoPage,privacy:infoPage,'contact-us':infoPage}[route]||home)()
 setupPage(property)
 if(!keep){let y=prev&&history.state?.resume?prev.y:0;window.scrollTo(0,y);main.focus({preventScroll:true});history.replaceState({resume:true},'')}
}
document.addEventListener('click',e=>{
 let a=e.target.closest('a');if(a?.classList.contains('skip')){e.preventDefault();main.focus();return}
 if(a?.hash&&a.getAttribute('href').startsWith('#/')){modal.close();closeChat();if(a.hash===location.hash){e.preventDefault();render();window.scrollTo(0,0)}return}
 const el=e.target.closest('[data-act]')
 if(!el){if(e.target===modal&&!modal.matches(':hover'))modal.close();return}
 let {act,id}=el.dataset
 switch(act){
 case 'menu':pop('القائمة',`<nav class="mobnav">${[...navs,...['map','requests','saved'].map(k=>[k,labels[k]])].map(navLink).join('')}${out(original+'/login','تسجيل الدخول')}</nav>`);break
 case 'close':modal.close();break
 case 'mode':if(id==='sell'){go('sell');break}draft.mode=id;refreshSearch();break
 case 'go':go(route==='map'?'map':'list',draft);break
 case 'field':chooseField(id);break
 case 'picktype':draft.type=id;refreshSearch();modal.close();break
 case 'cap':$('#filterform').elements.max.value=id;$('#filterform').elements.max.setCustomValidity('');break
 case 'clearfields':$$('input',modal).forEach(x=>{if(x.type==='checkbox')x.checked=false;else x.value='';x.setCustomValidity('')});break
 case 'favorite':{let on=!favorite(id);if(save('saved',on?[id,...get('saved')]:get('saved').filter(k=>k!==id))){$$('.favorite').filter(x=>x.dataset.id===id).forEach(x=>x.setAttribute('aria-pressed',on));toast(on?'أُضيف العقار للمحفوظة':'أُزيل العقار من المحفوظة');if(route==='saved')render(true)}break}
 case 'cycle':{let p=byRef(id),i=((+el.dataset.i||0)+1)%p.photos.length;el.dataset.i=i;el.closest('.art').querySelector('img').src=pic(p.photos[i]);$('bdi',el).textContent=(i+1)+' / '+p.photos.length;break}
 case 'removeFilter':delete q[id];go(route,q);break
 case 'load':{let y=scrollY;more+=12;render(true);scrollTo(0,y);break}
 case 'saveQuery':{let saved=get('searches');if(!saved.some(t=>t.url===href('list',q)))save('searches',[{url:href('list',q),count:filterProps(q).length},...saved]);toast('البحث محفوظ على هذا الجهاز');break}
 default:pageAction(act,id,el)
 }
})
if('scrollRestoration' in history)history.scrollRestoration='manual'
window.addEventListener('hashchange',()=>render())
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){closeChat();$('.maxmap .maptools button')?.click()}})
footer();setupChat();render()
