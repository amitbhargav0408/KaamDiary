/* KaamDiary - speech parser for Hindi / Hinglish / Gujarati (code-mixed).
   Turns a transcript (from Wispr Flow, the browser, or a demo line) into an intent:
   open | finish | correction | work | money | hisaab | yes | no | incomplete | askAmount | unknown */

const SCRIPT={'आज':'aaj','कल':'kal','परसों':'parson','सुबह':'subah','सवेरे':'subah','शाम':'shaam','रात':'raat','दोपहर':'dopahar','बजे':'baje','बज':'baje','से':'se','तक':'tak','काम':'kaam','किया':'kiya','एडवांस':'advance','एडवान्स':'advance','उधार':'udhaar','मिला':'mila','मिले':'mila','मिली':'mila','दिए':'diye','दिये':'diye','दिया':'diya','रुपये':'rupaye','रुपए':'rupaye','रूपये':'rupaye','रुपया':'rupaye','घंटा':'ghanta','घंटे':'ghanta','ओवरटाइम':'overtime','हाँ':'haan','हां':'haan','हा':'haan','जी':'ji','नहीं':'nahi','नही':'nahi','बस':'bas','हो':'ho','गया':'gaya','हिसाब':'hisaab','कमाई':'kamai','कुल':'kul','टोटल':'total','कितनी':'kitni','कितना':'kitna','कितने':'kitne','बाकी':'baki','बाक़ी':'baki','गलत':'galat','ग़लत':'galat','आया':'aaya','पहुंचा':'aaya','निकला':'nikla','छुट्टी':'chhutti','पेमेंट':'payment','मज़दूरी':'mazdoori','मजदूरी':'mazdoori','पगार':'pagar','सैलरी':'pagar','महीने':'mahine','ठीक':'theek','सही':'sahi','बदलो':'badlo','खोलो':'kholo','डायरी':'diary','वाला':'wala','करो':'karo','सेव':'save','पूरी':'poori',
 'एक':'ek','दो':'do','तीन':'teen','चार':'char','पांच':'paanch','पाँच':'paanch','छह':'chhah','छः':'chhah','सात':'saat','आठ':'aath','नौ':'nau','दस':'das','ग्यारह':'gyarah','बारह':'barah','सौ':'sau','हज़ार':'hazaar','हजार':'hazaar','डेढ़':'dedh','ढाई':'dhai','साढ़े':'sadhe','पचास':'pachaas','बीस':'bees',
 'આજે':'aaj','આજ':'aaj','ગઈકાલે':'kal','કાલે':'kal','સવારે':'subah','સવાર':'subah','સાંજે':'shaam','સાંજ':'shaam','રાત્રે':'raat','બપોરે':'dopahar','વાગ્યે':'baje','વાગ્યા':'baje','વાગે':'baje','થી':'se','સુધી':'tak','કામ':'kaam','કર્યું':'kiya','ઉપાડ':'advance','એડવાન્સ':'advance','મળ્યા':'mila','મળ્યો':'mila','મળી':'mila','લીધો':'mila','લીધા':'mila','આપ્યા':'diye','રૂપિયા':'rupaye','કલાક':'ghanta','ઓવરટાઈમ':'overtime','હા':'haan','ના':'nahi','નહીં':'nahi','બસ':'bas','થઈ':'ho','ગયું':'gaya','હિસાબ':'hisaab','કમાણી':'kamai','બાકી':'baki','ખોટું':'galat','આવ્યો':'aaya','ગયો':'gaya','મજૂરી':'mazdoori','પગાર':'pagar','બરાબર':'theek','સાચું':'sahi','કેટલી':'kitni','કેટલા':'kitne','કેટલો':'kitna',
 'એક':'ek','બે':'be','ત્રણ':'tran','ચાર':'char','પાંચ':'paanch','છ':'chha','સાત':'saat','આઠ':'aath','નવ':'nav','દસ':'das','અગિયાર':'agiyar','બાર':'baar','સો':'sau','હજાર':'hazaar','દોઢ':'dedh','અઢી':'dhai','સાડા':'sadhe','પચાસ':'pachaas'};
