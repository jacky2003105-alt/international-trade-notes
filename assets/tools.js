(function(){'use strict';
/* 課程筆記網站｜學習工具頁：測驗模式（exam.html）、我的重點與筆記（notes.html）。v5（2026/11/14）
   資料只存在這台裝置的瀏覽器（localStorage），鍵名前綴取 <body data-key>。 */
var B=document.body,KEY=B.getAttribute('data-key')||'notes';
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null}}
function J(k,d){try{return JSON.parse(ls(k)||'null')||d;}catch(e){return d;}}
function $(s,r){return (r||document).querySelector(s)}function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]});}
function math(el){if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$$',right:'$$',display:true}],throwOnError:false});}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function chName(t){var i=t.indexOf('　');return i<0?t:t.slice(0,i);}

/* =================== 測驗模式 =================== */
/* v6（2026/12/11）：題庫機制。答對 → 移出題庫；答錯 → 自己選要不要放回；標「不熟」→ 一定留在題庫。
   移出的題目記在 KEY:qdone，「重設題庫」可以全部放回。 */
var app=document.getElementById('exam-app');
if(app&&window.QBANK){
 var QB=window.QBANK,ALL=QB.q,weak={},done=J(KEY+':qdone',{});(J(KEY+':weak',[])).forEach(function(k){weak[k]=1;});
 function qk(q){return q.p+'#'+q.id;}
 function saveW(){ls(KEY+':weak',JSON.stringify(Object.keys(weak)));}
 function saveD(){ls(KEY+':qdone',JSON.stringify(done));}
 function inPool(q){var k=qk(q);return !done[k]||weak[k];}
 var kinds=[],levels=['易','中','難'],PRESET={old:{'選擇':40},new:{'選擇':50}};
 function counts(){var c={},any=false;$$('#exKind input').forEach(function(i){var v=parseInt(i.value,10);if(v>0){c[i.getAttribute('data-k')]=v;any=true;}});return any?c:PRESET.old;}ALL.forEach(function(q){if(kinds.indexOf(q.kind)<0)kinds.push(q.kind);});
 var setup=function(){
  var hist=J(KEY+':exams',[]);
  var chs=QB.ch.filter(function(c){return ALL.some(function(q){return q.p===c[0];});});
  var nDone=ALL.filter(function(q){return done[qk(q)]&&!weak[qk(q)];}).length,nWeak=ALL.filter(function(q){return weak[qk(q)];}).length;
  app.innerHTML='<section class="sec exam-setup"><h2>出一份測驗</h2>'+
   '<p class="ex-pool">題庫共 <b>'+ALL.length+'</b> 題：還沒移出的 <b>'+(ALL.length-nDone)+'</b> 題（其中加星號 <b>'+nWeak+'</b> 題），已經答對而移出的 <b>'+nDone+'</b> 題。答錯的題目一定會放回題庫。'+
   (nDone?' <button type="button" class="ex-reset" id="exReset">重設題庫（全部放回）</button>':'')+'</p>'+
   '<div class="ex-row"><div class="ex-label">章節</div><div class="ex-chips" id="exCh">'+chs.map(function(c){var n=ALL.filter(function(q){return q.p===c[0]&&inPool(q);}).length;
     return '<label class="chip"><input type="checkbox" value="'+c[0]+'" checked><span>'+esc(c[1])+'<small>'+n+' 題</small></span></label>';}).join('')+'</div>'+
   '<div class="ex-mini"><button type="button" data-a="all">全選</button><button type="button" data-a="none">全不選</button><button type="button" data-a="rv">只選期末題庫</button></div></div>'+
   '<div class="ex-row"><div class="ex-label">題型與題數</div><div class="ex-chips ex-counts" id="exKind">'+kinds.map(function(k){return '<label class="chip ex-cnt"><span>'+esc(k)+'</span><input type="number" min="0" max="60" step="1" inputmode="numeric" data-k="'+k+'" placeholder="'+(PRESET.old[k]||0)+'"><small id="exHave-'+k+'"></small></label>';}).join('')+'</div>'+
    '<div class="ex-mini"><button type="button" data-p="old">期末考 40 題</button><button type="button" data-p="new">期末考 50 題</button><button type="button" data-p="clear">清空</button></div>'+
    '<p class="ex-note">每種題型各出幾題，可以只填一種（例如只填「計算 5」就只出計算題）；全部空白時照期末考的編排出選擇題 40 題（老師說期末考是選擇題，大約 40～50 題）。</p></div>'+
   '<div class="ex-row"><div class="ex-label">難度</div><div class="ex-chips" id="exLv">'+levels.map(function(k){return '<label class="chip"><input type="checkbox" value="'+k+'" checked><span>'+k+'</span></label>';}).join('')+'</div></div>'+
   '<div class="ex-row"><div class="ex-label">範圍</div><div class="ex-chips">'+
    '<label class="chip"><input type="radio" name="exScope" value="pool" checked><span>題庫裡的題目（不含已移出）</span></label>'+
    '<label class="chip"><input type="radio" name="exScope" value="weak"><span>只出加星號的題目</span></label>'+
    '<label class="chip"><input type="radio" name="exScope" value="all"><span>全部題目（含已移出）</span></label></div></div>'+
   '<p class="ex-avail" id="exAvail"></p><button type="button" class="ex-start" id="exStart">開始測驗</button></section>'+
   (hist.length?'<section class="sec"><h2>最近的測驗</h2><table class="ex-hist"><thead><tr><th>時間</th><th>範圍</th><th>得分</th></tr></thead><tbody>'+
     hist.slice(0,10).map(function(h){return '<tr><td>'+esc(h.t)+'</td><td>'+esc(h.r)+'</td><td>'+h.s+' / '+h.n+'（'+Math.round(h.s/h.n*100)+'%）</td></tr>';}).join('')+'</tbody></table></section>':'');
  function pool(){var cs=$$('#exCh input:checked').map(function(i){return i.value;}),
    lv=$$('#exLv input:checked').map(function(i){return i.value;}),sc=$('input[name=exScope]:checked').value;
   return ALL.filter(function(q){return cs.indexOf(q.p)>=0&&lv.indexOf(q.level)>=0&&(sc==='all'||(sc==='weak'?weak[qk(q)]:inPool(q)));});}
  function upd(){var P=pool(),c=counts(),want=0,get=0,msg=[];
   kinds.forEach(function(k){var have=P.filter(function(q){return q.kind===k;}).length,w=c[k]||0;$('#exHave-'+k).textContent='可抽 '+have;want+=w;get+=Math.min(w,have);if(w>have)msg.push(k+'只有 '+have+' 題');});
   $('#exAvail').textContent=get?('這次會出 '+get+' 題（'+kinds.filter(function(k){return c[k];}).map(function(k){return k+' '+Math.min(c[k],P.filter(function(q){return q.kind===k;}).length);}).join('、')+'）'+(msg.length?'；'+msg.join('、')+'，題數不夠':'')+'。'):'沒有符合條件的題目：換個範圍、題型，或按上面的「重設題庫」把移出的題目放回。';
   $('#exStart').disabled=!get;}
  app.onchange=upd;app.oninput=upd;
  $$('.ex-mini button[data-p]',app).forEach(function(b){b.onclick=function(){var pr=PRESET[b.getAttribute('data-p')]||{};$$('#exKind input').forEach(function(i){var v=pr[i.getAttribute('data-k')];i.value=v?v:'';});upd();};});
  $$('.ex-mini button[data-a]',app).forEach(function(b){b.onclick=function(){var a=b.getAttribute('data-a');$$('#exCh input').forEach(function(i){i.checked=a==='all'||(a==='rv'&&i.value==='rv');});upd();};});
  var rs=$('#exReset');if(rs)rs.onclick=function(){done={};saveD();setup();};
  upd();
  $('#exStart').onclick=function(){var all=pool(),c=counts(),p=[];
   /* 每種題型各抽 c[k] 題；不熟的題目優先抽約三分之一 */
   kinds.forEach(function(k){var n=c[k]||0;if(!n)return;var A=all.filter(function(q){return q.kind===k;});
    var w=shuffle(A.filter(function(q){return weak[qk(q)];})),o=shuffle(A.filter(function(q){return !weak[qk(q)];})),nw=Math.min(w.length,Math.ceil(n/3));
    var pick=w.slice(0,nw).concat(o.slice(0,n-nw));if(pick.length<n)pick=pick.concat(w.slice(nw,nw+n-pick.length));p=p.concat(shuffle(pick));});
   /* 題組：抽到其中一題就整組一起出，照原本的順序排在一起 */
   var seen={},out=[];p.forEach(function(q){if(seen[qk(q)])return;if(q.g){ALL.filter(function(x){return x.g===q.g;}).forEach(function(x){if(!seen[qk(x)]){seen[qk(x)]=1;out.push(x);}});}else{seen[qk(q)]=1;out.push(q);}});p=out;
   /* 照考卷順序：選擇 → 填空 → 簡答 → 寫程式 */
   var order=['選擇','填空','計算','簡答','寫程式'];p.sort(function(a,b){return order.indexOf(a.kind)-order.indexOf(b.kind);});
   var r=$$('#exCh input:checked').length===chs.length?'全部章節':$$('#exCh input:checked').map(function(i){return chName(QB.ch.filter(function(c){return c[0]===i.value;})[0][1]);}).join('、');
   run(p,r);};
 };
 /* 一題結束後的題庫處理（v7）：答錯 → 一定放回題庫；答對 → 移出，但點星星可以留在題庫（怕是猜對的）。 */
 function decide(q,res,ok){var k=qk(q),box=$('.ex-pooling',res);
  if(ok)done[k]=1;else delete done[k];saveD();
  function paint(){var st=!!weak[k];
   box.innerHTML=(ok?(st?'<span class="ex-tag ok">答對；已加星號，這題留在題庫</span>':'<span class="ex-tag ok">答對，已移出題庫。如果是猜對的，點星號放回題庫 →</span>')
     :'<span class="ex-tag bad">答錯，已放回題庫，之後還會抽到</span>')+
    '<button type="button" class="ex-star" aria-pressed="'+st+'" title="加星號：留在題庫，下次還會抽到，而且優先抽">'+(st?'★ 已加星號':(ok?'☆ 加星號放回題庫':'☆ 加星號（之後優先抽）'))+'</button>';
   $('.ex-star',box).onclick=function(){if(weak[k])delete weak[k];else weak[k]=1;saveW();paint();};}
  paint();}
 /* v7（2026/12/15）：一題一題作答，選完馬上對答案、看詳解；詳解附「回到教學」連結，
    看完教學頁按右下角「回到測驗」就回到同一題，接著做下一題。進行中的測驗存在 KEY:exrun。 */
 var BYK={};ALL.forEach(function(q){BYK[qk(q)]=q;});
 function teach(q){if(/^ch\d\d$/.test(q.p))return q.p+'.html#'+q.sid;var m=/href="(ch\d\d\.html#s[\w-]+)"/.exec(q.sol);return m?m[1]:q.p+'.html#'+q.sid;}
 function teachName(h){var m=/^ch(\d\d)\.html#s(\d+)-(\d+)/.exec(h);return m?('第 '+(+m[1])+' 章 '+m[2]+'.'+m[3]+' 節'):'原題所在的頁面';}
 function saveRun(st){ls(KEY+':exrun',JSON.stringify(st));}
 function endRun(){try{localStorage.removeItem(KEY+':exrun');localStorage.removeItem(KEY+':exback');}catch(e){}}
 var run=function(qs,range){
  var st={ids:qs.map(qk),i:0,ans:{},r:range};saveRun(st);play(st);
 };
 var play=function(st){
  var qs=st.ids.map(function(k){return BYK[k];}).filter(Boolean);if(!qs.length){endRun();setup();return;}
  if(st.i>=qs.length)st.i=qs.length-1;
  function tally(){var ok=0,bad=0;Object.keys(st.ans).forEach(function(k){var a=st.ans[k];if(a.ok===true)ok++;else if(a.ok===false)bad++;});return [ok,bad];}
  app.onchange=null;app.oninput=null;
  function show(i){st.i=i;saveRun(st);var q=qs[i],mc=q.kind==='選擇',a=st.ans[i],t=tally(),nA=Object.keys(st.ans).length;
   app.innerHTML='<div class="ex-bar"><span>第 <b>'+(i+1)+'</b> / '+qs.length+' 題<small class="ex-tally">　答對 '+t[0]+'｜答錯 '+t[1]+'</small></span>'+
    '<span class="ex-nav"><button type="button" class="ex-quit" id="exPrev"'+(i?'':' disabled')+'>← 上一題</button><button type="button" class="ex-quit" id="exEnd">結束看成績</button></span></div>'+
    '<div class="ex-progress"><i style="width:'+Math.round(nA/qs.length*100)+'%"></i></div>'+
    '<article class="q ex-q" data-i="'+i+'"><div class="q-meta"><h4>第 '+(i+1)+' 題</h4><span class="q-kind">'+esc(q.kind)+'｜'+esc(q.level)+'</span><span class="q-title">'+esc(chName(q.ch))+'</span>'+grpTag(q,i)+'</div>'+
    '<div class="q-text">'+q.stem+'</div>'+
    (mc?'<ol class="opts ex-opts">'+q.opts.map(function(o){return '<li><label><input type="radio" name="exq" value="'+o[0]+'"><b>('+o[0]+')</b><span>'+o[1].replace(/^<p>|<\/p>$/g,'')+'</span></label></li>';}).join('')+'</ol>'
       :'<textarea class="ex-ans" rows="4" spellcheck="false" placeholder="先寫下你的答案，再按「看參考答案」"></textarea><p><button type="button" class="ex-start ex-reveal">看參考答案</button></p>')+
    '<div class="ex-result" hidden></div></article>'+
    '<div class="ex-next-row"><button type="button" class="ex-start" id="exNext"'+(a?'':' hidden')+'>'+(i+1<qs.length?'下一題 →':'看成績')+'</button>'+
    (a?'':'<button type="button" class="ex-skip" id="exSkip">先跳過</button>')+'</div>';
   var art=$('.ex-q',app);
   if(a){if(mc){var r=$('input[value="'+a.pick+'"]',art);if(r)r.checked=true;}else $('textarea',art).value=a.text||'';reveal(q,art,a,true);}
   else if(mc){$$('input',art).forEach(function(x){x.onchange=function(){var ok=x.value===q.key;st.ans[i]={pick:x.value,ok:ok};saveRun(st);reveal(q,art,st.ans[i],false);};});}
   else $('.ex-reveal',art).onclick=function(){st.ans[i]={text:$('textarea',art).value,ok:null};saveRun(st);reveal(q,art,st.ans[i],false);};
   $('#exPrev').onclick=function(){if(i)show(i-1);};
   $('#exNext').onclick=next;var sk=$('#exSkip');if(sk)sk.onclick=next;
   $('#exEnd').onclick=finish;
   math(app);window.scrollTo(0,0);
   function next(){var j=-1;for(var k=i+1;k<qs.length;k++)if(!st.ans[k]){j=k;break;}if(j<0)for(k=0;k<qs.length;k++)if(!st.ans[k]){j=k;break;}if(j<0||i+1>=qs.length&&j<0)finish();else show(j);}
  }
  function grpTag(q,i){if(!q.g)return '';var m=qs.filter(function(x){return x.g===q.g;}),j=m.indexOf(q);return '<span class="ex-grp">題組 '+(j+1)+' / '+m.length+'</span>';}
  function reveal(q,art,a,again){var mc=q.kind==='選擇',res=$('.ex-result',art),h=teach(q),wk=qk(q);
   $$('input,textarea',art).forEach(function(x){x.disabled=true;});var rb=$('.ex-reveal',art);if(rb)rb.remove();
   var head;
   if(mc){art.classList.add(a.ok?'ex-ok':'ex-bad');
    $$('.ex-opts li',art).forEach(function(li){var v=$('input',li).value;if(v===q.key)li.classList.add('is-key');else if(v===a.pick)li.classList.add('is-wrong');});
    head='<p class="ex-verdict">'+(a.ok?'✓ 答對了':'✗ 答錯了：你選 ('+a.pick+')，正確答案是 ('+q.key+')')+'</p>';}
   else{if(a.ok!==null)art.classList.add(a.ok?'ex-ok':'ex-bad');
    head='<p class="ex-verdict">對照參考答案，自己判斷：<button type="button" data-v="1"'+(a.ok===true?' class="on"':'')+'>我答對了</button><button type="button" data-v="0"'+(a.ok===false?' class="on"':'')+'>我答錯了</button></p>';}
   res.innerHTML=head+'<p class="ex-pooling"></p>'+
    '<p class="ex-links ex-teach"><a href="'+h+'" class="ex-go">📖 回到教學：'+esc(teachName(h))+' →</a><span class="ex-hint">看完按右下角「回到測驗」，會回到這一題。</span></p>'+
    '<div class="sol">'+q.sol+'</div><p class="ex-links"><a href="'+h+'" class="ex-go">📖 回到教學：'+esc(teachName(h))+' →</a><a href="'+q.p+'.html#'+q.id+'" class="ex-go">看原題</a>'+'</p>';
   res.hidden=false;
   if(a.ok!==null&&a.ok!==undefined)decide(q,res,a.ok);
   $$('.ex-go',res).forEach(function(l){l.onclick=function(){ls(KEY+':exback','1');};});
   $$('.ex-verdict button',res).forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-v')==='1';a.ok=v;saveRun(st);art.classList.remove('ex-ok','ex-bad');art.classList.add(v?'ex-ok':'ex-bad');
    $$('.ex-verdict button',res).forEach(function(x){x.classList.toggle('on',x===b);});decide(q,res,v);};});
   math(res);var nx=$('#exNext');nx.hidden=false;var sk=$('#exSkip');if(sk)sk.remove();
   var tl=$('.ex-tally',app);if(tl){var t=tally();tl.textContent='　答對 '+t[0]+'｜答錯 '+t[1];}
   var pr=$('.ex-progress i',app);if(pr)pr.style.width=Math.round(Object.keys(st.ans).length/qs.length*100)+'%';
   if(!again)res.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function finish(){var t=tally(),n=qs.length,un=n-Object.keys(st.ans).length,pend=0;Object.keys(st.ans).forEach(function(k){if(st.ans[k].ok===null)pend++;});
   var left=ALL.filter(inPool).length;
   app.innerHTML='<section class="sec ex-score"><h2>成績</h2><p class="ex-big">'+t[0]+' <small>/ '+n+'</small></p><p>答對 '+t[0]+' 題、答錯 '+t[1]+' 題'+(un?'、沒作答 '+un+' 題':'')+(pend?'、還沒自評 '+pend+' 題':'')+'。答對的題目已移出題庫，答錯的預設放回題庫；題庫現在還有 '+left+' 題。</p>'+
    '<p><button type="button" class="ex-start" id="exAgain">再出一份</button>'+(t[1]?' <button type="button" class="ex-quit" id="exRedo">只重做答錯的 '+t[1]+' 題</button>':'')+'</p></section>'+
    '<section class="sec"><h2>逐題回顧</h2><ol class="ex-review">'+qs.map(function(q,i){var a=st.ans[i],c=!a?'un':a.ok===true?'ok':a.ok===false?'bad':'un',m={ok:'✓',bad:'✗',un:'－'}[c];
     return '<li class="ex-rv-'+c+'"><button type="button" data-i="'+i+'"><b>'+m+'</b> 第 '+(i+1)+' 題　'+esc(chName(q.ch))+'｜'+esc(q.title)+'</button></li>';}).join('')+'</ol></section>';
   if(!st.saved&&un<n){st.saved=1;var h=J(KEY+':exams',[]),d=new Date();
    h.unshift({t:d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2),r:st.r,s:t[0],n:n});ls(KEY+':exams',JSON.stringify(h.slice(0,30)));}
   st.fin=1;saveRun(st);
   $('#exAgain').onclick=function(){endRun();setup();};
   var rd=$('#exRedo');if(rd)rd.onclick=function(){run(qs.filter(function(q,i){return st.ans[i]&&st.ans[i].ok===false;}),st.r+'（重做答錯）');};
   $$('.ex-review button',app).forEach(function(b){b.onclick=function(){show(+b.getAttribute('data-i'));};});
   window.scrollTo(0,0);}
  if(st.fin)finish();else show(st.i);
 };
 /* 進行中的測驗：從教學頁回來（exam.html#resume）直接接著做；否則在出題頁上方提示 */
 var cur=J(KEY+':exrun',null);
 if(cur&&cur.ids&&cur.ids.length){
  try{localStorage.removeItem(KEY+':exback');}catch(e){}
  if(location.hash==='#resume'){history.replaceState(null,'',location.pathname);play(cur);}
  else{setup();var bn=document.createElement('section');bn.className='sec ex-resume';
   bn.innerHTML='<p><b>你有一份測驗還沒做完</b>（'+esc(cur.r||'')+'，第 '+((cur.i||0)+1)+' / '+cur.ids.length+' 題）。</p><p><button type="button" class="ex-start" id="exCont">繼續作答</button> <button type="button" class="ex-quit" id="exDrop">放棄這份</button></p>';
   app.insertBefore(bn,app.firstChild);$('#exCont').onclick=function(){play(J(KEY+':exrun',cur));};$('#exDrop').onclick=function(){endRun();bn.remove();};}
 }else setup();
}

