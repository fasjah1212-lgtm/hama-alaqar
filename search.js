'use strict';
const {props,requests,cities,market,units}=DB;
const types={villa:'فيلا',apt:'شقة',land:'أرض',duplex:'دبلكس',floor:'دور',building:'عمارة',rest:'استراحة',farm:'مزرعة',shop:'محل',warehouse:'مستودع',showroom:'معرض'};
const aliases={villa:'فله|فيلا|فلل|فلا|فيللا|فيله|فيلات|بيت|منزل|villa',apt:'شقه|شقق|شقة|الشقق|apartment',land:'ارض|اراضي|اراض|ارضين|قطعه|قطعه ارض|land',building:'عماره|عماير|عمارات|مبني',floor:'دور|ادوار',duplex:'دبلكس|دوبلكس|دبلوكس',farm:'مزرعه|مزارع',rest:'استراحه|استراحات',shop:'محل|محلات',warehouse:'مستودع|مستودعات',showroom:'معرض|معارض'};
const cityAliases={'جده':'جدة','الدمام':'الدمام والخبر','الخبر':'الدمام والخبر','مكه':'مكة المكرمة','المدينه':'المدينة المنورة','ابها':'أبها وخميس مشيط','خميس مشيط':'أبها وخميس مشيط','بريده':'بريدة','riyadh':'الرياض','jeddah':'جدة','الاحسا':'الأحساء'};
const norm=s=>String(s||'').toLowerCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\u064b-\u065fـ\u200b-\u200f\u2060]/g,'').replace(/[إآأٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٬,](?=\d{3})/g,'').replace(/٫/g,'.').replace(/[،:؟?!/()،؛]/g,' ').replace(/\s+/g,' ').trim()
const words=(q,w)=>(' '+q+' ').includes(' '+w+' ')||(' '+q+' ').includes(' ب'+w+' ')||(' '+q+' ').includes(' بال'+w+' ')
const same=(a,b)=>norm(a)===norm(b);
const matches=(a,b)=>norm(a).includes(norm(b))
const byRef=ref=>props.find(p=>p.ref===ref)
const ranked=['118','103','108','207','304','209','303','082','046','163','180','252','223','200','161','059','050','225']
const rank=p=>ranked.includes(p.ref.slice(3))?ranked.indexOf(p.ref.slice(3)):p.photos.length?50:100
const ordered=[...props].sort((a,b)=>rank(a)-rank(b))
const cover={'HO-103':8,'HO-207':5,'HO-163':5,'HO-180':3,'HO-046':7,'HO-223':5,'HO-200':16,'HO-252':1,'HO-082':6,'HO-304':1}
for(const p of props)if(cover[p.ref])p.photos.unshift(...p.photos.splice(cover[p.ref],1))
const districts=[...new Set([...props.map(p=>p.district),...Object.values(market).flat().map(d=>d[0])].filter(n=>n?.length>2&&n.length<28))].sort((a,b)=>b.length-a.length)
const excludedDistricts=new Set([...cities.map(norm),...['الف','الحدود','السعر','الميزانيه','العروض','الطلب','الرياضيات','المليون','البيع','الحد','الصفقات','ايجار','مليون','فلل','الملكي','جميع','الملك','ارض','الموقع','الحي','البيع','الايجار','شراء','الرياض','الجديد','السعر','فلل','السوق','المدينه','الخبر','مكه','العقار','شمال','جنوب','شرق','غرب','وسط','اخرى','اخري','الكل','جديد','المتر','بيوت','للبيع','الظاهر','البيت','الاراضي','الجامع','المساحه','المطار الدولي'],'المنصه','شكرا','الحمد','الرساله'])
const districtIndex=districts.map(n=>[n,norm(n)]).filter(([,t])=>!excludedDistricts.has(t)).map(([n,t])=>[n,t,t.startsWith('ال')&&t.length>5?t.slice(2):''])
const priced=cities.filter(c=>market[c].some(d=>d[3]>0))
const rowFor=(c,n)=>market[c]?.find(d=>same(d[0],n))
const bestDistricts=c=>market[c]?.filter(d=>d[3]>0).sort((a,b)=>b[3]-a[3])||[]
const num=new Intl.NumberFormat('ar-SA-u-nu-latn',{maximumFractionDigits:1}),currency=new Intl.NumberFormat('ar-SA-u-nu-latn',{style:'currency',currency:'SAR',maximumFractionDigits:0})
const nf=v=>num.format(v),money=v=>currency.format(v),price=p=>p.price?money(p.price):'على السوم'
const nameOf=p=>types[p.type]+' في '+p.district
const area=v=>nf(v)+' م²'
// Short spoken Saudi price forms. Keep bare room/area counts out of the budget.
function spokenBudget(s){
 const hundreds={ميه:100,مئه:100,ميتين:200,مئتين:200,ثلاثميه:300,ثلاثمئه:300,اربعمئه:400,اربعمية:400,اربعميه:400,خمسميه:500,خمسمئه:500,ستميه:600,ستمئه:600,سبعميه:700,سبعمئه:700,ثمانميه:800,ثمانمئه:800,تسعميه:900,تسعمئه:900}
 return s.replace(/(\d+) (?:ملايين|مليون) و\s*نص(?:ف)?/g,'$1.5 مليون').replace(/(ثلاث|اربع|خمس|ست|سبع|ثمان|تسع) (ميه|مئه)/g,'$1$2')
 .replace(/(?:^| )(ب?)([ء-ي]+)(?= الف| متر)/g,(all,b,n)=>hundreds[n]?' '+b+hundreds[n]:all)
 .replace(/(?:(\d+)\s*)?(مليونين|مليون|ملايين) و\s*(ربع|نص|نصف|ثلاث ارباع|[ء-ي]+|\d{3})(?: الف)?(?= |$)/g,(all,base,m,n)=>{
   const value=({ربع:250,نص:500,نصف:500,'ثلاث ارباع':750})[n]||hundreds[n]||Number(n)
   if(!value)return all
   return (base?Number(base):m==='مليونين'?2:1)+value/1000+' مليون'
 })
 .replace(/نص مليون|نصف مليون/g,'500 الف')
 .replace(/(\d{2,3})\s*[kK](?= |$)/g,'$1 الف')
 
}
function queryParts(input,prior={}){
 let s=norm(input).replace(/المتر المربع/g,'المتر'), q={};
 let city=cities.find(c=>words(s,norm(c)))||Object.entries(cityAliases).find(([k])=>words(s,k))?.[1]
 let type=Object.keys(types).find(k=>aliases[k].split('|').some(t=>words(s,t)||words(s,'ال'+t)))
 if(city)q.city=city
 if(type)q.type=type
 let dist=districtIndex.find(([name,t,bare])=>(words(s,t)||bare&&words(s,bare))&&!same(name,city))?.[0]
 if(dist&&!/^(شمال|جنوب|شرق|غرب) /.test(dist))q.district=dist
 if(!dist&&!city&&!/كم سعر|سعر المتر|الصفقات/.test(s)){let named=s.match(/(?:^| )في (?:حي )?([^\d]+?)(?= (?:تحت|فوق|بحدود|بسعر|بميزانيه|ب?اقل|ب?اكثر|مساح|ب?\d|للبيع|للايجار|مع |بمليون)|$)/)?.[1];if(named&&!/الموقع|المنصه|المملكه|السعوديه|حدود|اي حي|كل المدن|كل المناطق|هامه العقار/.test(named))q.text=named.trim()}
 const explicit=s.match(/(?:^|\s)(?:ب?حي)\s+(.+?)(?=\s+(?:في|ب?الرياض|بسعر|اقل|اكثر|بحدود|تحت|فوق|مساح|ب?\d|للبيع|للايجار|بميزانيه|ميزانيتي)|$)/)
 if(!dist&&explicit&&!cityAliases[explicit[1]]&&!['هذا','العقار'].includes(explicit[1]))q.district=explicit[1]
 if(/ايجار|تاجير|استاجر|للاجار|للاجار|اجار|للكرا|rent/.test(s))q.mode='rent'
 else if(/شراء|اشتري|للبيع|تمليك|ابيع/.test(s))q.mode='buy'
 if(/ارخص|الاقل|اقل سعر/.test(s))q.sort='low'
 if(/اغلي|الاعلي|اعلي سعر/.test(s))q.sort='high'
 if(/اكبر مساحه/.test(s))q.sort='large'
 if(/قابل.{0,5}للتفاوض/.test(s))q.neg=1
 if(/بالصور|مع صور|فيها صور/.test(s))q.photos=1
 let numeric=spokenBudget(s).replace(/(\d+)\s*(?:ملايين|مليون)\s+و\s*(\d+)\s*(?:الف|الاف)/g,(_,m,k)=>String(m*1e6+k*1000)).replace(/مليونين\s+و\s*(\d+)\s*الف/g,(_,k)=>String(2e6+1000*k)).replace(/مليون و\s*(\d+) الف/g,(_,x)=>String(1e6+1000*x)).replace(/(\d+) (?:ملايين|مليون) ونص(?:ف)?/g,'$1.5 مليون').replace(/مليون و(\d+) الف/g,(_,x)=>String(1000000+Number(x)*1000)).replace(/مليونين ونص(?:ف)?/g,'2.5 مليون').replace(/مليون ونص(?:ف)?/g,'1.5 مليون').replace(/مليونين/g,'2 مليون').replace(/غرفتين/g,'2 غرف').replace(/ثلاثه?|ثلاث(?= )/g,'3').replace(/اربعه?/g,'4').replace(/خمسه?/g,'5').replace(/ست(?:ه)?(?= غرف)/g,'6').replace(/(\d+) (?:ملايين|مليون) ونص(?:ف)?/g,'$1.5 مليون')
 let beds=numeric.match(/(\d+)\s*\+?\s*غرف|غرف(?: النوم)?\s*(\d+)/)
 if(beds)q.beds=+(beds[1]||beds[2])
 let size=numeric.match(/(\d+)\s*(?:متر|م٢|م²|م\b)|مساح(?:ه|تها|ته)?\s*(\d+)/)
 if(size)q.area=+(size[1]||size[2])
 numeric=numeric.replace(/ho[- ]?\d+|hr[- ]?\d+/g,'').replace(size?.[0]||'','').replace(beds?.[0]||'','')
 const amounts=[...numeric.matchAll(/(\d+(?:\.\d+)?)?\s*(ملايين|مليون|الف|الاف)(?![ء-ي])|\d{4,}/g)].map(m=>[m[2]?Number(m[1]||1)*(m[2].startsWith('م')?1e6:1e3):Number(m[0]),numeric.slice(0,m.index).trim()])
 if(amounts.length>1) {q.min=Math.min(...amounts.map(x=>x[0]));q.max=Math.max(...amounts.map(x=>x[0]))}
 else if(amounts.length){let [v,pre]=amounts[0];if(/فوق|اكثر من|اكبر من|يبدا من|لا يقل عن/.test(pre))q.min=v+(/فوق|اكثر من/.test(pre)?1:0);else q.max=v-(/اقل من|تحت/.test(pre)?1:0)}
 return q
}
function filterProps(q){
 let list=ordered.filter(p=>q.mode!=='rent'&&(!q.city||same(q.city,p.city))&&(!q.type||p.type===q.type)&&(!q.district||matches(p.district,q.district))&&(!q.max||p.price&&p.price<=+q.max)&&(!q.min||p.price>=+q.min)&&(!q.beds||p.beds>=+q.beds)&&(!q.area||p.area>=+q.area)&&(!q.maxBeds||p.beds&&p.beds<=+q.maxBeds)&&(!q.photos||p.photos.length)&&(!q.neg||p.negotiable)&&(!q.text||matches([p.ref,p.district,p.city,types[p.type],p.desc,p.spec].join(' '),q.text))&&(!q.advertiser||p.advertiser===q.advertiser)&&(!q.feature||matchAmenities(p,q.feature)))
 if(q.sort==='low')list.sort((a,b)=>(a.price||Infinity)-(b.price||Infinity))
 if(q.sort==='high')list.sort((a,b)=>b.price-a.price)
 if(q.sort==='large')list.sort((a,b)=>b.area-a.area)
 if(q.sort==='new')list.sort((a,b)=>a.id-b.id)
 if(q.sort==='fair')list.sort((a,b)=>(a.price&&a.fair?a.price/a.fair:Infinity)-(b.price&&b.fair?b.price/b.fair:Infinity))
 return list
}
function estimate(city,district,type,area,age=0,cost=2000){
 const row=rowFor(city,district),part=units[type]
 if(!row?.[1]||!part||!area)return null
 let land=area*row[1]*part[0],build=area*part[1]*cost*Math.max(.6,1-.015*age)
 return {land,build,total:Math.round(land+build),est:row[3]<0,row}
}
