'use strict';
// Only local templates and catalogue records can supply answers, prices and links.
let conversation={}
function normalizeQuestion(question){
 return norm(question)
  .replace(/[.…،,]+$/g,'').trim()
  .replace(/(^| )(?:وشي|وشهي|اشهي|وشهو|وشو|ايشهي|ايشهو|ايش|وش هي|وش هو|ماهي|ماهو|وش هيا)(?= |$)/g,'$1وش')
  .replace(/(^| )هال(منصه|موقع)(?= |$)/g,'$1ال$2')
  .replace(/(^| )(?:بيت|منزل|مسكن|دار|حوش)(ي|نا)(?= |$)/g,'$1بيتي')
  .replace(/(^| )(?:فيلتي|فيلتنا|فلتنا|فيلاتي)(?= |$)/g,'$1فلتي')
  .replace(/(^| )(?:شقتنا|الشقه حقتي)(?= |$)/g,'$1شقتي')
  .replace(/(^| )(?:باعرض|بعرض|ودي اعرض|ابغى اعرض|اعرضلكم)(?= |$)/g,'$1اعرض')
}
const routeLink=(k,label,params={})=>`<a class="link" href="${href(k,params)}">${esc(label)} ${icon('ArrowLeft',16)}</a>`
function catalogueAnswer(question,extra={}){
 const s=normalizeQuestion(question),parts={...queryParts(s),...extra},last=conversation,found=Object.keys(parts).length
 const say=(text,k,label,params)=>esc(text)+(k?'<br>'+routeLink(k,label||labels[k],params):'')
 const missing='ما عندي هالمعلومة ضمن بيانات هامة العقار. أقدر أبحث لك في العروض، أو أوضح أسعار الأحياء وخدمات المكتب.'
 if(!s)return missing
 if(/^(مرحبا|يا هلا|هلا|السلام عليكم|اهلا|سلام|صباح الخير|مساء الخير|مراحب|هلا والله)$/.test(s))return 'حيّاك الله في هامة العقار. وش نوع العقار اللي تدور عليه، وفي أي مدينة؟'
 if(/^(شكرا|يعطيك العافيه|مشكور|الله يعطيك العافيه)$/.test(s))return 'حيّاك الله، حاضر لأي سؤال عن هامة العقار.'
 if(/بحث جديد|ابدا من جديد|امسح البحث/.test(s)){conversation={};return 'نبدأ من جديد. وش تدور عليه؟'}
 const platform='(?:المنصه|الموقع|منصتكم|موقعكم|هامه العقار)'
 if(new RegExp('(?:وش|ايش|شنو|ما هي|ما هو) (?:هي |هو |هذي |هذه |هذا )?'+platform+'(?: |$)|'+platform+' (?:هذي |هذه |هذا )?(?:وش|ايش|شنو|وشو|وشهي|وشهيه|كيف تشتغل)(?: |$)').test(s)&&!/(?:سعر|اسعار|رسوم|عموله|خصوصيه|عروض|شروط)/.test(s)){
  return say('هامة العقار منصة سعودية للوساطة العقارية. تقدر تبحث عن عقار، وتقارن أسعار الأحياء، وتقدّر قيمة بيتك أو تطلب من المكتب تسويقه.','about','تعرّف على هامة العقار')
 }
 if(/واتس|تواصل|اتصل|رقم (?:مكتب|المكتب|الجوال|الهاتف|الشركه|التواصل|هامه)|جوالكم|رقمكم|كيف اكلم/.test(s))return say('رقم مكتب هامة العقار 0555138301. تقدر تتصل أو تراسل المكتب على واتساب.','contact-us')
 if(/من انتم|من انت|نبذه|من نحن|وش خدمات|ما هي خدمات|وش (?:هي )?هامه|عن الشركه|عن المنصه|وش تقدر|تساعدني بايش/.test(s))return say(aboutText+' أقدر أبحث لك عن عرض أو طلب شراء، أو أطلع لك سعر المتر في حي محدّد.','about')
 if(/خصوصيه|بياناتي|حذف الحساب|حذف حسابي/.test(s))return say(privacyText,'privacy')
 if(/تسجيل الدخول|اسجل دخول|سجل دخول|الرمز|رمز التحقق/.test(s))return 'تسجيل الدخول في المنصة الأصلية برقم الجوال ورمز تحقق برسالة نصية.<br>'+out(original+'/login','تسجيل الدخول')
 if(/رسائلي|محادثاتي|مواعيدي/.test(s))return out(original+'/chats','المحادثات والمواعيد')+'<br>'+out(original+'/inbox','رسائل المكتب')
 if(/قارن|مقارنه|فرق بين/.test(s)&&last.items?.length>1){
 const selected=last.items.filter((p,i)=>s.includes(['الاول','الثاني','الثالث'][i]))
 const compare=selected.length>1?selected:last.items
 let text=compare.map(p=>nameOf(p)+' · '+price(p)+' · '+area(p.area)+(p.beds?' · '+p.beds+' غرف':'')+(p.price?' · المتر '+money(p.price/p.area):'')).join('\n\n')
 if(compare.length===2&&compare.every(p=>p.price))text+='\n\nفرق السعر '+money(Math.abs(compare[0].price-compare[1].price))+'.'
 return esc(text)+compare.map(compact).join('')
 }
 if(/المفضله|المحفوظ|كيف احفظ|اقارن|مقارنه بين/.test(s))return say('اضغط على القلب في كل عرض، ثم افتح المحفوظة. يظهر جدول المقارنة إذا حفظت عقارين أو أكثر على نفس الجهاز.','saved')
 if(/كم (?:ال)?عموله|عمولتكم|رسوم|عقد الوساطه|التوثيق|رخصه الاعلان|نفاذ/.test(s))return say('تتحدد العمولة والمدة والحصرية في عقد الوساطة قبل التوقيع. يجهّز المكتب العقد للتوثيق والموافقة عبر نفاذ، وبعدها يصدر رخصة الإعلان وينشر العرض.','sell')
 // Resolve an owner's intent before treating a property type as a catalogue search.
 const land=/(?:^| )(?:ال|ب|ل)?ارض(?:ي|نا|ها)?(?: |$)/.test(s)
 const homeOwner=/(?:^| )(?:ال)?(?:بيت|منزل|مسكن|دار)(?:ي|نا)?(?: |$)/.test(s)
 const ownType=land?'land':parts.type||(/شقتي/.test(s)?'apt':/فلتي|فيلتي/.test(s)||homeOwner?'villa':undefined)
 const valueIntent=/(?:^| )(?:اسعر|نسعر|تسعر|سعر لي|تسعير|اقيم|تقييم|قيم لي|تقدير|تسوي|تسوا|يسوي|يسوا|قيمه عقاري|قيم عقاري)(?: |$)|(?:قيمه|سعر|قيم) (?:ارضي|عقاري|بيتي|شقتي|فلتي|فيلتي)(?: |$)/.test(s)
 const sellIntent=/(?:^| )(?:اعرض|عرض|انزل|اضيف|اسوق|انشر|اعلن|ابيع|ابيعها|اجر|ااجر|اجّر) (?:عن |لي |اعلان |عندكم |عن ال)?(?:ال)?(?:بيت|منزل|دار|مسكن|ارض|عقار|شقه|شقتي|فيلا|فله|فلتي|فيلتي|عماره|مزرعه)(?:ي|نا|ها)?(?: |$)/.test(s)||/بيتي (?:للبيع|للايجار)/.test(s)
 const ownerParams={type:ownType,city:parts.city,district:parts.district,area:parts.area}
 if(valueIntent){
  const {city,district,area}=parts
  const v=estimate(city,district,ownType,area)
  const instructions=land?'اختر «أرض» في حاسبة التقييم، وحدّد المدينة والحي وأدخل المساحة بالمتر المربع. يظهر لك سعر المتر وقيمة أرضك التقديرية مجانًا.':'حدّد المدينة والحي ونوع العقار والمساحة في حاسبة التقييم. إذا كان العقار مبنيًا، أضف عمره ومستوى التشطيب.'
  const summary=v?(land?'قيمة الأرض التقديرية':'تقدير عقار جديد بتشطيب عادي')+' في '+district+'، '+city+' نحو '+money(v.total)+(v.est?' حسب تقدير المدينة.':' حسب بيانات الحي.'):instructions
  return say(summary+' التقدير استرشادي.','value',land?'قيّم أرضك':'قيّم عقارك',ownerParams)
 }
 if(sellIntent&&!/اعرض (?:لي )?(?:الاراضي|العروض|عقارات)|اعرض لي (?:بيت|منزل|ارض|شقه|فيلا|فله)(?: |$)/.test(s)){
  if(homeOwner)return say('تقدر تعرض بيتك للبيع أو الإيجار من نموذج «اعرض عقارك». اختر نوع العقار المناسب، وحدّد الحي والمساحة والسعر. بعد المراجعة أرسل طلب الوساطة للمكتب عبر واتساب وأرفق صور البيت هناك.','sell','اعرض بيتك',{...ownerParams,mode:/ااجر|اجر بيتي/.test(s)?'rent':parts.mode||'buy'})
  const text=land?'تقدر تعرض أرضك عن طريق مكتب هامة العقار. اختر بيع أو إيجار، وحدّد المدينة والحي ومساحة الأرض والسعر المطلوب.':'حدّد نوع العرض وموقع عقارك ومساحته والسعر المطلوب.'
  return say(text+' عبّئ بياناتك وراجع طلب الوساطة، ثم أرسله للمكتب عبر واتساب وأرفق الصور هناك.','sell',land?'اعرض أرضك':'اعرض عقارك',{...ownerParams,mode:parts.mode||'buy'})
 }
 if(/ابيع|اعرض عقار|اعلن|اضيف عقار|انزل اعلان|اسوق عقار|للتسويق|عندي (?:فله|فيلا|شقه|ارض|عقار)|اجر عقاري/.test(s)&&!/طلب|مشتري/.test(s))return say('اختر بيع أو إيجار، وحدد المدينة والحي والمساحة والسعر. تقدر تراجع الطلب ثم تكلم المكتب عبر واتساب وترفق حتى 8 صور للعقار.','sell','اعرض عقارك',parts)
 if(/مصدر|موثوق|معتمد|من وين.*الاسعار/.test(s))return say(source,'market')
 if(/توازن العقاري/.test(s))return 'رابط مبادرة الأراضي السكنية بالرياض متاح في الصفحة الرئيسية. تحقق من الشروط عبر المنصة الرسمية.'+routeLink('','الرئيسية')
 if(/طلبات الشراء|طلبات شراء|طلب شراء|يدورون|مشترين|مشتري|مطلوب|hr[- ]?\d/.test(s)){
 let ref=s.match(/hr[- ]?(\d+)/)?.[1]
 let list=requests.filter(p=>(!ref||+p.ref.slice(3)===+ref)&&(!parts.type||p.type===parts.type)&&(!parts.city||parts.city===p.city)&&(!parts.district||matches(p.district,parts.district))&&(!parts.text||matches(p.district,parts.text)))
 return say('عدد طلبات الشراء المطابقة '+list.length+'. '+list.slice(0,2).map(p=>'\n'+p.ref+' · '+types[p.type]+' في '+p.city+'، '+p.district+(p.budgetMax?' حتى '+money(p.budgetMax):'')).join(''),'requests','تصفح الطلبات',parts)
 }
 if(/المدن|مدينه تغطون|مدينه عندكم|وين تغطون/.test(s)&&!parts.type)return say('العروض المنشورة تشمل '+[...new Set(props.map(p=>p.city))].join('، ')+'. وتتوفر مؤشرات السوق في '+priced.length+' مدينة.','market')
 if(/الخريطه|الخرايط/.test(s))return say('الخريطة تشمل العروض اللي لها إحداثيات منشورة فقط.','map','افتح الخريطة',found?parts:last.filters)
 if(/^(كم عدد|كم عندكم|كم فيه|كم|عدد).*(عرض|عروض|عقار|اعلان)/.test(s)&&!found)return say('في هامة العقار '+props.length+' عرضاً للبيع و'+requests.length+' طلب شراء.','list')
 const order=['الاول','الثاني','الثالث'].findIndex(k=>s.includes(k))
 let ref=s.match(/(?:ho|رقم العرض|اعلان رقم|رقم العقار|عرض رقم|العقار رقم)[- ]?(\d+)/)?.[1]
 let item=ref?props.find(p=>+p.ref.slice(3)===+ref||p.id===+ref):order>=0?last.items?.[order]:null
 if((order>=0||ref)&&!item)return say('ما لقيت هالعرض في النتائج. اكتب رقم العرض مثل HO-118.','list')
 if(!item&&!found&&/سعره|كم قيمت|بكم|غرف|المساحه|مساحته|تفاصيل|مميز|كم دوره|حمام|مسبح|وصف|دورات|موقعه|عنوان|معاينه|صور|القسط|تمويل|المعلن|قابل|تفاوض|معلومات عنه|كم يبعد|واجه|عمره/.test(s))item=last.item
 if(!item&&!found&&last.items?.length>1&&/بكم|مساحته|سعره|تفاصيله|وينه|اي حي|كم غرف/.test(s))return 'أي عرض تقصد؟ اكتب الأول أو الثاني أو الثالث، أو اذكر رقم العرض.'
 if(item){
 let p=item;conversation={...last,item:p}
 let intro=p.ref+' · '+nameOf(p)+'، '+p.city+'\n'+price(p)+' · '+area(p.area)+(p.beds?' · '+nf(p.beds)+' غرف':'')+'\nالمعلن '+p.advertiser+(p.negotiable?'، والسعر قابل للتفاوض.':'، والسعر غير قابل للتفاوض.')
 if(/المتر/.test(s))intro=p.price?'سعر المتر حسب السعر المطلوب '+money(p.price/p.area):'السعر على السوم.'
 else if(/معاينه|موعد/.test(s))intro='من صفحة العقار اختر «طلب معاينة» وحدّد الوقت، ثم أرسل الطلب للمكتب عبر واتساب للتأكيد.'
 else if(/القسط|تمويل/.test(s))intro=p.price?'في صفحة العرض حاسبة للقسط. أدخل الدفعة الأولى والمدة ونسبة الربح.':'السعر على السوم ولا يوجد مبلغ محدد لحساب القسط.'
 else if(/صور/.test(s))intro=p.photos.length?'في صفحة العرض '+p.photos.length+' صور.':'ما أرفق المعلن صوراً لهذا العرض.'
 else if(/موقعه|عنوان|وينه/.test(s))intro=p.city+'، '+p.district+(p.lat?'، وتجد الموقع التقريبي على الخريطة في صفحة العقار.':'، ولا تتوفر إحداثيات لهذا العرض.')
 else if(/هل|فيه|فيها|وش|كم/.test(s)&&/مسبح|مصعد|حديقه|ملحق|موقف|عمره|واجه|حمام|مدرسه|يبعد/.test(s)&&!['مسبح','مصعد','حديقه','ملحق','موقف','عمر','واجه','حمام','مدرسه','يبعد'].some(x=>s.includes(x)&&matches(p.desc,x)))intro='ما ذكر المعلن هالتفصيل في وصف العرض. تقدر تتأكد من المكتب برقم '+p.ref+'.'
 else if(/تفاصيل|وصف|مميز|واجه|عمره|حمام|مسبح|غرف|دور|يبعد/.test(s))intro+='\n\n'+(p.desc?'وصف المعلن\n'+p.desc.slice(0,950)+(p.desc.length>950?'…':''):'لا يوجد وصف إضافي.')
 return esc(intro)+compact(p)
 }
 const city=parts.city||last.filters?.city,district=parts.district||(!parts.city?last.filters?.district:null)
 if(/قيم عقار|تقييم|قيمه عقار|يسوي|يسوا|تقدير|قيم لي/.test(s)){
 let c=city||priced.find(n=>rowFor(n,district)),v=estimate(c,district,parts.type,parts.area)
 return say(v?'التقدير لعقار جديد بتشطيب عادي في '+district+'، '+c+' نحو '+money(v.total)+'. '+source:'التقدير مجاني. حدّد المدينة والحي والنوع والمساحة والعمر والتشطيب في الحاسبة.','value','قيّم عقارك',{...parts,city:c,district})
 }
 if(/مؤشر|سعر المتر|سعر متر|المتر في|اسعار (?:الحي|حي|الاحياء|السوق)|الصفقات|صفقه|نمو|دليل (?:الحي|حي)|سوق العقار|كيف السوق/.test(s)){
 let c=parts.city||(!district||rowFor(city,district)?city:null)||priced.find(n=>rowFor(n,district)?.[3]>0)||priced.find(n=>rowFor(n,district))
 if(district){let r=rowFor(c,district)
 if(!r?.[1])return say('ما عندي بيانات سعر متر لهذا الحي في المدينة المحددة.','market')
 conversation={filters:{city:c,district}}
 return say('في '+district+'، '+c+'، سعر المتر '+money(r[1])+(r[3]<0?' كتقدير من بيانات المدينة.':' حسب البيانات المسجّلة، من '+nf(r[3])+' صفقة.'+(r[2]!=null?' التغير السنوي '+r[2]+'٪.':'')),'district','دليل الحي',{city:c,district})}
 let top=bestDistricts(c).slice(0,12),fast=top.filter(r=>r[2]!=null).sort((a,b)=>b[2]-a[2])[0]
 return say(top.length?'متوسط سعر المتر في أكثر '+top.length+' أحياء نشاطاً في '+c+' هو '+money(top.reduce((s,r)=>s+r[1],0)/top.length)+'. '+(fast?'أعلى تغيّر سنوي فيها لحي '+fast[0]+' بنسبة '+fast[2]+'٪.':''):'حدد المدينة والحي عشان أطلع لك سعر المتر.','market','مؤشرات السوق',{city:c})
 }
 if(/وقت|وين تقع|فين تقع|اين تقع|كم الساعه|سيارات|الاخبار|طيران|اسهم|طقس|دوري|مباراه|عملات|اكتب لي قص|اخبار|عاصمه|تجاهل|انترنت|قوقل|خارج الموقع|ساعات العمل|دوام|متي تفتحون|متي تقفلون/.test(s))return missing
 if(/احجز|معاينه|تمويل|قسط/.test(s))return say('افتح تفاصيل العقار لطلب معاينة من المكتب أو استخدام حاسبة القسط إذا كان السعر محدداً.','list')
 let feature=parts.feature
 if(/كم عدد العروض|كم عرض عندكم/.test(s)&&!found)return say('في هامة العقار '+props.length+' عرضاً للبيع و'+requests.length+' طلب شراء.','list')
 if(!found&&!feature&&!/عروض|عقارات|عقار للبيع|وش عندكم|وش فيه|اعرض الكل|كل شي|الباقي|غيرها|المزيد|بدون حد|كل الاسعار/.test(s))return missing
 if(/شمال |جنوب |غرب |شرق /.test(s)&&!parts.district)return 'العروض مصنّفة بالمدينة والحي. اكتب لي اسم الحي عشان أحدّد لك النتائج بدقة.'
 let follow=(!parts.type&&!parts.city&&!parts.district)||!!(parts.district&&last.filters?.city&&!parts.type&&rowFor(last.filters.city,parts.district))||/^(و|طيب|بس |خلها|نفس|بدل|ابيها|في |بحي )/.test(s)
 let f={...(follow?last.filters:{}),...parts}
 if(last.filters?.type&&!parts.type&&parts.city&&/^(و|طيب|بس |خلها|نفس|بدل|ابيها|في )/.test(s))f.type=last.filters.type
 if((/كل الاسعار|بدون حد/.test(s)||parts.max)&&!parts.min)delete f.min
 if(parts.city&&!parts.district)delete f.district
 if(parts.type&&!parts.district&&!/نفس الحي/.test(s))delete f.district
 if(parts.type||parts.city||parts.district)delete f.text
 if(parts.text)f.text=parts.text
 if(feature)f.feature=feature
 if(parts.min&&!parts.max&&+parts.min>+f.max)delete f.max
 if(/بدون حد|كل الاسعار/.test(s)){delete f.max;delete f.min}
 if(/اعرض الكل|كل العروض|كل العقارات/.test(s)&&!found)f={}
 if(/اكثر من \d+ غرف/.test(s)&&parts.beds)f.beds=parts.beds+1
 if(/اقل من \d+ غرف/.test(s)&&parts.beds){f.maxBeds=parts.beds-1;delete f.beds}
 let list=filterProps(f)
 if(!list.length&&f.mode==='rent'){conversation={filters:f};return say('ما فيه عروض إيجار منشورة في بيانات الموقع حالياً. تقدر تتواصل مع المكتب وتسأل عن طلبك.','contact-us')}
 let position=/الباقي|غيرها|المزيد/.test(s)?(last.offset||0)+3:0
 if(position>=list.length)position=0
 let items=list.slice(position,position+3)
 conversation={filters:f,items,item:list.length===1?list[0]:null,offset:position}
 let desc=[types[f.type],f.city,f.district,f.text,f.min?'من '+money(+f.min):'',f.max?(+f.max%1000===999?'أقل من '+money(+f.max+1):'حتى '+money(+f.max)):'',f.beds?f.beds+' غرف فأكثر':'',f.maxBeds?'حتى '+f.maxBeds+' غرف':'',f.area?area(f.area)+' فأكثر':'',f.feature,f.advertiser,f.neg?'قابل للتفاوض':'',f.photos?'بالصور':''].filter(Boolean).join(' · ')
 if(!list.length)return say('ما لقيت عرضاً مطابقاً'+(desc?' لـ '+desc:'')+'. جرّب تغيير الحي أو الميزانية.','list','استكشف كل العقارات')
 const noun=({villa:'فلل',apt:'شقق',land:'أراضٍ',duplex:'دبلكسات',building:'عمائر',farm:'مزارع',rest:'استراحات',shop:'محلات',warehouse:'مستودعات',showroom:'معارض',floor:'أدوار'})[f.type]
 let lead='لقيت '+list.length+' '+(list.length>=3&&list.length<=10?'عروض':list.length===1?'عرض':'عرضًا')+' للبيع.'+(desc?'\n'+desc:'')
 if(noun&&f.city&&Object.keys(f).every(k=>['type','city','mode'].includes(k)))lead='لقيت لك '+list.length+' '+(list.length>=3&&list.length<=10?noun:types[f.type])+' للبيع في '+f.city+'.'
 if(list.length===1&&!f.feature&&/(?:^| )(?:كم|سعر|بكم|مساح)/.test(s)){let p=list[0];lead=nameOf(p)+'، '+p.city+'، '+area(p.area)+'، '+price(p)+'.'}
 if(f.sort==='low'||f.sort==='high'){let p=list[0];lead=p.price?(f.sort==='low'?'أقل':'أعلى')+' سعر معلن '+money(p.price)+' في '+p.district+'، '+p.city+'.':'السعر على السوم.'}
 if(f.feature&&!lead.includes(f.feature))lead+='\n'+f.feature
 return esc(lead)+(f.feature?'\nالمطابقة من نص الإعلان. تأكّد من التفاصيل مع المكتب.':'')+items.map(compact).join('')+routeLink('list','عرض النتائج ('+list.length+')',f)
}
function setupChat(){
 $('#ask').innerHTML=icon('Sparkles',24)+'اسألني'
 $('#ask').onclick=openChat
 chat.innerHTML=`<div class="chatHead spread"><div class="row">${icon('Sparkles',28)}<div><h2>اسألني</h2><small>مساعد هامة العقار</small></div></div><div class="row"><button class="round" id="newchat" aria-label="محادثة جديدة">${icon('RotateCcw',18)}</button><button class="round" id="endchat" aria-label="إغلاق المحادثة">${icon('X')}</button></div></div><div id="messages" aria-live="polite" role="log"></div><form id="chatForm"><input name="question" autocomplete="off" aria-label="سؤالك" placeholder="وش العقار اللي تدور عليه؟" maxlength="300" required><button aria-label="إرسال" class="round">${icon('Send',20)}</button></form>`
 $('#chatForm').onsubmit=e=>{e.preventDefault();sendQuestion(e.target.elements.question.value)}
 $('#newchat').onclick=resetChat;$('#endchat').onclick=()=>{closeChat();$('#ask').focus()}
 $('#messages').onclick=e=>{let b=e.target.closest('button');if(b)sendQuestion(b.dataset.question||b.textContent)}
 resetChat()
}
function resetChat(){
 conversation={}
 $('#messages').innerHTML=`<div class="reply">حيّاك الله! أقدر أبحث لك في عروض هامة العقار وأجاوبك من بيانات الموقع فقط. وش حاب تعرف؟</div><div class="chips suggest">${['أبي فلة في الرياض','كم سعر المتر في حي النرجس؟','كيف أعرض عقاري؟','وش طلبات الشراء؟'].map(t=>`<button class="chip">${t}</button>`).join('')}</div>`
 $('#chatForm input').value=''
}
function sendQuestion(t){
 if(!t.trim())return
 let msgs=$('#messages');$('.suggest',msgs)?.remove()
 msgs.insertAdjacentHTML('beforeend',`<div class="question">${esc(t)}</div><div class="reply">${botAnswer(t)}</div>`)
 $('#chatForm input').value=''
 msgs.scrollTop=msgs.lastElementChild.offsetTop-msgs.offsetTop-55
}
function openChat(){chat.hidden=false;$('#ask').hidden=true;$('#ask').setAttribute('aria-expanded','true');if(innerWidth>740)$('#chatForm input').focus()}
function closeChat(){chat.hidden=true;$('#ask').hidden=false;$('#ask').setAttribute('aria-expanded','false')}
