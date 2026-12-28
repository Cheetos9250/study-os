#!/usr/bin/env node
'use strict';
/* Builds language-os/tatoeba.json (practice sentences of the Chinese games) from the Tatoeba exports.
   Put these files, unpacked, in one folder (https://downloads.tatoeba.org/exports/):
     per_language/cmn/cmn_sentences_detailed.tsv, cmn-eng_links.tsv, cmn_transcriptions.tsv · per_language/eng/eng_sentences_detailed.tsv · users_sentences.csv
   Run: node scripts/build-tatoeba.cjs <folder>
   Kept: sentences whose characters are all covered by words of the app, with an English translation. A sentence is left out when its pinyin is not certain
   (Tatoeba's pinyin and the rules in READ below must agree), when somebody marked it as wrong, or when its content does not suit a study app. */
const fs=require('fs'),path=require('path'),rl=require('readline');
const L=path.join(__dirname,'..','language-os'),J=f=>JSON.parse(fs.readFileSync(path.join(L,f),'utf8'));
const {merge}=require('../language-os/wordnest-hsk.js');
const DECK=new Map();for(const c of merge(J('study-decks.json').decks.find(d=>d.key==='zh'),J('hsk-cards.json')).cards)if(!DECK.has(c[1]))DECK.set(c[1],c[7][1]);
const DICT=new Map();{const dir=path.join(__dirname,'..','data','cedict');for(const f of fs.readdirSync(dir))if(/^\d+\.json$/.test(f))for(const [k,v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))))DICT.set(k,v.map(r=>r[0]));}

const MARK={'̄':1,'́':2,'̌':3,'̀':4},HAN=/\p{Script=Han}/u;
const flat=p=>{let a='',t='';for(const ch of p.toLowerCase().normalize('NFD')){if(MARK[ch])t+=MARK[ch];else if(ch==='̈')a=a.slice(0,-1)+'v';else if(/[a-z]/.test(ch))a+=ch;}return [a,t];};
const syll=p=>[...p.toLowerCase().replace(/u:|ü/g,'v').matchAll(/([a-z]+)([1-5])/g)].map(m=>[m[1],+m[2]]);
const mark=([s,t])=>{const v=s.replace(/v/g,'ü');if(t===5)return v;let i=v.search(/[ae]/);if(i<0)i=v.indexOf('ou');if(i<0)i=Math.max(...[...'iouü'].map(x=>v.lastIndexOf(x)));return (v.slice(0,i+1)+['','̄','́','̌','̀'][t]+v.slice(i+1)).normalize('NFC');};
/* same reading: the letters match and so do the tones, a neutral tone on either side counts as the same */
const same=(deck,s)=>{const [a,t]=flat(deck);if(a!==s.map(x=>x[0]).join(''))return false;const u=s.map(x=>x[1]).join('');return t.length===s.length?[...t].every((x,i)=>x===u[i]||u[i]==='5'):u.replace(/5/g,'')===t||t.length<s.length;};