const ALIAS={saadhe:'sadhe',sade:'sadhe',saade:'sadhe',thi:'se',sudhi:'tak',sudi:'tak',vaage:'baje',vage:'baje',vagye:'baje',vagya:'baje',baj:'baje',clock:'baje',o:'',upad:'advance',upaad:'advance',adv:'advance',advans:'advance',advanced:'advance',edvance:'advance',udhar:'udhaar',aaje:'aaj',aje:'aaj',aj:'aaj',gaikale:'kal',gaikal:'kal',kale:'kal',kaal:'kal',kalak:'ghanta',kalaak:'ghanta',savare:'subah',savar:'subah',sawere:'subah',savere:'subah',subha:'subah',morning:'subah',sham:'shaam',saanje:'shaam',sanje:'shaam',evening:'shaam',bapore:'dopahar',afternoon:'dopahar',ratre:'raat',rat:'raat',night:'raat',ghante:'ghanta',ghanto:'ghanta',hours:'ghanta',hour:'ghanta',hr:'ghanta',hrs:'ghanta',rupees:'rupaye',rupee:'rupaye',rupaiye:'rupaye',rupiya:'rupaye',rupiye:'rupaye',rupay:'rupaye',rupye:'rupaye',rs:'rupaye',ha:'haan',han:'haan',haa:'haan',haanji:'haan',hanji:'haan',yes:'haan',ok:'haan',okay:'haan',thik:'theek',barabar:'theek',nai:'nahi',nahin:'nahi',no:'nahi',na:'nahi',majdoori:'mazdoori',mazduri:'mazdoori',majduri:'mazdoori',majuri:'mazdoori',wages:'mazdoori',pagaar:'pagar',salary:'pagar',hisab:'hisaab',hishab:'hisaab',baaki:'baki',bakki:'baki',pasun:'se',paryant:'tak',vajta:'baje',karyu:'kiya',kiye:'kiya',kia:'kiya',mile:'mila',mili:'mila',malya:'mila',lidho:'mila',lidha:'mila',aya:'aaya',aayaa:'aaya',aavyo:'aaya',gayo:'gaya',from:'',till:'tak',until:'tak'};
const NUM={ek:1,one:1,do:2,two:2,be:2,teen:3,tin:3,three:3,tran:3,char:4,chaar:4,four:4,paanch:5,panch:5,five:5,chhah:6,chhe:6,che:6,cheh:6,chha:6,six:6,saat:7,sat:7,seven:7,aath:8,aat:8,eight:8,nau:9,nine:9,nav:9,das:10,dus:10,ten:10,gyarah:11,gyara:11,eleven:11,agiyar:11,barah:12,bara:12,baar:12,twelve:12,bees:20,twenty:20,vees:20,pachees:25,tees:30,thirty:30,chalis:40,chaalis:40,forty:40,pachaas:50,pachas:50,fifty:50};
const MULT={sau:100,so:100,saw:100,sow:100,hundred:100,hazaar:1000,hazar:1000,hajar:1000,hajaar:1000,thousand:1000,k:1000};
const FRAC={dedh:1.5,dhai:2.5,dhaai:2.5,adhai:2.5};
const AMBIG=new Set(['do','be','che','chhe','sat','baar','bara','nav','tin','aat']);
const NEXTCTX=new Set(['baje','tak','se','sau','hazaar','hazar','hajar','ghanta','rupaye','hundred','thousand','overtime','am','pm']);
const PREVCTX=new Set(['se','tak','subah','shaam','raat','dopahar','advance','to']);
const GUJW=new Set(['thi','sudhi','karyu','aaje','upad','upaad','che','chhe','lidho','lidha','malya','vaage','vagye','kalak','saanje','savare','gaikale','maru','mane','ketla','ketli','bapore','hato','aavyo']);

