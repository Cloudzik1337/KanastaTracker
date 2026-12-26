// Sprawdza liczenie punktów i kod do wysyłania. Uruchom: node testy.mjs
import{readFileSync}from'node:fs';import assert from'node:assert/strict';import test from'node:test';
const src=readFileSync(new URL('index.html',import.meta.url),'utf8').match(/\/\*LOGIKA[\s\S]*?\/\*KONIEC LOGIKI\*\//)[0];
const L=new Function(src+';return{DEF,EMPTY,score,totals,minFor,settle,standing,dealer,seats,check,stats,clean,cleanRules,forExport,merge,pack,unpack,blank}')();
const R=L.DEF,e=o=>({...L.EMPTY,...o});
const hand=(s,out=-1,outHand=false)=>({id:'h'+Math.random().toString(36).slice(2),at:1,quick:false,out,outHand,s:s.map(e)});
const quick=(...p)=>({id:'q'+Math.random().toString(36).slice(2),at:1,quick:true,out:-1,outHand:false,s:p.map(pts=>({pts}))});
const game=(hands,sides=[['a'],['b']],x={})=>({id:'g1',at:1000,upd:1,ended:null,how:null,mode:'solo',sides,dealer:0,rules:structuredClone(R),hands,...x});
const db=(games,players=['a','b','c','d'])=>({...L.blank(),players:players.map(id=>({id,name:'Gracz '+id})),games});

test('punkty za rozdanie',()=>{
  const h=hand([{natural:1,mixed:1,red3:2,cards:245},{mixed:1,cards:120,left:35}],0);
  assert.equal(L.score(h,0,R),500+300+200+245+100);assert.equal(L.score(h,1,R),300+120-35);
  assert.equal(L.score(hand([{natural:2,cards:200},{left:60}],0,true),0,R),1000+200+200,'całą ręką jest 200, a nie 100 + 200');
});
test('czerwone trójki',()=>{
  assert.equal(L.score(hand([{red3:4,cards:50},{}]),0,R),850);
  assert.equal(L.score(hand([{red3:4,left:40},{}]),0,R),-840,'bez wyłożenia odejmują');
  assert.equal(L.score(hand([{red3:1},{}]),0,{...R,red3neg:false}),100);
  assert.equal(L.score(hand([{red3hand:1,cards:50},{}]),0,{...R,red3hand:500}),-450);
});
test('próg pierwszego wyłożenia',()=>{
  for(const[t,m]of[[-5,15],[0,50],[1495,50],[1500,90],[2995,90],[3000,120],[9000,120]])assert.equal(L.minFor(t,R),m);
  assert.equal(L.minFor(7000,{...R,min:[15,50,90,120,150]}),150);
});
test('można zamknąć i wygrać bez czystej kanasty',()=>{
  const tylko=(mixed,out=0)=>hand([{mixed,cards:60*mixed+60},{cards:120}],out);
  assert.equal(L.check(tylko(1),game([],[['a','b'],['c','d']],{mode:'team'}),['A','B'],[0,0]).join('|'),'','w parach starcza jedna mieszana');
  assert.equal(L.check(tylko(2),game([]),['A','B'],[0,0]).join('|'),'','solo starczą dwie mieszane');
  const g=L.settle(game([quick(4500,3000),tylko(2)]));
  assert.equal(g.how,'target');assert.equal(L.standing(g).winner,0);
});
test('koniec partii',()=>{
  const g=L.settle(game([quick(4900,4000),quick(200,1300)]));
  assert.equal(g.how,'target');assert.equal(L.standing(g).winner,1,'wygrywa najwyższy wynik');
  g.hands.pop();L.settle(g);assert.equal(g.ended,null,'poprawka otwiera partię');
  assert.equal(L.settle(game([quick(5000,5000)])).ended,null,'remis gra dalej');
});
test('kolejność rozdawania w parach idzie na zmianę',()=>{
  const g=game([],[['a','c'],['b','d']],{mode:'team'});assert.deepEqual(L.seats(g),['a','b','c','d']);
  g.hands.push(quick(0,0));assert.equal(L.dealer(g),'b');
});
test('podpowiedzi',()=>{
  const w=(h,b=[0,0])=>L.check(h,game([]),['A','B'],b).join('|');
  assert.equal(w(hand([{natural:1,mixed:1,cards:200},{cards:60,left:20}],0)),'');
  assert.match(w(hand([{natural:1,cards:200},{}],0)),/potrzebne są 2/);assert.match(w(hand([{cards:62},{}])),/dzielić się przez 5/);
  assert.match(w(hand([{cards:60},{}]),[1500,0]),/wymaga 90/);assert.match(w(hand([{red3:3,cards:50},{red3:2,cards:50}])),/tylko 4/);
  assert.match(w(hand([{cards:900},{cards:400}])),/1180/);assert.match(w(hand([{natural:1,cards:10},{}])),/za mało punktów/);
});
test('statystyki',()=>{
  const g1=L.settle(game([hand([{natural:2,cards:300},{left:50}],0),quick(4000,1000)]));
  const g2=L.settle({...game([quick(100,5100)],[['a','c'],['b','d']],{mode:'team'}),id:'g2',at:2000});
  const T=L.stats([g1,g2,{...game([quick(9,9)]),id:'g3'}]),a=T.players.find(p=>p.id==='a'),b=T.players.find(p=>p.id==='b');
  assert.equal(T.games,2,'trwająca partia się nie liczy');assert.equal(T.hands,3);
  assert.deepEqual([a.games,a.wins,a.total,a.hands,a.best,a.worst,a.natural,a.outs,a.det],[2,1,1400+4000+100,3,4000,100,2,1,1]);
  assert.equal(b.wins,1);assert.equal(T.duos.length,2);assert.equal(T.rec.game.v,5400);assert.deepEqual(a.vs.get('b'),{games:2,up:1,down:1});
});
test('partia z samym wynikiem końcowym i bez daty',async()=>{
  const old=L.settle({...game([quick(5845,5250)],[['a','c'],['b','d']],{mode:'team'}),id:'old',final:true,undated:true}),g=L.settle(game([hand([{natural:2,cards:300},{left:50}],0),quick(4000,1000)]));
  const T=L.stats([old,g]),a=T.players.find(p=>p.id==='a');
  assert.deepEqual([T.games,T.full,T.hands,a.games,a.wins,a.hands,a.best,a.total,a.pts],[2,1,2,2,2,2,4000,5845+5400,5400]);assert.equal(T.rec.hand.v,4000);assert.equal(T.rec.game.v,5845);assert.equal(T.rec.fast.v,2);
  const x=L.forExport(db([old]));assert.equal(x.v,2);assert.equal(L.forExport(db([g])).v,1);
  const d=await L.unpack(await L.pack(x));assert.deepEqual(d.games,[old]);
  assert.equal(L.clean({...x,games:[{...old,hands:[quick(1,2),quick(3,4)]}]}).games[0].final,undefined);
});
test('kod wraca bez strat',async()=>{
  const s=db([L.settle(game([hand([{natural:2,cards:300},{left:50}],0),quick(-120,4000)]))]);s.players[0].name='Łucja „Ż” <b>';
  const x=L.forExport(s),code=await L.pack(x);assert.match(code,/^KANASTA1z\./);
  for(const t of[code,' '+code.replace(/(.{60})/g,'$1\n'),JSON.stringify(x),Buffer.from(JSON.stringify(x)).toString('base64')]){const d=await L.unpack(t);assert.deepEqual(d.games,s.games);assert.deepEqual(d.players,s.players)}
  await assert.rejects(L.unpack(code.slice(0,-20)),/niepełny/);await assert.rejects(L.unpack('cześć'),/nie wygląda/);await assert.rejects(L.unpack('{"a":1}'),/nie są dane/);
});
test('obce dane przechodzą przez sito',()=>{
  const d=L.clean({app:'kanasta',v:1,players:[{id:'a',name:'  A\u202e  b '},{id:'<img>',name:'x'},{id:'b',name:'B'},null],games:[{id:'g',sides:[['a'],['b']],hands:[{s:[{cards:'9e99',natural:-4},{left:'<b>'}]},{s:[1]},null],rules:{target:'x',min:[1]}},{id:'z',sides:[['a'],['a']]},{id:'y',sides:[['a'],['brak']]},7]});
  assert.deepEqual(d.players.map(p=>p.id),['a','b']);assert.equal(d.games.length,1);assert.equal(d.games[0].hands.length,1);
  assert.deepEqual(d.games[0].hands[0].s,[e({cards:9999}),e({})].map((x,i)=>i?x:{...x,cards:d.games[0].hands[0].s[0].cards}));assert.equal(d.games[0].rules.target,5000);
  assert.throws(()=>L.clean({app:'kanasta',v:3,players:[],games:[]}),/nowszej/);
});
test('dołączanie danych',()=>{
  const mine=db([L.settle(game([quick(5000,10)]))],['a','b']),his={...db([L.settle({...game([quick(1,5000)],[['x'],['y']]),id:'g9'})],[]),players:[{id:'x',name:'gracz A'},{id:'y',name:'Zosia'}]};
  let m=L.merge(mine,his,new Set(['x']));assert.equal(m.S.players.length,3);assert.deepEqual(m.S.games[1].sides,[['a'],['y']]);
  m=L.merge(mine,his,new Set());assert.equal(m.S.players.length,4);assert.equal(m.S.players[2].name,'gracz A (2)');
  assert.deepEqual(L.merge(m.S,his,new Set()).r,{players:0,games:0,changed:0,same:1},'drugi raz nic nie dubluje');
  const newer=structuredClone(mine);newer.games[0].upd=9e12;newer.games[0].hands=[quick(5,5000)];
  assert.equal(L.merge(mine,newer,new Set()).S.games[0].hands[0].s[1].pts,5000);assert.equal(mine.games.length,1,'moje dane bez zmian do zapisu');
});
