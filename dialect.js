'use strict'
// Match normalized whole expressions, longest first. No external service.
const dictionary=new Map(),wordGroups={},amenityLabels=new Map()
for(const line of SAUDI_TERMS.split(/\r?\n/)){
 const [key,title,...phrases]=line.split('|')
 const terms=phrases.map(norm)
 wordGroups[key]={title,terms}
 for(const t of terms)dictionary.set(t,key)
 if(key.startsWith('f.'))amenityLabels.set(title,key)
}
const longestTerms=[...dictionary.keys()].sort((a,b)=>b.length-a.length)
const greetings=longestTerms.filter(t=>['salam','hello','morning','evening','chat','thanks'].includes(dictionary.get(t)))
const socialReplies={
 salam:'وعليكم السلام ورحمة الله وبركاته، حيّاك الله!',
 hello:'يا هلا والله، حيّاك الله!',
 morning:'صباح النور والسرور، حيّاك الله!',
 evening:'مساء النور، حيّاك الله!',
 chat:'بخير الله يسلمك، عساك طيّب!',
 thanks:'الله يعافيك، حاضرين لك في أي وقت.',
 bye:'في أمان الله، وحيّاك بأي وقت.',
 socialStory:'تدري وش الفرق بين «على السوم» والسعر المكتوب؟ إذا شفت «على السوم» فالمالك ما حدّد سعره، والرقم التقديري في الصفحة ما يمثّل طلب المالك.'
}
const onlyWords=s=>norm(s).replace(/[^ء-يa-z0-9.² ]/g,' ').replace(/\s+/g,' ').replace(/([ء-ي])\1{2,}/g,'$1').replace(/\.+$/,'').trim()
const expressionIn=(s,term)=>(' '+s+' ').includes(' '+term+' ')
const lookup=new Map()
for(const term of longestTerms){
 const k=dictionary.get(term)
 if(!k.startsWith('f.')&&!k.startsWith('type.'))continue
 for(const prefix of ['','ال','و','وال','ب','بال','وب','وبال']){
  let phrase=prefix+term
  if(!lookup.has(phrase))lookup.set(phrase,k)
 }
}
function findPhrases(s,accept){
 const found=[],tokens=s.split(' ')
 for(let i=0;i<tokens.length;i++){
  for(let length=Math.min(5,tokens.length-i);length>0;length--){
   const k=lookup.get(tokens.slice(i,i+length).join(' '))
   if(!k||!accept(k))continue
   if(!found.includes(k))found.push(k)
   i+=length-1
   break
  }
 }
 return found
}
const featureCache=new Map()
function featureSet(p){
 if(!featureCache.has(p.ref)){
  let txt=onlyWords(p.desc+' '+p.spec).replace(/(?:بدون|لا يوجد|ما فيه|غير متوفر|لا يوجد به) (?:اي )?(?:ال)?(?:مصعد|مسبح|حديقه|ملحق|حوش|درج|سطح|غرفه|مواقف|موقف|كراج|بلكونه|قبو|تكييف)/g,' ')
  const keys=new Set(findPhrases(txt,k=>k.startsWith('f.')))
  if(keys.has('f.empty'))keys.delete('f.furnished')
  if(keys.has('f.vacant'))keys.delete('f.rented')
  if(keys.has('f.men')||keys.has('f.women'))keys.add('f.majlis')
  featureCache.set(p.ref,keys)
 }
 return featureCache.get(p.ref)
}
function matchAmenities(p,s){
 return s.split(' + ').every(label=>amenityLabels.has(label)?featureSet(p).has(amenityLabels.get(label)):matches(p.desc,label))
}
const chatChoices=choices=>'<div class="chips suggest">'+choices.map(text=>'<button class="chip">'+esc(text)+'</button>').join('')+'</div>'
function guidance(k,parts,s){
 const goTo=(text,route,label,params={})=>esc(text)+'<br>'+routeLink(route,label||labels[route],params)
 const office=t=>goTo(t,'contact-us','تواصل مع المكتب')
 const p=conversation.item
 const selected=p?{type:p.type,city:p.city,district:p.district}:parts
 switch(k){
 case 'help':return 'أنا مساعد هامة العقار. أقدر أدوّر لك على عرض، أو أساعدك تسعّر عقارك وتعرضه. جرّب واحد من هالأسئلة.'+chatChoices(['وشي المنصة هذي؟','أبي فلة في الرياض','أبي أعرض بيتي','كم تسوى أرضي؟'])
 case 'about':return catalogueAnswer('وش المنصه')
 case 'contact':return catalogueAnswer('رقم المكتب')
 case 'unknownOffice':return office('هالتفصيل غير منشور ضمن بيانات المكتب المتاحة لي. تقدر تستفسر من هامة العقار مباشرة.')
 case 'login':return catalogueAnswer('تسجيل الدخول')
 case 'privacy':return /ذكاء|اسالني|بسوالي/.test(s)?'أفهم طلبك عن طريق كلمات وعبارات محفوظة وأبحث داخل بيانات هامة العقار. ما أرسل سؤالك لأي خدمة ذكاء اصطناعي.':/حذف المحادثه|مسح المحادثه/.test(s)?'اضغط السهم الدائري أعلى المحادثة لبدء محادثة جديدة ومسح الرسائل الحالية.':catalogueAnswer('الخصوصيه')
 case 'inbox':return catalogueAnswer('رسائلي')
 case 'broker':return goTo('العمولة والمدة والحصرية تتحدد في عقد الوساطة قبل التوقيع. ما فيه نسبة ثابتة منشورة في الموقع.','sell','اعرض عقارك',conversation.owner||{})
 case 'verify':return office('ما أقدر أؤكد هالتفصيل من بيانات العروض. خل المكتب يراجع طلبك، وإذا تقصد عقار معيّن اذكر رقمه لهم.')
 case 'photosUpload':return goTo('اختر حتى 8 صور للعقار في نموذج العرض. تقدر تحذف أي صورة قبل المراجعة. أرفق الصور بنفسك في واتساب عند الإرسال، ولا ترسل صورة الصك.','sell')
 case 'manage':return office('لمتابعة طلب أو تعديل إعلان سابق، تواصل مع المكتب واذكر رقم الطلب أو الإعلان. ما أقدر أغيّر بياناته من المحادثة.')
 case 'sell':case 'leaseOwner':{
  const letting=k==='leaseOwner'||parts.mode==='rent'||/(?:^| )(?:اجر|ااجر|اؤجر|تاجير)(?:ه|ها)?(?: |$)/.test(s)
  conversation={owner:{type:parts.type,city:parts.city,district:parts.district,area:parts.area,mode:letting?'rent':'buy'}}
  const type=parts.type,asset=type==='land'?'أرضك':type==='apt'?'شقتك':type==='villa'?'بيتك':'عقارك'
  return goTo('تقدر تعرض '+asset+' '+(letting?'للإيجار':'للبيع أو الإيجار')+' مع هامة العقار. حدّد نوع العقار والحي والمساحة والسعر، ثم راجع طلب الوساطة وأرسله للمكتب عبر واتساب. أرفق صور العقار هناك.','sell','اعرض '+asset,{type,city:parts.city,district:parts.district,area:parts.area,mode:letting?'rent':'buy'})
 }
 case 'value':{
  conversation={owner:{type:parts.type,city:parts.city,district:parts.district,area:parts.area}}
  const {city,district,type,area}=parts,v=estimate(city,district,type,area)
  let txt=type==='land'?'حدّد مدينة أرضك والحي والمساحة بالمتر المربع. بتشوف سعر المتر وقيمة الأرض التقديرية مجانًا.':'التقييم مجاني. حدّد المدينة والحي ونوع العقار والمساحة. للمباني أضف العمر والتشطيب عشان يطلع لك التقدير والنطاق المتوقع.'
  if(v)txt=(type==='land'?'تقدير الأرض':'تقدير عقار جديد بتشطيب عادي')+' في '+district+'، '+city+' نحو '+money(v.total)+(v.est?' من بيانات المدينة.':' من بيانات الحي.')
  return goTo(txt+' التقدير استرشادي.','value',type==='land'?'قيّم أرضك':'قيّم عقارك',{type,area,city,district})
 }
 case 'report':return goTo('تلقى «حفظ التقرير» و«مشاركة» تحت نتيجة التقييم. بعد الحفظ تلقاه في «المحفوظة» على نفس الجهاز.','saved','تقاريري المحفوظة')
 case 'source':return goTo('الأسعار من نسخة الموقع وليست لحظية. '+source,'market')
 case 'market':{
  const city=parts.city||conversation.filters?.city
  if(/ارخص حي|اغلي حي/.test(s)){
   if(!city)return goTo('حدّد المدينة أول عشان نقارن سعر المتر بين أحيائها.','market')
   const rows=bestDistricts(city).sort((a,b)=>a[1]-b[1])
   const d=s.includes('ارخص')?rows[0]:rows.at(-1)
   if(d)return goTo('حسب أسعار المتر المتاحة في '+city+'، '+d[0]+' بسعر '+money(d[1])+' للمتر.','district','دليل الحي',{city,district:d[0]})
  }
  if(!city&&!parts.district)return goTo('في مؤشرات السوق تلقى سعر المتر وعدد الصفقات والتغيّر السنوي. اكتب مثلاً «كم المتر في النرجس بالرياض؟».','market')
  return catalogueAnswer('سعر المتر '+[parts.city,parts.district].filter(Boolean).join(' '),parts)
 }
 case 'buyerRequest':return office('اكتب للمكتب المدينة والحي ونوع العقار وميزانيتك ومساحتك المطلوبة. تقدر تشوف الطلبات الموجودة من صفحة «طلبات الشراء».')
 case 'requests':return catalogueAnswer('طلبات الشراء',parts)
 case 'map':return p?catalogueAnswer('وين موقعه'):goTo('العروض اللي فيها إحداثيات تظهر على الخريطة. اضغط المجموعة للتكبير أو فعّل القياس وحدد نقطتين لحساب المسافة.','map','افتح الخريطة',Object.keys(parts).length?parts:conversation.filters)
 case 'planning':return goTo('اختر المدينة من مؤشرات السوق، وفي نهاية الصفحة تلقى رابط خرائط التخطيط وأرقام القطع المتاح للمدينة.','market','مؤشرات السوق',{city:parts.city})
 case 'tawazun':return catalogueAnswer('منصة التوازن العقاري')
 case 'coverage':return catalogueAnswer('وش المدن')
 case 'saved':return catalogueAnswer('المفضله')
 case 'saveSearch':return goTo('بعد تحديد المدينة والفلاتر اضغط «حفظ البحث». تلقاه في المحفوظة على جهازك. ما فيه إشعارات خارج الموقع حالياً.','saved')
 case 'compare':return conversation.items?.length>1?catalogueAnswer('قارن '+s):catalogueAnswer('كيف احفظ')
 case 'filter':return goTo('اختر شراء أو إيجار، ثم المدينة أو الحي ونوع العقار والسعر. من زر الفلاتر حدّد أقل مساحة وعدد الغرف أو اشترط وجود صور.','list','ابدأ البحث')
 case 'finance':return goTo('افتح عرض بسعر محدّد وانزل لحاسبة القسط. أدخل الدفعة الأولى والمدة والربح السنوي. الحساب تقريبي، وقبول التمويل ما هو مذكور لكل عرض.',p?'listing/'+p.ref:'list',p?'افتح العرض':'اختر عرضاً')
 case 'visit':return goTo('افتح تفاصيل العرض واضغط «طلب معاينة». اختر التاريخ والوقت، ثم أرسل الطلب عبر واتساب وانتظر تأكيد المكتب.',p?'listing/'+p.ref:'list',p?'افتح العرض':'اختر العقار')
 case 'offer':return '«على السوم» تعني إن المالك ما حدد سعر بيع. إذا ودك تقدّم سومة أو تتأكد من الحد النهائي، تواصل مع المكتب واذكر رقم العرض.'+(p?compact(p):'<br>'+routeLink('contact-us','تواصل مع المكتب'))
 case 'available':return office('العرض المنشور ما يضمن إن العقار ما زال متاح. تأكد من المكتب قبل الزيارة'+(p?' برقم '+p.ref:' برقم العرض')+'.')
 case 'share':return goTo('افتح صفحة العقار واضغط رمز المشاركة أعلى الصفحة لنسخ الرابط أو إرساله.',p?'listing/'+p.ref:'list',p?'صفحة العقار':'العقارات')
 case 'details':case 'photos':{
  let index=/الثاني|ثاني/.test(s)?1:/الثالث|ثالث/.test(s)?2:/(?:ال)?اول/.test(s)?0:s.includes('اخر واحد')?(conversation.items?.length||0)-1:-1
  const row=index>=0?conversation.items?.[index]:p
  if(row)return catalogueAnswer((k==='photos'?'صور ':'تفاصيل ')+row.ref)
  if(conversation.items?.length)return 'أي واحد تقصد؟'+chatChoices(conversation.items.map((_,i)=>(k==='photos'?'صور ':'تفاصيل ')+['الأول','الثاني','الثالث'][i]))
  return goTo('أي إعلان تقصد؟ عطِني رقمه مثل HO-118، أو اختر عقار من القائمة.','list')
 }
 case 'more':return conversation.items?.length?catalogueAnswer('المزيد'):goTo('وش العقار اللي تبيه؟ اكتب النوع والمدينة عشان أطلع لك الخيارات.','list','كل العقارات')
 case 'reset':return catalogueAnswer('بحث جديد')
 }
}

