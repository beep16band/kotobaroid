// node tests/verify.cjs
// 配布する HTML のゲームロジックを、端末のセーブに触れずに検査する。
// 描画命令と音声は実行せず、実際のボタンと画面遷移を使う。
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0].replace(/init\(\);\s*$/, '');
assert(!/<script[^>]+src=|<link[^>]+href=["']https?:/i.test(html));
const noop = () => {};
const ctx = new Proxy({getImageData:()=>({data:[]})}, {get: (o,k)=>o[k]??noop});
const element = () => ({
  addEventListener:noop, setAttribute:noop, append:noop, replaceChildren:noop,
  style:{}, getContext:()=>ctx, focus:noop
});
const document = {querySelectorAll:()=>[],querySelector:element,createElement:element,addEventListener:noop};
const saves = new Map();
const localStorage = {getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)};
const env = {document,localStorage,window:element(),matchMedia:()=>({matches:false}),console,assert};
const context=vm.createContext(env);
vm.runInContext(script,context,{filename:'index.html'});
vm.runInContext('('+checkGame.toString()+')()',context,{filename:'game-test'});

function checkGame(){
 let random=1127;
 Math.random=()=>((random=random*48271%2147483647)/2147483647);
 ready=true;
 now=1000;
 const press=(i=focus)=>{
  let a=actions[i];
  assert(a&&!a.disabled,scene+' / '+i);
  assert.equal(hitAt(a.x+a.w/2,a.y+a.h/2),i);
  now+=250;
  doAction(i)
 };
 const correct=()=>{
  let z=Q.z;
  for(let value of z.ans){
    press(Q.c.findIndex((choice,i)=>choice===value&&(z.mode==='type'||!Q.used.includes(i))))
  }
  if(z.mode!=='one')press(Q.c.length+1);
  assert(scene==='answer'&&Q.pass,z.id);
 };
 // 表示の切り替えと図鑑が進行・採点に干渉しないこと。
 go('title');const ruby=opt.ruby;press(5);assert.equal(opt.ruby,!ruby);key('ruby');assert.equal(opt.ruby,ruby);
 const practiceBefore=JSON.stringify(record),saveBefore=read(SAVE,null);
 press(4);
 for(let i=0;i<24;i++){
  assert.equal(galleryId,i);
  for(let slot of [1,2]){
   press(slot+2);assert.equal(scene,'sample');const fx=demo.fx,t=demo.e[0];
   assert.equal(fx.a.k,skill(i,slot));
   now=fx.t+fx.impact-1;paint();
   assert.deepEqual(fxState(t,fx).hp,t.max);
   now=fx.t+fx.last+70;paint();
   assert.deepEqual(fxState(t,fx).hp,t.hp);
   now+=1500;animateSample();assert.equal(scene,'gallery')
  }
  press(0)
 }
 press(2);assert.equal(scene,'title');assert.equal(JSON.stringify(record),practiceBefore);assert.deepEqual(read(SAVE,null),saveBefore);
 S=fresh();buildMap();talk('7:ぼくの 名前は いっしん。|5:また あした。',()=>{});
 const first=D.lines[0];key('ruby');assert.equal(first,D.lines[D.i]);key('ruby');
 assert(first.rows.flat().some(r=>r.str==='名前'&&r.r==='なまえ'));
 S=D=null;go('title');
 for(let z of banks.flat().filter(q=>q.f>=8)){
  for(let s of [...z.p.split('|'),...(z.f===13?[]:z.c)])for(let a of readRow(s).groups)
    assert(a.r||!/[一-龯]/.test(a.word),'Missing reading '+a.word)
 }
 console.log('Furigana and 48 gallery actions OK');
 for(let band of [0,1]){
  opt.band=band;
  let questions=banks[band];
  assert.equal(new Set(questions.map(z=>JSON.stringify([z.f,z.p,z.ans]))).size,questions.length);
  assert(questions.length>=600);
  assert(bankSizes[band].length>=16&&bankSizes[band].every(Boolean));
  for(let question of questions){
   beginQuiz(6,(hits,n)=>{assert.equal(hits,n);study()},[question]);
   if(question===questions[0]){const before=Q;key('ruby');assert.equal(Q,before);key('ruby')}
   correct();press(0);
  }
  for(let i=0;i<forms.length;i++){
   opt.fields=[i];
   for(let k=0;k<31;k++)assert.equal(choose(k).f,i)
  }
  opt.fields=[];
  for(let i=0;i<24;i++)for(let j=0;j<10;j++)assert(qSet[i].includes(choose(i).f));
  console.log('Questions OK',band,questions.length)
 }
 assert(goodRecord(record));
 opt.band=0;
 opt.level=1;
 let chapters=0,battles=0;
 function fight(){
  for(let count=0;count<1500;count++){
   if(scene==='duel'){press(0);continue}
   if(scene==='battle'){
    let u=hero();
    if(B.e[pickEnemy].wall||B.energy===100||!u.hp[1]&&!u.hp[2])press(4);
    else press(u.hp[1]?1:2);
   }else if(scene==='core'){
    press(B.energy===100?(!actions[8].disabled?8:!actions[6].disabled?6:2):!actions[1].disabled&&!B.e[pickEnemy].wall?1:0);
   }else if(scene==='target'||scene==='answer')press();
   else if(scene==='quiz')correct();
   else if(scene==='fx'){now+=1600;animateFx();paint()}
   else if(scene==='result'){
    assert(summary.ok,'Battle '+battles);
    assert(valid(S));
    battles++;
    if(S.ch===3&&S.pending){
     let wins=S.wins;
     toTitle();press(1);
     assert.equal(S.wins,wins)
    }else press(0)
   }else return
  }
  throw Error('Combat did not finish')
 }
 go('title');press(0);
 for(let n=0;scene!=='ending'&&n<500;n++){
  if(scene==='chapter'){
   ++chapters;
   toTitle();press(1);assert.equal(scene,'chapter');press(0)
  }else if(scene==='talk')press(0);
  else if(scene==='field'){
   assert(valid(S));
   for(let actor of M.actors)assert(pathTo(actor),'No path '+actor.id);
   press(0);
   for(let k=0;k<80&&(move||route.length||goalItem);k++){now+=160;walkTick()}
   paint()
  }else if(scene==='duel')fight();
  else throw Error('Unexpected scene '+scene)
 }
 assert.equal(scene,'ending');assert(S.clear);
 assert.equal(battles,17);assert.equal(chapters,12);
 console.log('Story OK',chapters,'chapters,',battles,'battles');
 press(0);
 for(let i of [1,2,...Array(10).fill(3),4,5]){
  press(i);fight();
  while(scene==='talk')press(0);
  if(scene==='field')press(0);
  assert.equal(scene,'arenaMenu')
 }
 assert(S.tower===10&&S.cup&&S.nation&&S.galaxy&&S.secret);
 assert.equal(battles,35);
 console.log('Postgame OK',battles,'battles total');
 for(let n=0;n<4;n++){
  S.eq=[0,8,0,0,0];briefing([24],'free');battleStart();
  let foe=B.e[0];foe.hp[0]=0;foe.hp[4]=150;foe.guard=0;
  selectSkill(9,1);commit(4);
  let answered=0;
  while(scene==='quiz'){
   if(answered++<n)correct();else press(actions.length-1);
   press(0)
  }
  for(let j=0;j<6&&B.fx?.a.u!==hero();j++)nextFx();
  assert.equal(foe.hp[4],150-24*n)
 }
 console.log('Triple Gun OK')
}
