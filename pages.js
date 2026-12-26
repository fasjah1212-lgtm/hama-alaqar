'use strict';
const numberField=(name,label,v='',min=0,max=1e10,required=false,step='1')=>`<label>${label}<input type="number" name="${name}" value="${esc(v)}" min="${min}" max="${max}" step="${step}" inputmode="${step==='1'?'numeric':'decimal'}" ${required?'required':''} placeholder="غير محدد…"></label>`
const selectField=(name,label,options)=>`<label>${label}<select name="${name}">${options}</select></label>`
const info=(label,value)=>`<div class="stat"><small>${label}</small><strong>${esc(value)}</strong></div>`
const source='المصدر حسب هامة العقار هو بيانات وزارة العدل المفتوحة لصفقات البيع السكنية في آخر أربعة أرباع متاحة. الأرقام استرشادية وليست تقييماً معتمداً.'
const districtUrl=(city,district)=>href('district',{city,district})
const delta=d=>d[2]==null?'—':`<bdi class="${d[2]<0?'down':'up'}">${d[2]>0?'+':''}${d[2]}%</bdi>`
const linkText=t=>esc(t).replace(/https:\/\/[^\s<]+/g,v=>`<a href="${v}" target="_blank" rel="noreferrer">فتح الرابط المرفق ↖</a>`)
let currentMap,loaded={},imageIndex=0,detailItem,files=[],previewUrls=[],valuation,point
function cleanupPage(){
 currentMap?.remove();currentMap=null;imageIndex=0;detailItem=null;point=null
 previewUrls.forEach(u=>URL.revokeObjectURL(u));previewUrls=[];files=[]
}
function lazy(src){
 return loaded[src]||=new Promise((res,rej)=>{let s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s)})
}
async function mapInit(items,pick=false){
 let el=$('#map');if(!el)return
 if(!$('#leaf'))document.head.insertAdjacentHTML('beforeend','<link id="leaf" rel="stylesheet" href="assets/leaflet.css">')
 try{await lazy('assets/leaflet.js')}catch{el.textContent='تعذّر فتح الخريطة. تصفّح العقارات من القائمة.';return}
 if(!el.isConnected||currentMap)return
 let map=currentMap=L.map(el,{scrollWheelZoom:false}),pins=items.filter(p=>p.lat&&p.lng)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
 let bounds=pins.map(p=>[p.lat,p.lng])
 if(bounds.length)map.fitBounds(bounds,{padding:[45,40],maxZoom:15})
 else map.setView([24.71,46.68],6)
 let layer=L.layerGroup().addTo(map),perMeter=false
 function draw(){
  layer.clearLayers()
  let groups=[]
  for(let p of pins){
   let pt=map.latLngToLayerPoint([p.lat,p.lng]),group=groups.find(g=>Math.abs(g.pt.x-pt.x)<93&&Math.abs(g.pt.y-pt.y)<38)
   if(group)group.items.push(p)
   else groups.push({pt,items:[p]})
  }
  for(let g of groups){
   let p=g.items[0],n=g.items.length,mark=n>1?n+(n>10?' عرض':' عروض'):p.price?nf(perMeter?p.price/p.area:p.price):'على السوم'
   let marker=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'pin'+(n>1?' cluster':''),html:'<span dir="rtl">'+mark+'</span>',iconSize:[88,30]}),title:n>1?'تكبير المجموعة':nameOf(p)}).addTo(layer)
   if(n>1&&map.getZoom()<18)marker.on('click',()=>{let zoom=map.getZoom();map.fitBounds(g.items.map(o=>[o.lat,o.lng]),{padding:[65,50],maxZoom:18,animate:false});if(map.getZoom()<=zoom)map.setView([p.lat,p.lng],zoom+2)})
   else marker.bindPopup('<div class="pincards">'+g.items.map(o=>'<a class="mapCard" href="#/listing/'+o.ref+'">'+photo(o)+'<strong>'+esc(nameOf(o))+'</strong><br>'+price(o)+' · '+area(o.area)+'<br>عرض التفاصيل ←</a>').join('')+'</div>',{minWidth:178})
  }
 }
 map.on('zoomend',draw);draw()
 if(!pick&&route==='map'){
  let bar=L.control({position:'topright'}),measuring=false,line=L.polyline([],{color:'#17284a',weight:3}).addTo(map)
  bar.onAdd=()=>{
   const div=L.DomUtil.create('div','maptools')
   div.dir='rtl'
   div.innerHTML='<button aria-label="تكبير الخريطة">'+icon('Expand',18)+'</button><button>سعر المتر</button><button>قياس</button><output></output>'
   let [expand,meter,measure]=div.querySelectorAll('button'),out=div.querySelector('output')
   L.DomEvent.disableClickPropagation(div)
   expand.onclick=()=>{el.classList.toggle('maxmap');expand.innerHTML=icon(el.classList.contains('maxmap')?'X':'Expand',18);expand.setAttribute('aria-label',el.classList.contains('maxmap')?'تصغير الخريطة':'تكبير الخريطة');map.invalidateSize()}
   meter.onclick=()=>{perMeter=!perMeter;meter.textContent=perMeter?'السعر الكلي':'سعر المتر';draw()}
   measure.onclick=()=>{measuring=!measuring;line.setLatLngs([]);out.textContent=measuring?'حدّد نقطتين':'';measure.textContent=measuring?'إنهاء القياس':'قياس';el.classList.toggle('measuring',measuring)}
   map.on('click',e=>{if(!measuring)return;let pts=line.getLatLngs();if(pts.length===2)pts=[];pts.push(e.latlng);line.setLatLngs(pts);out.textContent=pts.length<2?'حدّد النقطة الثانية':nf(pts[0].distanceTo(pts[1]))+' متر'})
   return div
  }
  bar.addTo(map)
 }

 let chosen
 if(pick)map.on('click',e=>{chosen?.remove();point=[e.latlng.lat.toFixed(6),e.latlng.lng.toFixed(6)];chosen=L.circleMarker(e.latlng,{color:'#17284a',fillColor:'#d2b06a',fillOpacity:1}).addTo(map);$('#coords').textContent='تم تحديد الموقع '+point.join('، ')})
 let errors=0
 map.eachLayer(l=>{if(l instanceof L.TileLayer)l.on('tileerror',()=>{if(++errors===3&&el.isConnected)el.insertAdjacentHTML('afterend','<p class="small">تعذّر تحميل بعض أجزاء الخريطة. تحقّق من اتصال الإنترنت.</p>')})})
 setTimeout(()=>{if(currentMap===map)map.invalidateSize()},220)
}
const compact=(p)=>`<a class="compact" href="#/listing/${p.ref}">${photo(p)}<span><b>${esc(nameOf(p))}</b><small>${p.city} · ${area(p.area)}${p.beds?' · '+nf(p.beds)+' غرف':''}</small><strong>${price(p)}</strong></span>${icon('ChevronLeft',18)}</a>`
function detail(p){
 if(!p)return empty('العقار غير متاح','تعذّر العثور على رقم الإعلان.')
 detailItem=p
 let gallery=p.photos.length?`<div class="gallery"><button data-act="zoom" class="lead" aria-label="تكبير الصورة">${photo(p,0,true)}</button><button class="round expand" data-act="zoom" aria-label="عرض الصور">${icon('Expand')}</button>${galleryNav(p)}</div><div class="thumbs">${p.photos.map((s,i)=>`<button data-act="thumb" data-id="${i}" aria-label="الصورة ${i+1}" aria-pressed="${i===0}"><img src="${pic(s)}" width="94" height="70" alt="" loading="lazy"></button>`).join('')}</div>`:`<div class="gallery">${photo(p)}</div>`
 let related=ordered.filter(x=>x.ref!==p.ref&&p.city===x.city).sort((a,b)=>(b.type===p.type)-(a.type===p.type)).slice(0,3)
 return `<section class="wrap section detail"><div class="spread sectionHead"><a class="link" href="#/list">${icon('ArrowRight')}كل العقارات</a><div class="row">${heart(p.ref)}<button data-act="share" class="round" aria-label="مشاركة">${icon('Share2',19)}</button></div></div>
 <div class="columns"><div>${gallery}<div class="panel stack"><h2>تفاصيل العقار</h2><div class="metrics">${info('المساحة',area(p.area))}${p.beds?info('الغرف',nf(p.beds)):''}${p.floor?info('الدور',p.floor):''}${p.condition?info('الحالة',p.condition):''}${info('المعلن',p.advertiser)}${info('قابل للتفاوض',p.negotiable?'نعم':'لا')}${p.price?info('سعر المتر',money(p.price/p.area)):''}</div><h3>وصف المعلن</h3><div class="long">${linkText([p.desc,p.spec].filter(Boolean).join('\n')||'لم يضف المعلن وصفاً.')}</div><p class="small">تاريخ الإعلان حسب الموقع الأصلي · ${esc(p.posted)}</p></div>
 ${p.lat&&p.lng?`<div class="panel"><h2>الموقع التقريبي</h2><div id="map" class="smallmap"></div>${out('https://maps.google.com/?q='+p.lat+','+p.lng,'الاتجاهات')}</div>`:''}
 ${p.price?`<div class="panel stack"><h2>حاسبة القسط</h2><form class="triple" id="finance">${numberField('down','الدفعة الأولى ٪',20,0,100,true)}${numberField('years','عدد السنوات',20,1,40,true)}${numberField('rate','الربح السنوي ٪',5,0,100,true,'any')}</form><div id="payment"></div><p class="small">حساب تقريبي بناء على القيم المدخلة. لا يشمل الرسوم ولا يمثل عرض تمويل.</p></div>`:''}</div>
 <aside class="panel sticky stack"><div class="spread"><span class="tag">للبيع</span><bdi>${p.ref}</bdi></div><div><h1>${esc(nameOf(p))}</h1><p>${icon('MapPin',18)} ${p.city}</p></div><strong class="bigprice">${price(p)}</strong>
 ${p.fair?`<div class="hint">تقدير السوق · ${money(p.fair)}<p class="small">${p.est?'تقدير تقريبي من بيانات المدينة':'تقدير يستند إلى سعر المتر في الحي'}${p.price?'، والفرق عن التقدير '+nf(Math.abs(100*(p.price/p.fair-1)))+'٪ '+(p.price>p.fair?'أعلى':'أقل'):'، والمالك لم يحدد سعراً'}.</p></div>`:''}
 <div class="stack tight">${out(wa('السلام عليكم، أستفسر عن '+nameOf(p)+'، '+p.city+' رقم '+p.ref),icon('MessageCircle')+' تواصل عبر واتساب','btn')}<button class="btn pale" data-act="visit">${icon('CalendarDays')}طلب معاينة</button><button class="link" data-act="askProperty">${icon('Sparkles')}اسألني عن العقار</button>${out(original+'/contact?ref='+p.ref+'&subject='+encodeURIComponent(nameOf(p)),'راسل المكتب داخل المنصة')}</div>
 ${rowFor(p.city,p.district)?.[1]?`<a class="link" href="${districtUrl(p.city,p.district)}">دليل حي ${esc(p.district)} ${icon('ArrowLeft',17)}</a>`:''}</aside></div>
 ${related.length?`<div class="section">${title('عقارات في '+p.city)}<br>${cards(related)}</div>`:''}</section>`
}
function galleryNav(p){return p.photos.length>1?`<button class="round prev" data-act="prev" aria-label="الصورة السابقة">${icon('ChevronRight')}</button><button class="round next" data-act="next" aria-label="الصورة التالية">${icon('ChevronLeft')}</button><span class="frame" dir="ltr">${imageIndex+1} / ${p.photos.length}</span>`:''}
function showImage(i){
 const p=detailItem;imageIndex=(i+p.photos.length)%p.photos.length
 $$('.gallery img').forEach(img=>img.src=pic(p.photos[imageIndex]))
 $$('.frame').forEach(s=>s.textContent=(imageIndex+1)+' / '+p.photos.length)
 $$('.thumbs button').forEach((b,k)=>b.setAttribute('aria-pressed',k===imageIndex))
 if(!modal.open)$$('.thumbs button')[imageIndex]?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function marketPage(){
 let city=priced.includes(q.city)?q.city:priced[0],list=bestDistricts(city),top=list.slice(0,12),fast=top.filter(r=>r[2]!=null).sort((a,b)=>b[2]-a[2])[0]
 return pageHead('مؤشرات السوق','تابع أسعار الأحياء وقارن حركة البيع في '+priced.length+' مدينة.')+`<section class="wrap section stack">
 <div class="pair">${selectField('marketCity','المدينة',options(priced,city))}<label>ابحث عن حي<input type="search" id="districtFind" placeholder="اكتب اسم الحي…" autocomplete="off"></label></div>
 <div class="triple metrics">${info('متوسط سعر المتر',money(top.reduce((s,r)=>s+r[1],0)/top.length))}${info('صفقات سكنية',nf(top.reduce((s,r)=>s+r[3],0)))}${fast?info('أعلى تغيّر سنوي',fast[0]+'  '+fast[2]+'٪'):''}</div>
 <p>المؤشرات لأكثر ${top.length} أحياء نشاطاً في ${city} وفق عدد الصفقات المسجّلة.</p>
 <div class="panel"><h2>سعر المتر حسب الحي</h2><div id="marketRows">${marketRows(city,list)}</div></div>
 <p class="small">${source}</p>${out(planning(city),'خرائط التخطيط وأرقام القطع')}</section>`
}
function planning(city){if(['بريدة','عنيزة','الرس','البكيرية','المذنب','رياض الخبراء','الأسياح','بقعاء'].includes(city))return 'https://gis.qassim.gov.sa/QMENEW/'
 if(['الدمام والخبر','القطيف','الجبيل','الخفجي'].includes(city))return 'https://apps.apple.com/app/id1237574491'
 return {'الرياض':'https://mapservice.alriyadh.gov.sa/geoportal/geomap','جدة':'https://maps.jeddah.gov.sa/','المدينة المنورة':'https://geomed.amana-md.gov.sa/Portal/apps/sites/#/home?&locale=ar'}[city]||'https://momah.gov.sa/ar/e-services/urban-maps'}
function marketRows(city,list){
 let max=Math.max(...list.map(x=>x[1]))
 return `<div class="marketrow small"><span>الحي</span><span>سعر المتر</span><span>التغير السنوي</span><span>الصفقات</span></div>`+list.map(d=>`<a class="marketrow" href="${districtUrl(city,d[0])}"><b>${esc(d[0])}</b><span>${money(d[1])}<i style="width:${d[1]/max*95}%"></i></span><span>${delta(d)}</span><span>${d[3]>0?nf(d[3]):'تقديري'}</span>${icon('ChevronLeft',17)}</a>`).join('')+(!list.length?'<p>لا يوجد حي مطابق في هذه المدينة.</p>':'')
}
function districtPage(){
 let city=market[q.city]?q.city:'الرياض',d=rowFor(city,q.district)||bestDistricts(city)[0]
 if(!d)return empty('الحي غير متاح','اختر مدينة أخرى.','market','مؤشرات السوق')
 let matched=filterProps({city,district:d[0]}),near=bestDistricts(city).filter(x=>x!==d).sort((a,b)=>Math.abs(a[1]-d[1])-Math.abs(b[1]-d[1])).slice(0,5)
 return pageHead('حي '+d[0]+'، '+city,d[3]<0?'الصفقات غير كافية. نعرض تقديراً من بيانات المدينة.':'دليل أسعار الحي والصفقات المسجّلة')+`<section class="wrap section stack">
 <div class="metrics triple">${info('سعر المتر',money(d[1]))}${info('التغيّر السنوي',d[2]===null?'—':d[2]+'٪')}${info('الصفقات',d[3]>0?nf(d[3]):'—')}</div>
 <div class="panel stack"><h2>تقديرات لعقارات جديدة</h2><div class="metrics">${[['land',400],['apt',150],['floor',250],['villa',300]].map(([type,a])=>info(types[type]+' · '+area(a),money(estimate(city,d[0],type,a)?.total||0))).join('')}</div><a class="link" href="${href('value',{city,district:d[0]})}">قيّم عقارك ${icon('ArrowLeft')}</a></div>
 <div class="panel" id="history" data-city="${city}" data-district="${esc(d[0])}">جارٍ تحميل الصفقات…</div>
 ${matched.length?`<div class="spread">${title('عروض الحي')}<a class="link" href="${href('list',{city,district:d[0]})}">كل العروض</a></div>${cards(matched.slice(0,3))}`:'<p>ما فيه عروض منشورة لهذا الحي حالياً.</p>'}
 ${near.length?`<div class="panel"><h2>أحياء بسعر قريب</h2>${marketRows(city,near)}</div>`:''}
 <p>${source}</p>${out(planning(city),'خرائط التخطيط')}</section>`
}
async function historyChart(el){
 let {city,district}=el.dataset
 try{await lazy('deals.js')
 let data=deals[city],rec=data&&data[Object.keys(data).find(k=>same(k,district))],qu=rec?.q||[],ds=rec?.d||[],max=Math.max(...qu.map(x=>x[1]))
 el.innerHTML=`<h2>تطوّر سعر المتر</h2>${qu.length>1?`<div class="plot" dir="ltr">${qu.map(([t,v])=>`<div><b>${nf(v)}</b><i style="height:${v/max*118}px"></i>${t}</div>`).join('')}</div><p class="small">بالريال للمتر حسب الربع، من الشريحة الأدنى 30٪ من الصفقات السكنية لتقريب سعر الأرض.</p>`:'<p>لا تتوفر بيانات كافية لرسم تطور السعر.</p>'}
 ${ds.length?`<h3>صفقات البيع المسجّلة</h3><p class="small">تشمل الأراضي والمباني دون تمييز.</p><div class="scrollTable"><table><thead><tr><th>التاريخ</th><th>المساحة</th><th>السعر</th><th>المتر</th></tr></thead><tbody>${ds.map(([t,a,v])=>`<tr><td>${t}</td><td>${area(a)}</td><td>${money(v)}</td><td>${a?money(v/a):'—'}</td></tr>`).join('')}</tbody></table></div>`:''}`
 }catch{el.textContent='تعذّر تحميل سجل الصفقات.'}
}
function requestsPage(){
 let list=requests.filter(x=>(!q.city||q.city===x.city)&&(!q.type||q.type===x.type)&&(!q.district||matches(x.district,q.district)))
 let range=(a,b,fmt)=>[a?'من '+fmt(a):'',b?'حتى '+fmt(b):''].filter(Boolean).join(' ')||'غير محدد'
 return pageHead('طلبات الشراء','عندك عقار يطابق أحد الطلبات؟ تواصل مع المكتب ليوصلك بالمشتري.')+`<section class="wrap section stack"><form class="pair" id="wanted">${selectField('city','المدينة',opt({'':'كل المدن'},q.city)+options([...new Set(requests.map(x=>x.city))],q.city))}${selectField('type','نوع العقار',opt({'':'جميع الأنواع',...types},q.type))}</form><div class="spread"><h2>${nf(list.length)} طلب شراء</h2><a class="link" href="#/requests">جميع الطلبات</a></div><div class="wanted">${list.slice(0,more).map(p=>`<article class="panel stack"><div class="spread"><span class="tag">${p.city} · ${p.advertiser}</span><bdi>${p.ref}</bdi></div><h3>مطلوب ${types[p.type]} في ${esc(p.district)}</h3><div>${info('الميزانية',range(p.budgetMin,p.budgetMax,money))}${info('المساحة',range(p.areaMin,p.areaMax,area))}${p.beds?nf(p.beds)+' غرف':''}</div><p class="long">${esc([p.desc,p.spec].filter(Boolean).join('\n'))}</p><p class="small">${esc(p.posted)} · ${esc(p.urgency)}</p>${out(wa('عندي عقار يناسب الطلب '+p.ref+' في '+p.city),'عندي عقار يناسب الطلب')}</article>`).join('')}</div>${loadMore(list)}</section>`
}

function estimatePage(sell){
 let allowed=sell?cities:priced,city=allowed.includes(q.city)?q.city:'الرياض',district=rowFor(city,q.district)?.[0]||bestDistricts(city)[0]?.[0]||market[city][0]?.[0]||''
 if(city==='الرياض'&&!q.district)district=sell?'الملقا':'النرجس'
 let selected=sell?types:Object.fromEntries(Object.entries(types).filter(([t])=>units[t]))
 return pageHead(sell?'اعرض عقارك':'كم يسوى عقارك اليوم؟',sell?'جهّز طلب تسويق عقارك للبيع أو الإيجار مع مكتب هامة العقار.':'احصل على تقدير مجاني مبني على بيانات صفقات الحي.')+`<section class="wrap section columns formpage">
 <form id="estimate" class="stack">
 ${sell?`<a class="link" href="#/requests">${icon('ClipboardList')}استعرض طلبات الشراء ${icon('ArrowLeft',17)}</a>`:''}
 <div class="panel stack"><h2>بيانات العقار</h2><div class="pair">${sell?selectField('mode','نوع العرض',opt({buy:'بيع',rent:'إيجار'},q.mode)):''}${selectField('type','نوع العقار',opt(selected,q.type))}${selectField('city','المدينة',options(allowed,city))}<label>الحي<input name="district" required list="districts" autocomplete="off" maxlength="90" value="${esc(district)}"><datalist id="districts">${options(market[city].map(r=>r[0]))}</datalist></label>${numberField('area','المساحة (م²)',+q.area||(sell?350:400),1,2000000,true,'any')}${sell?numberField('beds','الغرف',q.beds||'',0,100):''}${numberField('age','عمر العقار بالسنوات',q.age==null?(sell?0:5):+q.age,0,200,true)}${selectField('cost','التشطيب',opt({2000:'عادي · 2,000 ر.س للمتر',2500:'فاخر · 2,500 ر.س للمتر'},q.cost))}${sell?numberField('price','السعر المطلوب (ر.س)',+q.price||'',1,1e11,false):''}</div>
 ${sell?'<label>وصف العقار<textarea name="desc" maxlength="1000" rows="3" placeholder="مثلاً، واجهة شمالية، مدخل مستقل…"></textarea></label>':''}
 <details id="pick"><summary>حدّد الموقع على الخريطة (اختياري)</summary><div class="smallmap" id="map"></div><p id="coords" class="small">اضغط على موقع العقار لتحديده.</p></details></div>
 <div id="mobileEstimate"></div>
 ${sell?`<div class="panel stack"><h2>صور العقار</h2><p>اختر حتى 8 صور للعقار للمعاينة. أرفقها بنفسك عند الانتقال إلى واتساب، ولا تُرفق صورة الصك.</p><input type="file" accept="image/jpeg,image/png,image/webp" id="files" aria-label="صور العقار" multiple><div class="chips" id="preview"></div><div id="adPreview"></div></div>
 <div class="panel stack"><h2>طلب عقد الوساطة</h2><p>يفوّض المالك المكتب بتسويق العقار. تُحدّد العمولة والمدة والحصرية في العقد قبل توقيعه. يجهّز المكتب العقد للتوثيق عبر منصة الهيئة العامة للعقار، وبعد موافقتك عبر نفاذ وإصدار رخصة الإعلان يُنشر العقار.</p>
 <div class="pair"><label>الاسم الكامل<input name="owner" required maxlength="80" autocomplete="name"></label><label>رقم الجوال<input dir="ltr" name="phone" type="tel" inputmode="tel" placeholder="05xxxxxxxx" required pattern="(05|\\+9665|9665)[0-9٠-٩]{8}" autocomplete="tel"></label>
 ${selectField('role','صفتك',options(['مالك العقار','وكيل عن المالك']))}${selectField('contract','نوع العقد',options(['غير حصري','حصري لهامة العقار']))}</div>
 <label class="row"><input name="agree" type="checkbox" required>أرغب في إعداد طلب وساطة وأفهم أن العقد لا ينفذ إلا بعد التوثيق والموافقة عبر نفاذ.</label>
 <button class="btn" type="submit">مراجعة الطلب ${icon('ArrowLeft')}</button><p class="small">الإرسال إلى المكتب عبر واتساب بعد المراجعة. يمكنك إكمال بيانات الصك في ${out(original+'/sell','نموذج المنصة الأصلي')}.</p></div>`:''}
 </form><aside id="estimateResult" class="panel sticky stack"></aside></section>`
}
function updateEstimate(){
 let form=$('#estimate'),v=Object.fromEntries(new FormData(form)),sell=route==='sell',rent=v.mode==='rent'
 let e=estimate(v.city,v.district,v.type,+v.area,+v.age,+v.cost)
 let total=e&&Math.round(e.total*(rent?v.type==='villa'?.042:.055:1))
 let name=types[v.type]+' في '+v.district+'، '+v.city+' · '+area(+v.area)
 valuation={name,total,params:{city:v.city,district:v.district,type:v.type,area:v.area,age:v.age,cost:v.cost,price:total}}
 if(sell)$('#adPreview').innerHTML=`<div class="hint"><small>معاينة الإعلان</small><h3>${esc(name)}</h3>${rent?'للإيجار':'للبيع'} · ${+v.price?money(+v.price):total?money(total)+' (مقترح)':'على السوم'} <p>${esc(v.desc)}</p></div>`
 $('#estimateResult').innerHTML=`<h2>${sell?'السعر المقترح':'القيمة التقديرية'}</h2>`+(e&&+v.area>0&&+v.age>=0?`<div><strong class="bigprice">${money(total)}</strong>${rent?' سنوياً':''}<p>${esc(name)}</p></div>
 <div class="hint">${sell&&!rent?'نطاق البيع السريع':'النطاق المتوقع'}<br><b>${money(total*(sell?.95:.93))} إلى ${money(total*(sell?1.04:1.07))}</b></div>
 ${info('سعر المتر '+(e.est?'التقديري للمدينة':'في الحي'),money(e.row[1]))}${info('قيمة الأرض',money(e.land))}${e.build?info('قيمة البناء بعد خصم العمر',money(e.build)):''}
 <p class="small">${e.est?'لا توجد صفقات كافية، فاستُخدم تقدير المدينة.':'عدد الصفقات في الحي '+nf(e.row[3])+'.'} ${source}</p>
 ${!sell?`<a class="btn" href="${href('sell',valuation.params)}">اعرض عقارك بهذا السعر</a><div class="spread"><button type="button" class="link" data-act="report">${icon('Bookmark')}حفظ التقرير</button><button type="button" class="link" data-act="shareValue">${icon('Share2')}مشاركة</button></div>`:`<button type="button" class="btn pale" data-act="usePrice">استخدم السعر المقترح</button>`}`:'<p>اختر حياً من القائمة ونوعاً له بيانات تقدير، وأدخل مساحة موجبة. إذا لم تتوفر بيانات يمكنك التواصل مع المكتب.</p>'+actions('contact-us','تواصل معنا'))
}
function estimateSetup(){
 let form=$('#estimate'),c=form.elements.city
 if(route==='sell'&&innerWidth<=950)$('#mobileEstimate').append($('#estimateResult'))
 form.oninput=e=>{
 if(e.target===c){
 let names=market[c.value].map(d=>d[0]);$('#districts').innerHTML=options(names)
 form.elements.district.value=bestDistricts(c.value)[0]?.[0]||names[0]||''
 if(currentMap){currentMap.remove();currentMap=null;point=null;$('#coords').textContent='اضغط على موقع العقار.';mapInit(props.filter(p=>p.city===c.value),true)}
 }
 updateEstimate()
 }
 form.elements.district.onfocus=e=>e.target.select()
 $('#pick').ontoggle=e=>{if(e.target.open){if(currentMap)currentMap.invalidateSize();else mapInit(props.filter(p=>p.city===c.value),true)}}
 if($('#files'))$('#files').onchange=e=>{
 files=[...files,...e.target.files].filter(f=>/^image\/(png|jpeg|webp)$/.test(f.type))
 if(files.length>8)toast('اختر 8 صور كحد أقصى')
 files=files.slice(0,8);e.target.value='';filePreview()
 }
 form.onsubmit=e=>{
 e.preventDefault();if(route!=='sell')return updateEstimate()
 let v=Object.fromEntries(new FormData(form))
 let summary=['طلب وساطة عقارية من هامة العقار',valuation.name,v.mode==='rent'?'إيجار':'بيع',v.price?'المطلوب '+money(+v.price):'لم أحدد السعر',v.beds&&v.beds+' غرف','العمر '+v.age+' سنة','التشطيب '+(v.cost==='2500'?'فاخر':'عادي'),v.desc,point?.join(', '),v.owner,v.phone,v.role,v.contract].filter(Boolean).join('\n')
 pop('مراجعة طلب الوساطة',`<div class="stack"><div class="long">${esc(summary)}</div><p>أرفق صور العقار في محادثة واتساب. لن يُنشر العقار تلقائياً.</p>${out(wa(summary),'فتح واتساب لإرسال الطلب','btn')}</div>`)
 }
 updateEstimate()
}
function filePreview(){
 previewUrls.forEach(s=>URL.revokeObjectURL(s));previewUrls=files.map(f=>URL.createObjectURL(f))
 $('#preview').innerHTML=previewUrls.map((u,i)=>`<button type="button" class="remove" data-act="removePhoto" data-id="${i}" aria-label="حذف الصورة"><img width="92" height="82" src="${u}" alt="">${icon('X',18)}</button>`).join('')
}
function savedPage(){
 let saved=get('saved').map(byRef).filter(Boolean),reports=get('reports'),searches=get('searches')
 let compare=saved.length>1?`<div class="scrollTable"><table><thead><tr><th>مقارنة</th>${saved.map(p=>`<th>${esc(nameOf(p))}</th>`).join('')}</tr></thead><tbody>${[['السعر',p=>price(p)],['المساحة',p=>area(p.area)],['الغرف',p=>p.beds||'—'],['المدينة',p=>p.city],['سعر المتر',p=>p.price?money(p.price/p.area):'—']].map(([k,fn])=>`<tr><th>${k}</th>${saved.map(p=>`<td>${fn(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''
 return pageHead('المحفوظة','عقاراتك وبحوثك وتقارير التقييم محفوظة على هذا الجهاز.')+`<section class="wrap section stack">
 ${saved.length?cards(saved):empty('ما حفظت أي عقار بعد','اضغط على القلب في بطاقة العقار لحفظه ومقارنته هنا.')}${compare}
 ${[['searches','بحوثي',searches],['reports','تقارير التقييم',reports]].map(([key,t,list])=>`<div class="panel"><h2>${t}</h2>${list.length?list.map((v,i)=>{
 let s=Object.fromEntries(new URLSearchParams(v.url.split('?')[1])),n=filterProps(s).length
 return `<div class="spread savedRow"><a href="${esc(v.url)}">${esc(v.name||[s.mode==='rent'?'إيجار':'شراء',types[s.type],s.city,s.district,s.text,s.min?'من '+money(+s.min):'',s.max?'حتى '+money(+s.max):'',s.beds?s.beds+' غرف فأكثر':'',s.area?area(+s.area)+' فأكثر':''].filter(Boolean).join(' · '))} <b>${v.total?money(v.total):n+' عرض'+(n>v.count?' · عروض جديدة':'')}</b></a><button class="round" data-act="deleteSaved" data-key="${key}" data-id="${i}" aria-label="حذف">${icon('Trash2',18)}</button></div>`
 }).join(''):'<p>لم تُحفظ عناصر بعد.</p>'}</div>`).join('')}
 <div class="chips">${out(original+'/login','تسجيل الدخول إلى المنصة') }${out(original+'/chats','محادثاتي ومواعيدي')}${out(original+'/inbox','رسائلي مع المكتب')}</div></section>`
}
const aboutText='هامة العقار منصة عقارية سعودية للبيع والشراء والإيجار، يديرها مكتب هامة العقار للوساطة العقارية. هدفنا إن كل عقار ينعرض بقيمته الحقيقية، وإن المشتري والبائع يشوفون الأرقام بوضوح قبل ما يقررون.'
const privacyText='تبقى المفضلة وعمليات البحث المحفوظة وتقارير التقدير على متصفحك. يعالج «اسألني» أسئلتك على جهازك دون إرسالها إلى خدمات خارجية. تُعرض صور طلب التسويق محلياً حتى تغادر الصفحة. لا تُرفق الصور تلقائياً عند فتح واتساب.'
function infoPage(){
 const content=route==='about'?`<img class="wideimage" src="assets/district.webp" width="1152" height="480" alt="حي سكني"><h2>هامة العقار</h2><p>${aboutText}</p><h3>شفافية السعر</h3><p>نقارن السعر المطلوب بتقدير يستند إلى بيانات الحي حيثما تتوفر.</p><h3>تسويق العقار</h3><p>يسوّق المكتب العقارات بعقد وساطة موثّق في منصة الهيئة العامة للعقار وبرخصة إعلان نظامية.</p><h3>خدمة المكتب</h3><p>يتابع معك فريق هامة العقار من أول سؤال إلى توقيع العقد.</p>${actions('contact-us','تواصل معنا','Phone')}`:route==='privacy'?`<h2>البيانات على جهازك</h2><p>${privacyText}</p><h3>التواصل والروابط</h3><p>إذا اخترت فتح واتساب ينتقل نص الطلب للتطبيق لتراجعه وترسله. عند عرض الخريطة يطلب المتصفح أجزاءها من OpenStreetMap. تستخدم خدمات الدخول والمراسلة في المنصة الأصلية سياساتها الخاصة.</p>${out(original+'/privacy','سياسة الحساب والمراسلات والحذف في المنصة الأصلية')}<h3>حذف البيانات</h3><p>يمكنك إزالة العناصر من صفحة المحفوظة أو مسح بيانات الموقع من متصفحك. لطلب حذف الحساب الأصلي تواصل مع المكتب.</p>${out(original+'/contact?ref=delete-account','طلب حذف الحساب')}<h3>مصادر الأسعار</h3><p>${source}</p>`:`<h2>تواصل مع مكتب هامة العقار</h2><p>اختر الطريقة اللي تناسبك للاستفسار عن عرض أو خدمة.</p><a href="tel:+966555138301" class="btn">${icon('Phone')}<bdi>055 513 8301</bdi></a>${out(wa('السلام عليكم، عندي استفسار عن خدمات هامة العقار.'),'راسلنا على واتساب','btn pale')}${out(original+'/contact','اكتب رسالة داخل المنصة')}${out(original+'/inbox','متابعة رسائلي مع المكتب')}${out('https://hamatalaqar.com/','hamatalaqar.com')}`
 return pageHead(labels[route])+`<section class="wrap section prose"><div class="panel stack">${content}</div></section>`
}
function setupPage(p){
 if($('#sort'))$('#sort').onchange=e=>go(route,{...q,sort:e.target.value})
 if(route==='map')mapInit(filterProps(q))
 if(p){
 mapInit([p]);let f=$('#finance')
 if(f){f.oninput=()=>{let {rate,down,years}=Object.fromEntries(new FormData(f)),v=p.price*(1-down/100),r=rate/1200,n=years*12,m=r?v*r/(1-(1+r)**(-n)):v/n
 $('#payment').innerHTML=f.checkValidity()?`<b class="bigprice">${money(m)} شهرياً</b><p>مبلغ التمويل ${money(v)} · إجمالي الأقساط ${money(m*n)}</p>`:'أدخل قيماً ضمن النطاق.'};f.oninput()}
 }
 if(route==='market'){
 let c=$('[name=marketCity]');c.onchange=()=>go('market',{city:c.value})
 $('#districtFind').oninput=e=>$('#marketRows').innerHTML=marketRows(c.value,bestDistricts(c.value).filter(r=>matches(r[0],e.target.value)))
 }
 if($('#history'))historyChart($('#history'))
 if($('#wanted'))$('#wanted').onchange=e=>go('requests',Object.fromEntries(new FormData(e.currentTarget)))
 if($('#estimate'))estimateSetup()
}
async function share(text,url){
 try{if(navigator.share&&location.protocol!=='file:'){await navigator.share({text,url});return}
 await navigator.clipboard.writeText(text+'\n'+url);toast('تم النسخ')}catch(e){if(e.name!=='AbortError')pop('مشاركة',`<textarea aria-label="رابط المشاركة" readonly>${esc(text+'\n'+url)}</textarea>`)}
}
function pageAction(act,id,el){
 let p=detailItem
 switch(act){
 case 'share':share(nameOf(p)+' · '+price(p)+' · '+p.ref,/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||location.protocol==='file:'?original+'/listing/'+p.id:location.href);break
 case 'shareValue':share(valuation.name+' · تقدير استرشادي '+money(valuation.total),location.protocol==='file:'?original+'/value':location.href.split('#')[0]+href('value',valuation.params));break
 case 'report':if(save('reports',[{name:valuation.name,total:valuation.total,url:href('value',valuation.params)},...get('reports')].slice(0,20)))toast('تم حفظ التقرير في المحفوظة');break
 case 'usePrice':$('#estimate').elements.price.value=valuation.total;updateEstimate();break
 case 'removePhoto':files.splice(+id,1);filePreview();break
 case 'deleteSaved':save(el.dataset.key,get(el.dataset.key).filter((_,i)=>i!==+id));render(true);break
 case 'thumb':showImage(+id);break
 case 'prev':showImage(imageIndex-1);break
 case 'next':showImage(imageIndex+1);break
 case 'zoom':pop(esc(nameOf(p)),`<div class="gallery">${photo(p,imageIndex,true)}${galleryNav(p)}</div>`,'lightbox');break
 case 'askProperty':openChat();sendQuestion('تفاصيل '+p.ref);break
 case 'visit':{
 let tomorrow=new Date(Date.now()+86400000).toLocaleDateString('sv-SE',{timeZone:'Asia/Riyadh'})
 pop('طلب معاينة',`<form class="stack" id="visit"><h3>${esc(nameOf(p))}</h3><label>تاريخ المعاينة<input name="date" type="date" min="${tomorrow}" required></label><label>الوقت المفضل بتوقيت الرياض<input name="time" type="time" required></label><p>يؤكّد المكتب الموعد بعد مراجعة الطلب عبر واتساب.</p><button class="btn">تجهيز الطلب</button></form>`)
 $('#visit').onsubmit=e=>{e.preventDefault();let v=Object.fromEntries(new FormData(e.target));pop('طلب معاينة',out(wa('السلام عليكم، أرغب في معاينة '+nameOf(p)+' '+p.ref+' يوم '+v.date+' الساعة '+v.time+' بتوقيت الرياض. هل الموعد متاح؟'),'إرسال الطلب عبر واتساب','btn full'))}
 break}
 }
}
document.addEventListener('keydown',e=>{if(modal.open&&modal.classList.contains('lightbox')&&['ArrowRight','ArrowLeft'].includes(e.key))showImage(imageIndex+(e.key==='ArrowRight'?-1:1))})
let touchX
document.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX},{passive:true})
document.addEventListener('touchend',e=>{let diff=e.changedTouches[0].clientX-touchX;if(e.target.closest('.gallery')&&detailItem?.photos.length>1&&Math.abs(diff)>60)showImage(imageIndex+(diff>0?1:-1))},{passive:true})