function typeOfOwner(s){
 const roots={land:'ارض|قطع',villa:'بيت|منزل|مسكن|دار|فيل|فل|فيلل',apt:'شق',building:'عمار|مبنا',floor:'دور',duplex:'دبلكس|دوبلكس|دبلوكس',farm:'مزرع',rest:'استراح',shop:'محل|دكان',warehouse:'مستودع|مخزن',showroom:'معرض'}
 for(const [type,words] of Object.entries(roots))if(new RegExp('(?:^| )(?:'+words+')(?:ت)?(?:ي|نا)(?: |$)').test(s))return type
}
// Resolve references before treating words in a follow-up as neighbourhood names.
function followUp(s){
 if(/معاينه (?:ال)?اعلان/.test(s))return guidance('photosUpload',{},s)
 if(s==='كم العائد'&&!conversation.item&&!conversation.items?.length)return guidance('verify',{},s)
 const owner=conversation.owner
 const ref=s.match(/(?:ho|رقم العرض|اعلان رقم|رقم العقار|عرض رقم|العقار رقم)[- ]?(\d+)/i)
 if(owner&&!ref){
  if(/سعي|عموله|كم تاخذون|نسبتكم/.test(s))return guidance('broker',owner,s)
  if(/(?:اعرض|ابيع|اسوق|انزل|اعلن عن|اجر|ااجر|اؤجر)(?:ها|ه)(?: |$)|وش المطلوب (?:للبيع|للعرض)|كيف (?:اعرض|ابيع)$/.test(s)){
   const mode=/ايجار|اجرها|اجره/.test(s)?'rent':owner.mode||'buy'
   return guidance('sell',{...owner,mode},s)
  }
 }
 const order=s.match(/(?:^| )(?:ال)?(اول|ثاني|ثالث)(?:ي|ه)?(?: |$)/)
 if(!ref&&/قارن|مقارنه|فرق بين|بحث جديد|من جديد|دور اول|الدور الثاني|الدور الاول/.test(s))return
 const visiting=/معاين|احجز موعد|ازور(?:ه|ها| العقار)|اشوف(?:ه|ها| البيت| الفيلا| العقار) (?:بكر|اليوم|بعد|قبل|الصبح|علي الطبيعه|العصر|المساء|متي)|(?:اجي|امر|اقدر اروح|اقدر اشوفه|نجي).*(?:اشوف|اتفرج|عليه|بكر|اليوم|بعد العصر)/.test(s)
 const occupancy=/ساكن فيها|ساكن فيه|فيها احد|فيه احد ساكن|سكنها|هي فاضيه|هو فاضي|مؤجره ولا|فاضيه ولا|فاضي ولا|هل (?:هي )?(?:مؤجر|شاغر)|مستاجرين|فيها سكان/.test(s)
 const income=/ايجارها|ايجاره(?: |$)|اجارها|الايجار السنوي|كم (?:الدخل|دخلها|دخله|تدخل|يدخل|دخل الفيلا|العائد)|دخلها السنوي/.test(s)
 const negotiate=/فيه مجال|في مجال|قابل.{0,4}للتفاوض|ينزل بالسعر|كم اخره|يقبل التفاوض|السعر نهائي|السعر ثابت|اقدر افاصل/.test(s)
 if(!ref&&!order&&/ابحث عن|ادور |اعرض لي|ورني |عطني غير|عندي |(?:ابي|اريد|ابغي) (?:فله|فيلا|بيت|ارض|شقه)/.test(s))return
 let p=conversation.item
 if(ref){
  p=props.find(x=>+x.ref.slice(3)===+ref[1]||x.id===+ref[1])
  if(!p)return catalogueAnswer(s)
  if(!conversation.items?.includes(p))conversation={}
  conversation.item=p
 }else if(order&&conversation.items?.length){
  p=conversation.items[['اول','ثاني','ثالث'].indexOf(order[1])]
  if(!p)return 'ما فيه عرض بهذا الترتيب ضمن الخيارات الظاهرة. عطِني رقم الإعلان.'
  conversation.item=p
 }
 if(!p){
  if((visiting||occupancy||income||negotiate)&&conversation.items?.length>1)
   return 'أي عرض تقصد؟<div class="chips suggest">'+conversation.items.map(x=>'<button class="chip" data-question="'+esc(s+' '+x.ref)+'">'+esc(nameOf(x))+' · '+x.ref+'</button>').join('')+'</div>'
  if((occupancy||income||negotiate)&&!queryParts(s).type)return 'عطِني رقم العرض مثل HO-118 عشان أراجع لك بيانات المعلن.'+routeLink('list','تصفّح العقارات')
  if(visiting)return guidance('visit',{},s)
  return
 }
 const answer=t=>esc(nameOf(p)+' ('+p.ref+')\n'+t)+'<br>'+routeLink('listing/'+p.ref,'افتح العرض')
 if(visiting)return answer('تقدر تطلب معاينة من زر «طلب معاينة» داخل العرض. حدّد التاريخ والوقت المناسب لك، ثم أرسل الطلب عبر واتساب. الموعد يحتاج تأكيد المكتب.')
 if(income||occupancy){
  const lines=(p.desc+'\n'+(p.spec||'')).split(/\n+/).map(x=>x.trim()).filter(Boolean)
  const excerpts=lines.filter(line=>/مؤجر|ماجره|مستاجر|شاغر|فاضي|ايجار|دخل سنوي/.test(norm(line)))
  const facts=income?excerpts.filter(line=>/[0-9٠-٩]/.test(line)&&/ايجار|دخل|الف|ريال|بالسنه/.test(norm(line))):excerpts
  if(!facts.length)return answer((income?'ما ذكر المعلن مبلغ الإيجار بوضوح.':'ما ذكر المعلن إذا العقار مشغول أو فاضي.')+' تقدر تتأكد من المكتب برقم العرض.')
  return answer('حسب وصف المعلن\n«'+facts.slice(0,2).join('، ')+'»\nتأكّد من المكتب عن الوضع الحالي قبل المعاينة.')
 }
 if(negotiate)return answer((p.price?'السعر المطلوب '+price(p)+'. ':'السعر على السوم. ')+(p.negotiable?'نعم، المعلن كاتب إن السعر قابل للتفاوض. تقدر تقدّم سومتك للمكتب.':'العرض مسجّل غير قابل للتفاوض.'))
 if(order&&!ref&&conversation.items?.length&&!/تفاصيل|وصف|صور|موقع|سعر|غرف|مساح/.test(s))return catalogueAnswer('تفاصيل '+p.ref)
}
function answerLocal(text){
 const s=normalizeQuestion(text),exact=dictionary.get(text)||dictionary.get(s)
 const contextual=followUp(s)
 if(contextual)return contextual
 const ownerType=typeOfOwner(s)
 const parts=queryParts(s)
 const inferred=exact?.startsWith('type.')?exact.slice(5):undefined
 if(inferred||ownerType)parts.type=inferred||ownerType
 if(/(?:دبلكس|دوبلكس|دبلوكس|دوبليكس)/.test(s))parts.type='duplex'
 if(/(?:^| )(?:بيوت|منازل|بيت العمر|منزل|البيوت|فيلل)(?: |$)/.test(s)&&!parts.type)parts.type='villa'
 if(/(?:^| )(?:شقتين|شقتي|شقق|شقه|شقتنا)(?: |$)/.test(s)&&!parts.type)parts.type='apt'
 const hasRef=/(?:ho|hr|رقم العرض|اعلان رقم|رقم العقار|عرض رقم|العقار رقم)[- ]?\d+/i.test(s)
 if(hasRef)return catalogueAnswer(s)
 if(exact&&socialReplies[exact])return socialReplies[exact]
 const talksAboutPrice=/(?:اسعر|اقيم|تسعير|تقدير|تقييم|تثمين|اثمن|كم (?:يجيب|تجيب|يسوي|تسوي|يسوا|تسوا)|بكم (?:اقدر )?ابيع|بكم اعرض|على كم ابيع|وش (?:تسوي|يسوي)|كم اطلب|كم احط سعر)/.test(s)||ownerType&&/قيم|سعر|بكم/.test(s)
 const looking=/(?:اعرض|طلع|جيب|ور|شوف) (?:لي )?(?:كل |بعض )?(?:العروض|الفلل|البيوت|الشقق|الاراضي|عقارات|خيارات)|اعرض لي |اعرضلي |ادور علي |ابحث عن |اشتري|ابغى اشتري/.test(s)
 const selling=!looking&&(/(?:^| )(?:اعرض|اعلن|انشر|انزل|ابيع|نبيع|اسوق|تبيعون|تسوقون|سوقوا|تسوقونه|اضيف|ااجر|اجر|اؤجر|بيعوا|تاجرون|ارفع)(?: |$)/.test(s)||/(?:طلب تسويق|نزل اعلان|اضافه اعلان|عندي .*(?:للبيع|للايجار|ابيعه|اعرضه)|حط اعلان)/.test(s)||ownerType&&/للبيع|للايجار|البيع|تسويق|ابيعه|بيع|ايجار/.test(s))
 const realty=parts.type||parts.district||parts.city||parts.max||parts.min
 if(exact&&!exact.includes('.')&&!['search','rent','high','low','recent','large','ownerOnly','brokerOnly','negotiable'].includes(exact)){
  const reply=guidance(exact,parts,s)
  if(reply)return reply
 }
 if(/سعر المتر|كم (?:واصل )?المتر|بكم المتر|متر الارض|صفقات الحي|اغلي حي|ارخص حي|وش اسعار الحي/.test(s)&&!conversation.item)return guidance('market',parts,s)
 if(talksAboutPrice&&!/معتمد|من وين|مصدر|تقرير|تقييم رسمي/.test(s))return guidance('value',parts,s)
 if(/(?:ارفع|اضيف|انزل|احمل|ارفق|ارسل|احذف) (?:ال)?صور/.test(s))return guidance('photosUpload',parts,s)
 if(/(?:احجز|اطلب|ابي|ابغي) (?:موعد|معاينه|زياره)/.test(s))return guidance('visit',parts,s)
 if(/(?:ااجرها|باجرها|باجره|اؤجره|اؤجرها|مستاجر لعقاري)/.test(s))return guidance('leaseOwner',parts,s)
 if(selling&&!/العموله|السعي|الرسوم|مشتري|عقد الوساطه|طلب شراء|رقم المكتب|ارفع صور|انزل صور|اعرض الصور/.test(s))return guidance('sell',parts,s)
 if(/(?:المنصه|الموقع|هامه العقار|هالبرنامج|التطبيق|منصتكم|موقعكم)/.test(s)&&/وش|ايش|كيف (?:يعمل|تعمل|تشتغل|يشتغل)|عرفني|تقدم|اشرح|كيف استفيد|مميزات/.test(s)&&!realty&&!/السعر|رقم|تواصل|عموله|اسعار|رسوم|دخول|عروض|سجل|حفظ|اشتري|تسجيل|اضيف|البحث|حذف|العقار هذا/.test(s))return guidance('about',parts,s)
 const specific=longestTerms.find(t=>t.length>=5&&expressionIn(s,t)&&['contact','unknownOffice','photosUpload','manage','report','requests','buyerRequest','compare','privacy','login','source','tawazun','coverage','planning','saveSearch','inbox','available','filter','visit','about'].includes(dictionary.get(t)))
 if(specific)return guidance(dictionary.get(specific),parts,s)
 if(/(?:^| )(?:تدورون|تدور|تسوقون|شراي|زبون|مشتري|مشترين|طلبات شراء)(?: |$)/.test(s)&&/عندكم|طلبات|مشتري|شراي|زبون/.test(s))return guidance('requests',parts,s)
 if(/رقمكم|رقم المكتب|خدمه العملاء|كيف اكلم|التواصل|واتس/.test(s))return guidance('contact',parts,s)
 if(/السعي|عمولتكم|نسبتكم|نسبه المكتب|حق المكتب|تأخذون|تاخذون|اتعابكم|رخصه فال/.test(s))return guidance('broker',parts,s)
 if(/(?:^| )(?:سياسه الخصوصيه|سجل دخول|انشاء حساب|تسجيل الدخول|سجلت)(?: |$)/.test(s))return catalogueAnswer(s)
 if(/(?:^| )(?:ارخص|رخيص|رخيصه|اقل سعر|الارخص|الاقل سعرا|اقتصادي|اقتصاديه)(?: |$)/.test(s)||exact==='low')parts.sort='low'
 if(exact==='high')parts.sort='high'
 if(exact==='large')parts.sort='large'
 if(exact==='recent'||/احدث|اجدد|اخر الاعلانات|اخر العروض/.test(s))parts.sort='new'
 if(exact==='rent')parts.mode='rent'
 if(exact==='ownerOnly'||/من المالك|بدون وسيط|بدون مكتب|من صاحب العقار/.test(s))parts.advertiser='مالك'
 if(exact==='brokerOnly'||/من وسيط|عروض الوسطاء/.test(s))parts.advertiser='وسيط'
 if(exact==='negotiable'||/تقبل التفاوض|قابله للتفاوض|فيها تفاوض/.test(s))parts.neg=1
 if(/بصور|معها صور|مرفق صور|لها صور/.test(s))parts.photos=1
 if(!parts.type&&!exact&&/(?:ابي|ودي|عندكم|ابغي|عرض|ابحث|دور لي|ابغى|اشوف|عطني)/.test(s)){
  let key=findPhrases(s,k=>k.startsWith('type.'))[0];if(key)parts.type=key.slice(5)
 }
 if(!exact&&/قسط|تمويل|بالتقسيط/.test(s)&&!realty)return guidance('finance',parts,s)
 if(!exact&&conversation.item&&!realty&&/كم|هل|وين|بكم|فيه|فيها|غرف|مواصفات|موقعه|صور/.test(s)){
  const answer=catalogueAnswer(s)
  if(!answer.startsWith('ما عندي هالمعلومة'))return answer
 }
 const asksForFeatures=!hasRef&&!/سعر المتر|حديقه الحي|عقد وساطه|عقد ايجار/.test(s)
 if(asksForFeatures){
  const excluded=/(?:^| )(?:بدون|ما ابي) (?:مصعد|مسبح|غرفه|حديقه|مجلس|حوش|سطح|ملحق|موقف|قبو|بلكونه)/.test(s)
  if(excluded)return 'الأوصاف ما تذكر كل التفاصيل، فما أقدر أؤكد غياب هالميزة. تقدر تستفسر عن عرض محدد من المكتب.'+routeLink('contact-us','تواصل معنا')
  let ids=exact?.startsWith('f.')?[exact]:findPhrases(s,k=>k.startsWith('f.'))
  if(parts.district||parts.city)ids=ids.filter(k=>!wordGroups[k].terms.some(term=>matches(parts.district,term)||matches(parts.city,term)))
  if(ids.length){
    parts.feature=ids.map(k=>wordGroups[k].title).join(' + ')
    if(ids.includes('f.ground')&&s.includes('شقه'))parts.type='apt'
    if(ids.includes('f.twoApts')&&!/فيلا|فله|عماره/.test(s)&&!parts.city)delete parts.type
  }
 }
 if(exact==='search'&&!Object.keys(parts).length)return catalogueAnswer('كل العروض')
 if(exact?.startsWith('f.')||exact?.startsWith('type.')||['low','high','large','rent','recent','brokerOnly','ownerOnly','negotiable','search'].includes(exact)){
  return catalogueAnswer('بحث',parts)
 }
 if(!Object.keys(parts).length){
  const match=longestTerms.find(t=>t.length>=4&&expressionIn(s,t)&&!dictionary.get(t).includes('.')&&!['salam','thanks','hello','morning','evening','chat','bye','details','help','search','more'].includes(dictionary.get(t)))
  if(match){let ans=guidance(dictionary.get(match),parts,s);if(ans)return ans}
 }
 const reply=catalogueAnswer(s,parts)
 if(reply.startsWith('ما عندي هالمعلومة'))return reply+chatChoices(['أبي أشتري','أبي أعرض بيتي','قيّم عقارك','تواصل مع المكتب'])
 return reply
}
function botAnswer(question){
 let text=onlyWords(question),prefix=[]
 for(let i=0;i<4&&text;i++){
  const t=greetings.find(term=>text===term||text.startsWith(term+' '))
  if(!t)break
  const group=dictionary.get(t)
  if(!prefix.includes(group))prefix.push(group)
  text=text.slice(t.length).trim()
 }
 if(!dictionary.has(text))text=text.replace(/^(?:لو سمحت|الله يسعدك|بعد اذنك|اذا ما عليك امر|تكفي|تكفون|لاهنت|يا غالي|يا طويل العمر|طيب|ممكن|ياخوي|يا خوي) /,'').replace(/ (?:لو سمحت|تكفي|لاهنت|الله يعافيك)$/,'').trim()
 if(prefix.length&&/^(?:يا خوي|ياخوي|يا غالي|يا الغالي|يا طيب|لك|لكم|والله|جميعا|يا هامه)$/.test(text))text=''
 if(text==='سؤال')text='عندي سؤال'
 const intro=prefix.map(k=>socialReplies[k]).join(' ').replace('حيّاك الله! مساء النور، حيّاك الله!','ومساء النور، حيّاك الله!').replace('حيّاك الله! صباح النور والسرور، حيّاك الله!','وصباح النور، حيّاك الله!')
 if(!text)return intro+(['thanks','bye'].includes(prefix.at(-1))?'':' كيف حاب أخدمك؟')
 return (intro?esc(intro)+'\n\n':'')+answerLocal(text)
}