/* the reading of a word that has more than one: [the text before it, the text after it] decide; '' = not sure, leave the sentence out */
const has=(re,s)=>re.test(s);
const READ={
 得:(a,b)=>has(/(赢|获|取|值|懂|记|觉|显|难|求)$/,a)||has(/^(到|了|分|奖|过|出|病)/,b)?(has(/[听看见找买做]$/,a)?'':'de2'):has(/(我|你|您|他|她|它|们|还|就|总|都|也|必|可|只|人|谁|天|又|真|这|那|才|非|事|子)$/,a)?'dei3':'de5',
 还:(a,b)=>has(/^(给|钱|书|了|回|清|不起|款|债|车)/,b)||has(/(归|偿|要|想|不|没|把.{1,6}|来|去|该|能|必须|时|到期)$/,a)&&!has(/^(是|有|没|不|在|想|要|会|能|得|没有|可以|需要|好|早|很|小|年轻|活|记|需|应|行)/,b)?'huan2':'hai2',
 长:(a,b)=>has(/^(大|不大|高|得|胖|出|成|什么|着|满|相|个|回|到|在)/,b)||has(/(生|成|增|校|市|部|家|队|班|船|院|会|店|社|助|越|头发|慢慢|地)$/,a)?'zhang3':'chang2',
 了:(a,b)=>has(/(不|得)$/,a)||has(/^(解|不起|结|断)/,b)?'liao3':'le5',
 地:(a,b)=>has(/^(上|下|方|球|图|铁|面|点|区|位|址|板|震|道|里|理|毯|狱|形|质|主|平|带|产|段|势|铺|洞|瓜|名)/,b)||has(/(土|草|绿|各|当|外|本|扫|田|陆|场|基|产|内|目的|胜|墓|营|空|满|圣|每|此|两|在|到|拖|山|雪|湿|林|这|那|一|块|的)$/,a)?'di4':'de5',
 着:(a,b)=>has(/^(火|凉|急|迷)/,b)||has(/(睡|找|睡不|睡得|找不|用不|用得|够不|够得|摸不|管不|犯不|猜)$/,a)?'zhao2':'zhe5',
 只:(a,b)=>has(/([一两二三四五六七八九十百几半这那哪每多]|许多|多少)$/,a)&&!has(/^(是|有|要|能|会|想|不|剩)/,b)?'zhi1':has(/[一两二三四五六七八九十百几半这那哪每多]$/,a)?'':'zhi3',
 干:(a,b)=>has(/^(净|燥|杯|旱|脆|涉|扰|货|洗)/,b)||has(/(饼|晒|晾|擦|吹|烘|喝|烤|风|口|太|很|都|变|弄|肉|流)$/,a)?'gan1':'gan4',
 重:(a,b)=>has(/^(新|复|来|做|写|开|建|重|说|逢|叠|读|演|播|返|归|申|温|组|启)/,b)||has(/(双|一|两)$/,a)?'chong2':'zhong4',
 种:(a,b)=>has(/^(树|花|菜|地|田|植|下|在|了|着|的|水果|蔬菜|玫瑰)/,b)||has(/(不|来|正在|院子里|园里|上)$/,a)?'zhong4':'zhong3',
 空:(a,b)=>has(/(有|没|没有|抽|填|得|不)$/,a)&&!has(/^(气|调|房|位|座|的)/,b)||has(/^(闲|隙|白|缺)/,b)?'kong4':has(/^(位|座|出)/,b)?'':'kong1',
 为:(a,b)=>has(/(作|成|认|以|称|变|改|视|选|被.{0,8}|当|分|最|名|因|不)$/,a)||has(/^(难|止|生|人|期)/,b)?'wei2':has(/^(数|主|首|时|例|害|[一两二三四五六七八九十百零])/,b)?'':'wei4',
 行:(a,b)=>has(/(银|[一二三四五六七八九十两几这那第]|外|内|同|本|改|各|排|隔|每)$/,a)||has(/^(业|列|情|家)/,b)?'hang2':'xing2',
 数:(a,b)=>has(/^(到|数|一数|了|不清|不完|钱|得|着|羊|过|起来)/,b)&&!has(/(人|次|少|多)$/,a)?'shu3':'shu4',
 教:(a,b)=>has(/^(育|师|授|室|练|堂|会|材|科|学|训|徒|养|皇|义|程|导|条|诲)/,b)||has(/(请|指|信|宗|佛|基督|受|说|管|助|任)$/,a)?'jiao4':'jiao1',
 背:(a,b)=>has(/^(着|包|起|上|负|了一个|黑锅)/,b)?'bei1':'bei4',
 倒:(a,b)=>has(/^(下|塌|闭|霉|在|了|地|台|头|班|卖|车去)/,b)&&!has(/^(在意)/,b)||has(/(摔|跌|打|推|昏|晕|病|撞|吹|绊|滑|绊|放|难|不|拉|累|醉|压|击)$/,a)?(has(/^(车|水|茶|酒|咖啡|过来|流)/,b)?'dao4':'dao3'):'dao4',
 当:(a,b)=>has(/^(作|成|真|做|铺|回事|天就)/,b)||has(/(上|适|恰|妥|正|不|典)$/,a)?has(/^(作|成|真|做|铺|回事)/,b)||has(/(上|适|恰|妥)$/,a)?'dang4':'':'dang1',
 发:(a,b)=>has(/^(型|廊|夹|带|胶|卷|梢|色|际)/,b)||has(/(头|理|长|短|白|黑|金|假|洗|秀|剪|染|烫|梳|卷|红|毛|银|脱|护|怒)$/,a)?'fa4':'fa1',
 分:(a,b)=>has(/(成|身|养|过|本|充|部|水|天|缘|名|职|十|一)$/,a)?has(/(十|一)$/,a)?has(/^(钟|之|钱)/,b)?'fen1':'':'fen4':has(/^(量|子|内|外)/,b)?'fen4':'fen1',
 差:(a,b)=>has(/(出|邮)$/,a)?'chai1':has(/^(别|异|距|错|价|额)/,b)||has(/(时|误|温|落|相|偏|视)$/,a)?'cha1':'cha4',
 调:(a,b)=>has(/^(查|动|用|换|头|研|包|离|职|派|遣|任|走|到)/,b)||has(/(强|语|声|单|音|格|曲|腔|色|论|高|基|笔|步)$/,a)?'diao4':'tiao2',
 假:(a,b)=>has(/^(期|日|条)/,b)||has(/(放|请|度|休|寒|暑|病|产|长|天|事|年|月|周|个)$/,a)?'jia4':'jia3',
 转:(a,b)=>has(/^(来转|动着|圈|盘|速|椅|着|悠)/,b)||has(/(团团|绕.{0,6}|旋|公|自|打)$/,a)?'zhuan4':has(/^(动)/,b)?'':'zhuan3',
 传:(a,b)=>has(/^(记|奇|略)/,b)||has(/(自|水浒|外|列)$/,a)?has(/^奇/,b)?'chuan2':'zhuan4':'chuan2',
 乐:(a,b)=>has(/^(队|器|曲|谱|团|章|坛|手|理|迷)/,b)||has(/(音|声|奏|爵士|民|管弦|交响|配|器|古典)$/,a)?'yue4':'le4',
 系:(a,b)=>has(/^(着|上|好|紧|领带|鞋带|安全带|围)/,b)?'ji4':'xi4',
 正:(a,b)=>has(/^(月)/,b)?'zheng1':'zheng4',
 朝:(a,b)=>has(/^(阳|气|霞|夕|一日|三暮)/,b)||has(/(今|有)$/,a)?'zhao1':'chao2',
 血:()=>'xue4',
 角:(a,b)=>has(/^(色|逐|斗)/,b)||has(/(主|配|名|女|男)$/,a)?'jue2':'jiao3',
 省:(a,b)=>has(/(反|不|内|自)$/,a)?'':'sheng3',
 强:(a,b)=>has(/^(迫|求|词|辩)/,b)||has(/(勉|倔)$/,a)?'':'qiang2',
 看:(a,b)=>has(/^(守|护|管|家|门|孩子|押)/,b)?'':'kan4',
 好:(a,b)=>has(/^(奇(?!怪)|客|学|动|战|胜|色|酒|斗)/,b)||has(/(爱|喜|癖|嗜|友)$/,a)?has(/(好|要|地|能|不)$/,a)?'':'hao4':'hao3',
 难:(a,b)=>has(/(灾|苦|遇|逃|避|空|海|磨|患|落|受|非|危)$/,a)||has(/^(民|友)/,b)?'nan4':'nan2',
 中:(a,b)=>has(/^(奖|毒|彩|风|意|暑|弹|计|了|枪|邪)/,b)||has(/(打|击|猜|看|选|射|命|投|说|相|料)$/,a)?'zhong4':'zhong1',
 少:(a,b)=>has(/^(年|女|爷|儿)/,b)||has(/(青|老|年)$/,a)?'shao4':'shao3',
 都:(a,b)=>has(/^(市|城|会区|督)/,b)&&!has(/(们|人|家)$/,a)||has(/(首|古|成|京|国|故|迁)$/,a)?'du1':'dou1',
 几:()=>'ji3',大:(a,b)=>has(/^(夫)/,b)?'dai4':'da4',相:(a,b)=>has(/^(机|片|册|貌|声)/,b)||has(/(照|真|长|亮|首)$/,a)?'xiang4':'xiang1',
 场:(a,b)=>'chang3',片:()=>'pian4',打:(a,b)=>has(/^(鸡蛋|啤酒|铅笔|玫瑰|呢)/,b)||has(/(一|两|几|成)$/,a)&&!has(/^(就|开|听|电|算|折|扫|仗|赌|架|招)/,b)?has(/^(鸡蛋|啤酒|铅笔|玫瑰|呢)/,b)||has(/好几$/,a)?'da2':'':'da3',
 喂:(a,b)=>has(/^[，！？,!?]/,b)?'wei2':'wei4',节:()=>'jie2',更:(a,b)=>has(/^(新|改|换|衣|年|正)/,b)||has(/(变|三|五|半夜三)$/,a)?has(/^正/,b)&&!has(/^正确/,b)||has(/^(新|改|换|衣|年)/,b)?'geng1':'geng4':'geng4',
 把:()=>'ba3',的:(a,b)=>has(/(目)$/,a)?'di4':has(/^确/,b)?'di2':has(/打$/,a)&&has(/^(去|来|回)/,b)?'di1':'de5',那:()=>'na4',哪:(a,b)=>has(/^[，。！？,!?]/,b)||b===''?'na5':'na3',子:()=>'zi3',
 弹:(a,b)=>has(/^(药|头|壳|道)/,b)||has(/(子|炸|炮|导|枪|中)$/,a)?'dan4':'tan2',
 间:(a,b)=>'jian1',量:(a,b)=>has(/^(一量|身|体温|尺寸|血压|了|过)/,b)?'liang2':'liang4',便:(a,b)=>has(/^宜/,b)?'pian2':'bian4',
 兴:(a,b)=>has(/(高|扫|尽|助|即|余|感)$/,a)||has(/^(趣|致)/,b)?'xing4':'xing1',觉:(a,b)=>has(/(睡|午|一|好|大|懒)$/,a)?'jiao4':'jue2',
 应:(a,b)=>has(/^(该|当)/,b)?'ying1':has(/(反|答|回|适|供|响|对|效)$/,a)||has(/^(付|对|用|邀|聘|变)/,b)?'ying4':'',
 切:(a,b)=>has(/(一|亲|密|迫|急|关|确|恳|深)$/,a)?'qie4':'qie1',处:(a,b)=>has(/^(理|于|在|罚|境|方|分|死)/,b)||has(/(相|独|共)$/,a)?'chu3':'chu4',
 结:(a,b)=>has(/^(实|巴)/,b)?'jie1':has(/^果/,b)&&has(/(树|会|只|花|能)$/,a)?'jie1':'jie2',盛:()=>'',露:()=>'',薄:()=>'',冲:()=>'',曲:()=>'',称:(a,b)=>has(/^(职)/,b)||has(/(对|匀|相)$/,a)?'':'cheng1',
 啊:()=>'a5',呢:()=>'ne5',吧:(a,b)=>has(/(酒|网)$/,a)?'ba1':'ba5',过:()=>'guo4',个:()=>'ge4',没:(a,b)=>has(/^(收|落)/,b)||has(/(淹|沉|出|吞|埋)$/,a)?'':'mei2',和:(a,b)=>has(/(暖|软)$/,a)?'huo5':'he2',给:(a,b)=>has(/^予/,b)||has(/(供|配|补|自)$/,a)?'ji3':'gei3',
 提:(a,b)=>has(/^防/,b)?'':'ti2',约:()=>'yue1',合:()=>'he2',化:()=>'hua4',区:()=>'qu1',任:()=>'ren4',追:()=>'zhui1',弄:()=>'nong4',厂:()=>'chang3',接:()=>'jie1',别:()=>'bie2',
};
const LOOSE=new Set([...'很不没太最更这那哪每一二两三四五六七八九十几半我你他她它您的了是有在也都就还再又真好多个']);          // 很多, 不会, 这本 … stay separate words
const PUNCT={',':'，','.':'。','?':'？','!':'！',';':'；',':':'：','，':'，','。':'。','？':'？','！':'！','；':'；','：':'：','、':'、','“':'“','”':'”','…':'…'};
const RUDE=/\b(sex\w*|rap(e|ed|ist|ing)|porn\w*|naked|nude|penis\w*|vagina\w*|breasts?|orgasm\w*|masturbat\w*|condoms?|prostitut\w*|whore\w*|slut\w*|bitch\w*|fuck\w*|shit\w*|bastard\w*|asshole|ass|dick|damn\w*|hell|suicide|kill\w*|murder\w*|stab\w*|torture\w*|hang(ed)? (himself|herself|myself)|nazi\w*|hitler|terroris\w*|bomb\w*|gun|guns|shoot\w*|shot (him|her|me|dead)|corpse\w*|virgin\w*|gay|lesbian\w*|homosexual\w*|jew\w*|muslim\w*|islam\w*|nigg\w*|fag\w*|retard\w*|drunk\w*|drugs|heroin|cocaine|marijuana|make love|made love|making love|sleep with|slept with|intercourse|menstruat\w*|period cramps|abortion|idiots?|moron\w*|piss\w*|fart(s|ed|ing)?|crap|crappy|sucks|tits|erotic\w*|horny|cunt|testic\w*|semen|sperm|genital\w*|diarrh\w*|communis\w*|tibet\w*|taiwan\w*|dictator\w*|war|massacre\w*|behead\w*|execut(ed|ion)|slave\w*|racis\w*|die in|want to die|go die|drop dead)\b/i;
const RUDEZH=/性交|做过?爱|想死|(?<!妈)妈的|他妈(?!妈)|操你|去死|婊|妓|屁|傻[Bb逼]|混蛋|王八|自杀|杀|强奸|尸|裸|处女|性感|性生活|性爱|鬼子/;

