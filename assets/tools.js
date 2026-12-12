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
   '<p class="ex-pool">題庫共 <b>'+ALL.length+'</b> 題：還沒移出的 <b>'+(ALL.length-nDone)+'</b> 題（其中標「不熟」<b>'+nWeak+'</b> 題），已經答對或選擇不放回而移出的 <b>'+nDone+'</b> 題。'+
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
    '<label class="chip"><input type="radio" name="exScope" value="weak"><span>只出標記「不熟」的題目</span></label>'+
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
   /* 照考卷順序：選擇 → 填空 → 簡答 → 寫程式 */
   var order=['選擇','填空','計算','簡答','寫程式'];p.sort(function(a,b){return order.indexOf(a.kind)-order.indexOf(b.kind);});
   var r=$$('#exCh input:checked').length===chs.length?'全部章節':$$('#exCh input:checked').map(function(i){return chName(QB.ch.filter(function(c){return c[0]===i.value;})[0][1]);}).join('、');
   run(p,r);};
 };
 var run=function(qs,range){
  app.innerHTML='<div class="ex-bar"><span id="exProg">已作答 0 / '+qs.length+'</span><button type="button" class="ex-quit">放棄並返回</button></div>'+
   qs.map(function(q,i){var mc=q.kind==='選擇';
    return '<article class="q ex-q" data-i="'+i+'"><div class="q-meta"><h4>第 '+(i+1)+' 題</h4><span class="q-kind">'+esc(q.kind)+'｜'+esc(q.level)+'</span><span class="q-title">'+esc(q.title)+'</span></div>'+
     '<div class="q-text">'+q.stem+'</div>'+
     (mc?'<ol class="opts ex-opts">'+q.opts.map(function(o){return '<li><label><input type="radio" name="ex'+i+'" value="'+o[0]+'"><b>('+o[0]+')</b><span>'+o[1].replace(/^<p>|<\/p>$/g,'')+'</span></label></li>';}).join('')+'</ol>'
        :'<textarea class="ex-ans" rows="'+(q.kind==='寫程式'?6:3)+'" spellcheck="false" placeholder="寫下你的答案（交卷後對照參考答案，自己判斷對錯）"></textarea>')+
     '<div class="ex-result" hidden></div></article>';}).join('')+
   '<div class="ex-submit-row"><button type="button" class="ex-start" id="exSubmit">交卷</button></div>';
  math(app);window.scrollTo(0,0);
  function prog(){var n=0;qs.forEach(function(q,i){var a=$('.ex-q[data-i="'+i+'"]');if(q.kind==='選擇'?$('input:checked',a):$('textarea',a).value.trim())n++;});$('#exProg').textContent='已作答 '+n+' / '+qs.length;}
  app.oninput=prog;app.onchange=prog;
  $('.ex-quit').onclick=function(){setup();};
  $('#exSubmit').onclick=function(){grade(qs,range);};
 };
 /* 一題結束後的題庫處理：答對 → 移出；答錯 → 依選擇放回或移出 */
 function decide(q,res,ok){var k=qk(q),box=$('.ex-pooling',res);
  function paint(){var on=!done[k]||weak[k];
   if(ok){box.innerHTML='<span class="ex-tag ok">答對，已移出題庫</span>'+(weak[k]?'<span class="ex-tag">仍標「不熟」，會留在題庫</span>':'');return;}
   box.innerHTML='<span class="ex-tag">答錯了：要放回題庫，之後再抽到嗎？</span><button type="button" data-b="1" aria-pressed="'+(on?'true':'false')+'">放回題庫</button><button type="button" data-b="0" aria-pressed="'+(on?'false':'true')+'">不用放回</button>';
   $$('button',box).forEach(function(b){b.onclick=function(){if(b.getAttribute('data-b')==='1')delete done[k];else{done[k]=1;}saveD();paint();};});}
  if(ok)done[k]=1;else delete done[k];   /* 答錯預設「放回題庫」，可以改成不放回 */
  saveD();paint();}
 var grade=function(qs,range){
  var auto=0,autoN=0,self=[];
  qs.forEach(function(q,i){var a=$('.ex-q[data-i="'+i+'"]'),res=$('.ex-result',a),link=q.p+'.html#'+q.sid,src=q.p+'.html#'+q.id,mc=q.kind==='選擇';
   $$('input,textarea',a).forEach(function(x){x.disabled=true;});
   var head='';
   if(mc){autoN++;var pick=($('input:checked',a)||{}).value,ok=pick===q.key;if(ok)auto++;
    a.classList.add(ok?'ex-ok':'ex-bad');
    $$('.ex-opts li',a).forEach(function(li){var v=$('input',li).value;if(v===q.key)li.classList.add('is-key');else if(v===pick)li.classList.add('is-wrong');});
    head='<p class="ex-verdict">'+(ok?'答對了':(pick?'答錯了，你選 ('+pick+')':'沒有作答'))+'</p>';}
   else{self.push(i);head='<p class="ex-verdict">對照參考答案，自己判斷：<button type="button" data-v="1">我答對了</button><button type="button" data-v="0">我答錯了</button></p>';}
   var wk=qk(q);
   res.innerHTML=head+'<p class="ex-pooling"></p><div class="sol">'+q.sol+'</div><p class="ex-links"><a href="'+link+'">回到教學：'+esc(chName(q.ch))+' '+esc(q.sec)+' →</a><a href="'+src+'">看原題</a>'+
     '<button type="button" class="ex-weak" aria-pressed="'+(weak[wk]?'true':'false')+'">'+(weak[wk]?'★ 不熟（留在題庫）':'☆ 標記不熟')+'</button></p>';
   res.hidden=false;
   if(mc)decide(q,res,ok);
   $('.ex-weak',res).onclick=function(){var b=this,on=b.getAttribute('aria-pressed')!=='true';if(on)weak[wk]=1;else delete weak[wk];
    saveW();b.setAttribute('aria-pressed',on);b.textContent=on?'★ 不熟（留在題庫）':'☆ 標記不熟';var pb=$('.ex-pooling',res);if(pb.innerHTML&&a.classList.contains('ex-ok'))decide(q,res,true);};
   $$('.ex-verdict button',res).forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-v');a.setAttribute('data-self',v);a.classList.remove('ex-ok','ex-bad');a.classList.add(v==='1'?'ex-ok':'ex-bad');
    $$('.ex-verdict button',res).forEach(function(x){x.classList.toggle('on',x===b);});decide(q,res,v==='1');score();};});
  });
  math(app);
  var box=document.createElement('section');box.className='sec ex-score';app.insertBefore(box,app.firstChild.nextSibling);
  function score(){var s=auto,judged=0;self.forEach(function(i){var v=$('.ex-q[data-i="'+i+'"]').getAttribute('data-self');if(v!==null){judged++;if(v==='1')s++;}});
   var pend=self.length-judged,left=ALL.filter(inPool).length;
   box.innerHTML='<h2>成績</h2><p class="ex-big">'+s+' <small>/ '+qs.length+'</small></p><p>選擇題自動計分 '+auto+' / '+autoN+'。'+(self.length?('其他題型自評 '+judged+' / '+self.length+(pend?'，還有 '+pend+' 題沒評':'')+'。'):'')+
    '答對的題目已移出題庫；答錯的預設放回題庫，可以在每題下面改成「不用放回」；標「不熟」的題目一定會留在題庫。題庫現在還有 '+left+' 題。</p>'+
    '<p><button type="button" class="ex-start" id="exAgain">再出一份</button></p>';
   $('#exAgain').onclick=setup;
   if(!pend&&!box.getAttribute('data-saved')){box.setAttribute('data-saved','1');var h=J(KEY+':exams',[]);var d=new Date();
    h.unshift({t:d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2),r:range,s:s,n:qs.length});ls(KEY+':exams',JSON.stringify(h.slice(0,30)));}}
  app.oninput=null;app.onchange=null;score();$('.ex-submit-row').remove();$('.ex-bar').innerHTML='<span>已交卷</span><button type="button" class="ex-quit">返回出題</button>';$('.ex-quit').onclick=setup;
  window.scrollTo(0,0);
 };
 setup();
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