function normalize(raw){
 let t=String(raw||''),lang='hing';
 if(/[઀-૿]/.test(t))lang='gu';else if(/[ऀ-ॿ]/.test(t))lang='hi';
 t=t.replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-2790);
 t=t.toLowerCase().replace(/(\d),(\d)/g,'$1$2').replace(/₹/g,' rupaye ').replace(/-/g,' - ').replace(/(\S)(થી)/g,'$1 $2');
 t=t.replace(/(\d)([^\d\s:.])/g,'$1 $2').replace(/([^\d\s:.])(\d)/g,'$1 $2');
 t=t.replace(/(\d)[.:](?!\d)/g,'$1 ').replace(/[,!?।|;"'“”‘’()\[\]…]/g,' ').replace(/(^|\s)[.:]+|[.:]+(?=\s|$)/g,' ');
 const raw0=t.split(/\s+/).filter(Boolean);
 if(lang==='hing'&&raw0.some(w=>GUJW.has(w)))lang='gu';
 const toks=raw0.map(w=>SCRIPT[w]!=null?SCRIPT[w]:w).map(w=>ALIAS[w]!=null?ALIAS[w]:w).filter(Boolean);
 const isD=w=>/^\d+(\.\d+)?$/.test(w||'');
 const numOk=i=>{const w=toks[i];if(isD(w)||FRAC[w]!=null)return true;if(w==='sadhe')return i+1<toks.length&&numOk(i+1);
  if(NUM[w]==null)return false;if(!AMBIG.has(w))return true;return PREVCTX.has(toks[i-1])||NEXTCTX.has(toks[i+1])||MULT[toks[i+1]]!=null||isD(toks[i-1])};
 const out=[];let lowConf=false,i=0;
 while(i<toks.length){
  if(/^\d{1,2}[:.]\d{2}$/.test(toks[i])||!numOk(i)){out.push(toks[i]);i++;continue}
  let total=0,cur=0,lastPlain=false,half=false,got=false;
  while(i<toks.length){
   const w=toks[i];
   if(w==='sadhe'&&!got){half=true;i++;continue}
   if(isD(w)){if(lastPlain)break;cur+=parseFloat(w);lastPlain=got=true;i++;continue}
   if(FRAC[w]!=null&&!got){cur+=FRAC[w];lastPlain=got=true;i++;continue}
   if(NUM[w]!=null&&(got?!lastPlain:numOk(i))){cur+=NUM[w];lastPlain=got=true;i++;continue}
   if(MULT[w]!=null&&got){if(/^(so|saw|sow)$/.test(w)&&lang!=='gu')lowConf=true;const m=MULT[w];if(m===100)cur=(cur||1)*100;else{total+=(cur||1)*m;cur=0}lastPlain=false;i++;continue}
   break;
  }
  if(!got){out.push(toks[i]);i++;continue}
  let v=total+cur;if(half)v+=v>=1000?500:v>=100?50:0.5;
  out.push(String(v));
 }
 return {s:out.join(' '),toks:out,lowConf,lang};
}
const MK='subah|dopahar|shaam|raat';
const hm=x=>{if(/[:]/.test(x)||/\.\d\d$/.test(x)){const [a,b]=x.split(/[:.]/);return +a+(+b)/60}return parseFloat(x)};
const mkOf=(m,ap)=>m||(ap==='am'?'subah':ap==='pm'?'shaam':null);
function applyMk(h,mk,isEnd){
 if(mk==='subah')return h>=12?h-12:h;
 if(mk==='dopahar')return h<=5?h+12:h;
 if(mk==='shaam')return h<12?h+12:h;
 if(mk==='raat')return h>=6&&h<12?h+12:h===12?24:h<6?(isEnd?h+24:h):h;
 return h;
}
function endFor(st,eh,emk){let v;if(emk){v=applyMk(eh,emk,true);if(v<=st)v+=24}else{v=eh;while(v<=st)v+=12}return v}
function resolveRange(sh,smk,eh,emk){
 if(sh>24||eh>24)return null;
 if(smk){const st=applyMk(sh,smk,false);return {start:st,end:endFor(st,eh,emk)}}
 const opt=a=>({start:a,end:endFor(a,eh,emk)});
 if(!emk&&sh<12&&sh%12===eh%12)return {...opt(sh),amb:[opt(sh),opt(sh+12)]};
 if(sh<5&&sh>0)return {...opt(sh+12),amb:[opt(sh),opt(sh+12)]};
 return opt(sh);
}
function parse(text){
 const N=normalize(text);let s=' '+N.s+' ';
 const has=re=>new RegExp(' ('+re+') ').test(s);
 const r={raw:text,s:N.s,lang:N.lang,intent:'unknown'};
 const nt=N.toks.length;
 if(nt<=6){if(has('nahi|galat|badlo|cancel|mat'))r.yn='no';else if(has('haan|theek|sahi|save|bilkul|correct|right|karo|ji'))r.yn='yes'}
 if(has('kaamdiary|diary')&&has('kholo|khol|open|chalu')){r.intent='open';return r}
 if(has('bas')||/^(aaj ka )?(kaam )?(ho gaya|khatam|done)( hai)?$/.test(N.s.trim())){r.intent='finish';return r}
 const re1=new RegExp(` (?:(${MK}) )?(\\d{1,2}(?:[:.]\\d{1,2})?) (baje|am|pm)`);
 let m;
 if(has('galat|badal|badlo|nahi tha|asal|actually|change')&&has('kal|parson|aaj')&&(m=s.match(re1))){
  const field=has('gaya|nikla|chhutti|chhuta|chala|end')&&!has('aaya|shuru|start')?'end':'start';
  r.intent='correction';r.corr={day:has('parson')?-2:has('kal')?-1:0,field,h:hm(m[2]),mk:mkOf(m[1],m[3])};return r;
 }
 let ot=null;
 m=s.match(/ (\d+(?:\.\d+)?) ghanta (?:ka |extra |ka extra )?(?:overtime|ot|extra|zyada|jyada|vadhare) /)||s.match(/ (?:overtime|ot) (?:bhi )?(\d+(?:\.\d+)?)(?: ghanta)? /);
 if(m){ot=parseFloat(m[1]);s=s.replace(m[0],' ')}
 const re=new RegExp(` (?:(${MK}) )?(\\d{1,2}(?:[:.]\\d{1,2})?)(?: baje)?(?: (am|pm))?(?: baje)? (?:se|to|-)(?: lekar)? (?:(${MK}) )?(\\d{1,2}(?:[:.]\\d{1,2})?)(?: (am|pm))?(?: baje)?(?: tak)? `);
 m=s.match(re);
 if(m){const tr=resolveRange(hm(m[2]),mkOf(m[1],m[3]),hm(m[5]),mkOf(m[4],m[6]));if(tr){r.times=tr;s=s.replace(m[0],' ')}}
 const tk=s.trim().split(' ');let amount=null;
 tk.forEach((w,i)=>{if(/^\d+(\.\d+)?$/.test(w)&&!/^(baje|ghanta|din|am|pm|tarikh)$/.test(tk[i+1]||'')){const v=parseFloat(w);if(v>=10&&(amount==null||v>amount))amount=v}});
 const kind=has('advance|udhaar|peshgi')?'advance':has('mazdoori|pagar|payment|hafta|poori')?'payment':null;
 const workW=has('kaam|kiya|duty|shift');
 if(amount!=null)r.money={amount,kind,lowConf:N.lowConf,alt:amount>=100?Math.round(amount/10):amount*10};
 if(r.times){r.intent='work';r.ot=ot;return r}
 if(r.money){r.intent='money';return r}
 if(has('hisaab|kamai|baki|total|kul|pending')||(has('kitna|kitni|kitne')&&has('paisa|paise|bana|hua|hui|mila'))){r.intent='hisaab';return r}
 if(r.yn&&!workW){r.intent=r.yn;return r}
 if(workW){r.intent='incomplete';return r}
 if(has('advance')){r.intent='askAmount';return r}
 return r;
}

export { normalize, parse, applyMk, endFor };