/* read by hand on 25 Dec 2026: ids of Chinese sentences with a mistake (我的马马, 你是哪国家) and of English ones that say something else than their Chinese (我不能 "I can", 气候 "weather"); 28 Dec 2026: 你们不是狗, not a sentence to learn from */
const WRONG=new Set('406353 1754766 2301 2323 24932 31585 41464 63597 288678 308837 312843 317428 328706 335846 336495 341839 391115 419948 425598 432905 437150 456373 465862 465863 484984 679860 842230 858948 861589 899603 1020093 1041694 1213517 1345857 1351564 1488089 1490796 1494685 1774642 1956085 2051764 2062916 2252171 2276505 2301273 2333760 2383452 2398222 2410920 2431100 2456025 2518631 2546603 2679242 2757042 3011079 3170677 3312061 3312380 3408800 3534651 3693814 3703482 3783437 4736966 4844986 4846786 4846804 5102300 5136396 5569528 5574453 5617262 5870608 5967743 5981469 6051007 6343838 6452020 8303970 8500212 8851871 8928634 8931967 8932444 9401910 9415034 9956621 10086489 10533266 10540384 10696113 10855059 10900104 12568752 13850774 13943785 13949853 14023289 347708 375972 676558 819391 843468 1514150 4177488 5096730 5136642 5574489 5842644 5845593 7768297 8885792 8932582 9435178'.split(' '));
/* both languages ask, or neither does: 你在家吗。 has no question mark, so another copy of it is used */
const asks=t=>/[?？]["'”’]?$/.test(t.trim());
const wordy=new Intl.Segmenter('zh',{granularity:'word'}),MX=6;
/* cut the characters into words: words of the app; a dictionary word that is not in the app is kept whole when its parts would mean something else (鞋子, 加拿大) */
/* two-character words that only one of the two sources (Tatoeba's pinyin, Intl.Segmenter) keeps together; checked by hand. Without this they fall apart; others (花 都, 借 支) must stay apart */
const SURE=new Set('左转 右转 往前 出事 洗脸 全都 吃药 找零 受够 进城 干活 后退 冷静 碰头 车子 第一 睡着 早起 到家 放过 合群 上海 点菜 下个 上个 要点 找头 快点 向前 取笑 上山 门牙 长发 死心 别离 挂科 北风 像话 跟上 日出 出错 可笑 起子 深受 洗头 下月 人人 生来 刷卡 点钟 天书 喝酒 年前 老歌 打断 大三 组装 装病 升起 换钱 年少 喝茶 从不 改动 日元 谈谈 环游 拉黑 洗碗 用完 弄丢 天天 外号 发胖 考拉 小跑 关爱 上场 中号 忙着 从没 旧书 前排 长龙 油灯 停课 做完 周日 全天 留给 头像 抓伤 小狗 向来 急事 并不 静养 深爱 光是 点心 看好 心跳 读懂 手套 心眼 洗手 成名 天分 后院 大号 选中 可信 总和 借给 当真 打错 过时 出外 抓饭 大一 送行 毛线 前来 带回 百年 龙猫 跑题 坏话 茶水 和好 差事 整夜 关掉 少见 连通 倒是 大桥 脚下 进出 大街 借钱 久等 发车 茶点 谈到 开灯 街区 爸妈 弄坏 大写 变得 用来 领到 名叫 走出 红线 买票 成人 口气 凉茶 头上 想像 合脚 比起 嘴里 死后 说到 绿地 面汤 种类 当成 海里 开走 叫喊 写信 草图 跑出 中线 话费 考上 月球 卖掉 送人 外头 坐车 分给 赶路 爱才 修好 来电 接手 发给 口信 满分 高等 饿死 脸书 牛排 派对 准时 刷牙 举起 想出 吃饱 出名'.split(' '));
function cut(h,whole,both,ifs){
 const n=h.length,B=Array(n+1).fill(null);B[0]=[0];
 for(let i=0;i<n;i++)if(B[i])for(let k=1;k<=MX&&i+k<=n;k++){
  const w=h.slice(i,i+k),mine=DECK.has(w),one=whole.has(i+','+k);
  if(w==='的话'&&!ifs)continue;
  if(!mine&&!(k>1&&one&&DICT.has(w)&&(both.has(i+','+k)||k>2||SURE.has(w))&&(!LOOSE.has(w[0])||SURE.has(w))&&!'得的'.includes(w[0])&&!'的了吗呢吧'.includes(w[k-1])))continue;
  const c=B[i][0]+(mine?1:1.3)+(one||k===1?0:.4);
  if(!B[i+k]||c<B[i+k][0])B[i+k]=[c,w,i];
 }
 if(!B[n])return null;
 const out=[];for(let i=n;i>0;i=B[i][2])out.unshift(B[i][1]);return out;
}
function line(text,latn,why){
 const h=[...text].filter(c=>HAN.test(c)).join(''),sy=syll(latn);
 if(sy.length!==h.length)return why('pinyin does not fit the characters');
 const whole=new Set(),also=new Set();let at=0;for(const w of latn.split(/\s+/)){const k=syll(w).length;if(k)whole.add(at+','+k);at+=k;}
 at=0;for(const s of wordy.segment(text)){const k=[...s.segment].filter(c=>HAN.test(c)).length;if(k){const id=at+','+k;if(whole.has(id))also.add(id);whole.add(id);}at+=k;}
 const ws=cut(h,whole,also,/(如果|要是|假如|的话[，,])/.test(text)&&!/[听说].{1,4}的话/.test(text));if(!ws)return why('no clear word cut');if(ws.length<3)return why('fewer than three words');          // buildSentences needs three
 const pos=[];[...text].forEach((c,i)=>{if(HAN.test(c))pos.push(i);});
 const chars=[...text],out=[];let i=0,p=0;
 for(const w of ws){
  while(p<pos[i]){const q=chars[p++];if(/\s/.test(q))continue;if(!PUNCT[q])return why('odd punctuation');out.push(PUNCT[q]);}
  if(pos[i+w.length-1]-pos[i]!==w.length-1)return why('a word is cut by punctuation');
  const s=sy.slice(i,i+w.length),deck=DECK.get(w);let py='';
  if(READ[w]){
   const want=READ[w](chars.slice(0,pos[i]).join(''),chars.slice(pos[i]+1).join('').replace(/\s/g,'')),m=syll(want)[0];
   if(!m)return why('pinyin not certain');
   /* a neutral tone in Tatoeba's pinyin is fine only for the word's usual reading (看看, 走过) */
   if(m[0]!==s[0][0]||(m[1]!==s[0][1]&&w!=='啊'&&!(s[0][1]===5&&deck&&same(deck,[m]))))return why('pinyin not certain');
   if(!deck||!same(deck,[m])||flat(deck)[1]!==(m[1]===5?'':String(m[1])))py=mark(m);
  }else if(deck){
   const sandhi=s.map((x,k)=>w[k]==='一'||w[k]==='不'?[x[0],flat(deck)[1][k]?+flat(deck)[1][k]:x[1]]:x);
   if(!same(deck,sandhi)){
    if(w.length===1)return why('pinyin not certain');
    const [a,t]=flat(deck);if(a!==s.map(x=>x[0]).join('')||[...t].length===s.length&&!s.some(x=>x[1]===5)&&t!==sandhi.map(x=>x[1]).join(''))return why('pinyin not certain');
   }
  }else{
   const r=(DICT.get(w)||[]).map(syll).find(r=>r.length===s.length&&r.every((x,k)=>x[0]===s[k][0]&&(x[1]===s[k][1]||x[1]===5||s[k][1]===5||w[k]==='一'||w[k]==='不')));
   if(!r)return why('pinyin not certain');
   py=r.map(mark).join(' ');
  }
  out.push(w+(py?':'+py:''));i+=w.length;p=pos[i-1]+1;
 }
 for(;p<chars.length;p++){if(/\s/.test(chars[p]))continue;if(!PUNCT[chars[p]])return why('odd punctuation');out.push(PUNCT[chars[p]]);}
 if(!/[。？！”…]$/.test(out[out.length-1]))out.push('。');
 return out.join(' ');
}
module.exports={asks,WRONG,line,flat,syll,mark,READ,DECK,DICT,RUDE,RUDEZH};
if(require.main===module)(async()=>{
 const dir=process.argv[2];if(!dir)throw Error('Usage: node scripts/build-tatoeba.cjs <folder with the Tatoeba exports>');
 const rows=async(f,fn)=>{for await(const l of rl.createInterface({input:fs.createReadStream(path.join(dir,f))}))fn(l.split('\t'));};
 const drop={},no=k=>{drop[k]=(drop[k]||0)+1;return null;};
 const links=new Map(),zh=new Map(),en=new Map(),bad=new Set(WRONG),good=new Set(),latn=new Map();
 await rows('cmn-eng_links.tsv',([a,b])=>{links.has(a)?links.get(a).push(b):links.set(a,[b]);});
 const chars=new Set([...DECK.keys()].filter(w=>w.length===1)),cover=h=>{const d=[1];for(let i=0;i<h.length;i++)if(d[i])for(let k=1;k<=MX;k++)if(DECK.has(h.slice(i,i+k)))d[i+k]=1;return d[h.length];};
 await rows('cmn_sentences_detailed.tsv',([id,,t,u])=>{if(!t||!links.has(id))return;const h=[...t].filter(c=>HAN.test(c)).join('');if(/[A-Za-z0-9０-９Ａ-Ｚａ-ｚ]/.test(t)||h.length<3||h.length>18||!cover(h))return;zh.set(id,{t,u,h});});
 const need=new Set([...zh.keys()].flatMap(k=>links.get(k)));
 await rows('eng_sentences_detailed.tsv',([id,,t,u])=>{if(need.has(id))en.set(id,{t,u});});
 await rows('users_sentences.csv',([,id,r])=>{if(r==='-1')bad.add(id);else if(r==='1')good.add(id);});
 await rows('cmn_transcriptions.tsv',([id,,s,u,t])=>{if(s==='Latn'&&zh.has(id)&&(u||!latn.has(id)))latn.set(id,t);});
 const who=[],idx=new Map(),by=u=>{if(!idx.has(u)){idx.set(u,who.length);who.push(u);}return idx.get(u);},had=new Set(),out=[];
 for(const [id,c] of [...zh].sort((a,b)=>a[1].h.length-b[1].h.length||a[0]-b[0])){
  if(bad.has(id)||!c.u||c.u==='\\N'){no('marked wrong or no author');continue;}
  if(had.has(c.h)){no('same sentence twice');continue;}
  const es=links.get(id).filter(i=>en.has(i)&&!bad.has(i)&&en.get(i).u&&en.get(i).u!=='\\N'&&asks(en.get(i).t)===asks(c.t)).sort((a,b)=>good.has(b)-good.has(a)||en.get(a).t.length-en.get(b).t.length||a-b);
  if(!es.length){no('no usable English');continue;}
  if(RUDEZH.test(c.t)||es.every(i=>RUDE.test(en.get(i).t))){no('not for a study app');continue;}
  const e=es.find(i=>{const t=en.get(i).t;return !RUDE.test(t)&&t.split(/\s+/).length<=16&&/^[A-Za-z"'“0-9]/.test(t)&&!/[^\x20-\x7e’‘“”—–…éñ]/.test(t);});
  if(!e){no('English too long');continue;}
  const l=latn.has(id)?line(c.t,latn.get(id),no):no('no pinyin');if(!l)continue;
  had.add(c.h);out.push([l,en.get(e).t.trim(),+id,by(c.u),+e,by(en.get(e).u)]);
 }
 fs.writeFileSync(path.join(L,'tatoeba.json'),'{"authors":'+JSON.stringify(who)+',\n"rows":[\n'+out.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n');
 console.log('kept',out.length,'of',zh.size,'authors',who.length,drop);
})();