/* =================== 我的重點與筆記 =================== */
var napp=document.getElementById('notes-app');
if(napp){
 var render=function(){
  var hl=J(KEY+':hl',[]);
  var tools='<div class="nt-tools"><input type="search" class="gl-filter" id="ntFilter" placeholder="篩選重點與筆記" aria-label="篩選"><button type="button" id="ntExport">匯出</button><label class="nt-import">匯入<input type="file" id="ntImport" accept=".json,application/json" hidden></label><button type="button" id="ntMd">複製成文字</button></div>';
  if(!hl.length){napp.innerHTML=tools+'<section class="sec"><h2>還沒有重點</h2><p>到任何章節頁，用滑鼠（手機用長按）選取一段文字，按「畫重點」或「加筆記」，就會出現在這裡。</p></section>';bind();return;}
  var groups={},order=[];hl.forEach(function(h){if(!groups[h.p]){groups[h.p]=[];order.push(h.p);}groups[h.p].push(h);});
  order.sort();
  napp.innerHTML=tools+order.map(function(p){var g=groups[p];
   return '<section class="sec nt-group"><h2>'+esc(g[0].pt||p)+'<small>'+g.length+' 則</small></h2>'+g.map(function(h){
    return '<div class="nt-item" data-id="'+h.id+'"><blockquote><mark class="hl hl-'+(h.k||'y')+'">'+esc(h.t)+'</mark></blockquote>'+
     (h.n?'<p class="nt-note">'+esc(h.n)+'</p>':'')+
     '<p class="nt-meta"><a href="'+p+'.html#hl-'+h.id+'">'+esc(h.sl||'回到原處')+' →</a><span>'+esc(h.d||'')+'</span><button type="button" class="nt-edit">編輯筆記</button><button type="button" class="nt-del">刪除</button></p></div>';}).join('')+'</section>';}).join('');
  bind();
 };
 var bind=function(){
  var f=$('#ntFilter');if(f)f.oninput=function(){var q=f.value.trim().toLowerCase();$$('.nt-item').forEach(function(x){x.hidden=q&&x.textContent.toLowerCase().indexOf(q)<0;});};
  $$('.nt-del').forEach(function(b){b.onclick=function(){var id=b.closest('.nt-item').getAttribute('data-id');ls(KEY+':hl',JSON.stringify(J(KEY+':hl',[]).filter(function(h){return h.id!==id;})));render();};});
  $$('.nt-edit').forEach(function(b){b.onclick=function(){var it=b.closest('.nt-item'),id=it.getAttribute('data-id'),hl=J(KEY+':hl',[]),h=hl.filter(function(x){return x.id===id;})[0];
   var ta=document.createElement('textarea');ta.className='ex-ans';ta.rows=3;ta.value=h.n||'';var ok=document.createElement('button');ok.type='button';ok.textContent='儲存';ok.className='nt-save';
   it.appendChild(ta);it.appendChild(ok);ta.focus();ok.onclick=function(){h.n=ta.value.trim();ls(KEY+':hl',JSON.stringify(hl));render();};};});
  var ex=$('#ntExport');if(ex)ex.onclick=function(){var blob=new Blob([JSON.stringify({course:KEY,version:1,highlights:J(KEY+':hl',[]),weak:J(KEY+':weak',[])},null,1)],{type:'application/json'});
   var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=KEY+'-我的重點與筆記.json';document.body.appendChild(a);a.click();a.remove();};
  var im=$('#ntImport');if(im)im.onchange=function(){var file=im.files[0];if(!file)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result),cur=J(KEY+':hl',[]),ids={};
    cur.forEach(function(h){ids[h.id]=1;});var add=(d.highlights||[]).filter(function(h){return h&&h.id&&!ids[h.id];});ls(KEY+':hl',JSON.stringify(cur.concat(add)));
    var w=J(KEY+':weak',[]);(d.weak||[]).forEach(function(k){if(w.indexOf(k)<0)w.push(k);});ls(KEY+':weak',JSON.stringify(w));
    render();var m=document.createElement('p');m.className='rd-resume';m.textContent='已匯入 '+add.length+' 則重點（重複的略過）。';napp.insertBefore(m,napp.firstChild.nextSibling);}catch(e){alertBox('這個檔案不是匯出的重點檔。');}};r.readAsText(file);};
  var md=$('#ntMd');if(md)md.onclick=function(){var hl=J(KEY+':hl',[]),t=hl.map(function(h){return '「'+h.t+'」'+(h.n?'\n  筆記：'+h.n:'')+'\n  出處：'+(h.pt||h.p)+(h.sl?' '+h.sl:'');}).join('\n\n');
   if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){md.textContent='已複製 ✓';setTimeout(function(){md.textContent='複製成文字';},1400);});};
 };
 var alertBox=function(msg){var m=document.createElement('p');m.className='rd-weak-empty';m.textContent=msg;napp.insertBefore(m,napp.firstChild.nextSibling);};
 render();
}
})();
