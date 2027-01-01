'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const canvas=$('card'), ctx=canvas.getContext('2d');
  const WIDTH=1600, HEIGHT=2400, W=1000, H=1500;
  const serif='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif';
  const fields={word:10,reason:60,goal:60,name:20};
  const supportedZodiac={2027:'word-card-assets/2027-sheep.png'};
  const assets={};
  let design='dark', renderId=0, saving=false, prepared=null, androidUrl=null, androidFile=null;
  const android=/Android/i.test(navigator.userAgent)&&!!$('android-save');
  if(android&&/\bLine\//i.test(navigator.userAgent)&&$('line-save-note'))$('line-save-note').hidden=false;
  let dateKey='', zodiacYear=null, date=null, available=false;
  const split = value => typeof Intl.Segmenter==='function' ? [...new Intl.Segmenter('ja',{granularity:'grapheme'}).segment(value)].map(x=>x.segment) : Array.from(value);
  const limited=(value,n)=>split(value).slice(0,n).join('');
  const values=()=>Object.fromEntries(Object.entries(fields).map(([id,n])=>[id,limited($(id).value,n).trim()]));
  function today(){return new Date();}
  function refreshDate(){
    const now=today(), day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('.');
    if(day===dateKey) return false;
    date=now;dateKey=day;$('year').textContent=String(now.getFullYear());$('date').textContent=day;
    const next=supportedZodiac[now.getFullYear()]?now.getFullYear():null;
    if(zodiacYear!==next){zodiacYear=next;loadZodiac();}
    else if(next===null){available=false;applyZodiacAvailability();}
    return true;
  }
  function image(src){
    return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('画像を読み込めませんでした。'));im.src=src;});
  }
  function applyZodiacAvailability(){
    document.querySelectorAll('[data-design^="zodiac"]').forEach(b=>{b.disabled=!available;});
    $('zodiac-note').hidden=available;
    if(!available&&design.startsWith('zodiac')) chooseDesign(design.endsWith('light')?'light':'dark');
  }
  async function loadZodiac(){
    const y=zodiacYear;available=false;applyZodiacAvailability();
    if(!y)return;
    try{
      const [sheep,dark,light]=await Promise.all([image(supportedZodiac[y]),image('word-card-assets/zodiac-dark.png'),image('word-card-assets/zodiac-light.png')]);
      if(y!==zodiacYear)return;Object.assign(assets,{sheep,dark,light});available=true;applyZodiacAvailability();schedule();
    }catch(e){if(y===zodiacYear){available=false;applyZodiacAvailability();$('zodiac-note').textContent='干支画像を読み込めませんでした。通常版をご利用ください。';}}
  }
  function palette(light){return light?{bg:['#fffdf6','#f2ebde','#e7dfd1'],line:'#9d9380',accent:'#5b5142',text:'#2c2925',muted:'#665f54'}:{bg:['#201a10','#0d0c0a','#080807'],line:'#9d7940',accent:'#e4c378',text:'#f3ebd9',muted:'#d2b982'};}
  function gold(c,light,x,y,w,h){
    const g=c.createLinearGradient(x,y,x+w,y+h*.45);
    const stops=light?[[0,'#2d2924'],[.5,'#50473a'],[1,'#27231d']]:[[0,'#9e6825'],[.23,'#d0a454'],[.43,'#ffedb2'],[.62,'#dca94d'],[.76,'#fad88a'],[1,'#a9762c']];
    stops.forEach(([n,color])=>g.addColorStop(n,color));return g;
  }
  function font(size,weight=400,family=serif){ctx.font=weight+' '+size+'px '+family;}
  function centered(text,x,y,size,color,weight=400,family=serif){
    font(size,weight,family);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);
  }
  function tracked(text,y,size,color,spacing,italic=false){
    ctx.font=(italic?'italic ':'')+'400 '+size+'px Georgia,serif';ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='middle';
    const chars=split(text), widths=chars.map(s=>ctx.measureText(s).width);let x=(W-widths.reduce((a,b)=>a+b,0)-spacing*(chars.length-1))/2;
    chars.forEach((s,i)=>{ctx.fillText(s,x,y);x+=widths[i]+spacing;});
  }
  function line(x1,y,x2,color,width=1.7){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();}
  function wrap(text,maxWidth){
    const out=[];for(const paragraph of text.split(/\r?\n/)){let current='';for(const ch of split(paragraph)){if(current&&ctx.measureText(current+ch).width>maxWidth){out.push(current);current=ch;}else current+=ch;}out.push(current);}return out;
  }
  function wordLines(text,w,h){
    // Prefer a single line for short words, two balanced lines for long ones.
    const chars=split(text);const variants=[text];
    if(chars.length>=5)variants.push(chars.slice(0,Math.ceil(chars.length/2)).join('')+'\n'+chars.slice(Math.ceil(chars.length/2)).join(''));
    let best={size:16,lines:[text]};
    for(const v of variants){const lines=v.split('\n');for(let s=Math.min(420,Math.floor(h/(lines.length*1.04)));s>=16;s-=2){font(s,700);if(lines.every(l=>ctx.measureText(l).width<=w)){if(s>best.size)best={size:s,lines};break;}}}return best;
  }
  function tint(image,x,y,w,h,light,opacity,color){
    // A private scratch canvas preserves the original alpha of the year-specific calligraphy.
    const temp=document.createElement('canvas');temp.width=Math.max(1,Math.round(w*1.6));temp.height=Math.max(1,Math.round(h*1.6));const t=temp.getContext('2d');
    t.drawImage(image,0,0,temp.width,temp.height);t.globalCompositeOperation='source-in';t.fillStyle=color||gold(t,light,0,0,temp.width,temp.height);t.fillRect(0,0,temp.width,temp.height);
    ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(temp,x,y,w,h);ctx.restore();temp.width=temp.height=1;
  }
  function render(){
    renderId=0;const v=values(),light=design.endsWith('light'),zodiac=available&&design.startsWith('zodiac'),p=palette(light);
    if(zodiac&&light){p.line='#ad9261';p.accent='#67513c';}
    ctx.setTransform(WIDTH/W,0,0,HEIGHT/H,0,0);
    const bg=ctx.createRadialGradient(light?440:500,light?525:600,0,500,600,900);
    bg.addColorStop(0,p.bg[0]);bg.addColorStop(light?.77:.52,p.bg[1]);bg.addColorStop(1,p.bg[2]);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(zodiac){tint(assets.sheep,308.8,244.05,1044.1,1044.15,light,light?.22:.32,light?'#716c60':null);ctx.drawImage(light?assets.light:assets.dark,0,0,W,H);}
    else{ctx.strokeStyle=p.line;ctx.lineWidth=2;ctx.globalAlpha=.75;ctx.strokeRect(49.5,49.5,901,1401);ctx.globalAlpha=.28;ctx.strokeRect(55.5,55.5,889,1389);ctx.globalAlpha=.9;ctx.beginPath();for(const [x,y,sx,sy] of [[49.5,49.5,1,1],[950.5,49.5,-1,1],[49.5,1450.5,1,-1],[950.5,1450.5,-1,-1]]){ctx.moveTo(x+sx*55,y);ctx.lineTo(x+sx*55,y+sy*55);ctx.lineTo(x,y+sy*55);}ctx.stroke();ctx.globalAlpha=1;}
    const mainGold=gold(ctx,light,100,100,800,1000);
    tracked(String(date?.getFullYear()||today().getFullYear()),145,100,mainGold,18,true);
    line(170,232.5,830,p.line);centered('今年の一言',500,293,53,p.accent,500);
    const sections=[['この言葉を選んだ理由',v.reason],['今年の抱負',v.goal]].filter(x=>x[1]);
    let top=365, bottom= sections.length===2?850:sections.length===1?990:1190;
    if(sections.length===0)top=420;
    const areaH=bottom-top,wordY=top+areaH/2;
    if(v.word){const best=wordLines(v.word,800,areaH*.9);const step=best.size*1.04;const g=gold(ctx,light,100,top,800,areaH);best.lines.forEach((s,i)=>centered(s,500,wordY+(i-(best.lines.length-1)/2)*step,best.size,g,700));}
    else{centered('ここに言葉が入ります',500,wordY,42,p.muted);}
    // Keep the lower fields centered in their reserved region; shrink only as needed.
    const regionTop=sections.length===2?870:sections.length===1?1015:1300, regionBottom=1300;
    const each=(regionBottom-regionTop)/Math.max(1,sections.length);
    sections.forEach(([label,content],i)=>{
      const y=regionTop+i*each;line(130,y,870,p.line);centered(label,500,y+40,37,p.accent,600);
      let size=38.5, lines;for(;size>=16;size-=1){font(size,500);lines=wrap(content.replace(/\s*\r?\n\s*/g,' '),730);if(lines.length*size*1.35<=each-64)break;}
      // At most 60 graphemes. Preserve explicit line breaks, but collapse repeated blanks before fitting.
      const rowHeight=size*1.35, blockTop=y+68;lines.forEach((s,j)=>centered(s,500,blockTop+rowHeight*(j+.5),size,p.text,500));
    });
    if(v.name){let size=30;font(size,500);while(ctx.measureText(v.name).width>800&&size>16){font(--size,500);}centered(v.name,500,1328,size,p.muted,500);}
    tracked(dateKey,v.name?1377:1368,25.5,p.muted,3.8);
    tracked('KOTOBABITO',1410,31,p.muted,7.7);
    canvas.setAttribute('aria-label',v.word?'今年の一言 '+v.word+' のカード':'今年の一言カードのプレビュー');
    const ready=!!v.word&&!saving;
    $('save-png').disabled=$('save-pdf').disabled=!ready;
  }
  function schedule(){if(!renderId)renderId=requestAnimationFrame(render);}
  function updateCounts(){Object.entries(fields).forEach(([id,n])=>{$(id+'-count').textContent=split($(id).value).length+' / '+n;});}
  for(const [id,n] of Object.entries(fields)){const el=$(id);let composing=false;
    const update=()=>{if(!composing){const clean=limited(el.value,n);if(clean!==el.value)el.value=clean;}clearPrepared();updateCounts();schedule();};
    el.addEventListener('compositionstart',()=>composing=true);el.addEventListener('compositionend',()=>{composing=false;update();});el.addEventListener('input',update);
  }
  function chooseDesign(d){clearPrepared();design=d;document.querySelectorAll('[data-design]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.design===d)));schedule();}
  document.querySelectorAll('[data-design]').forEach(b=>b.addEventListener('click',()=>chooseDesign(b.dataset.design)));
  function canvasBlob(type){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('画像の作成に失敗しました。')),type));}
  async function makePdf(){
    // Embed the exact RGB pixels rendered for the PNG, without JPEG artifacts.
    const rgba=ctx.getImageData(0,0,WIDTH,HEIGHT).data,rgb=new Uint8Array(WIDTH*HEIGHT*3);
    for(let p=0,q=0;p<rgba.length;p+=4){rgb[q++]=rgba[p];rgb[q++]=rgba[p+1];rgb[q++]=rgba[p+2];}
    let pixels=rgb, filter='';
    if(typeof CompressionStream==='function'){try{pixels=new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());filter=' /Filter /FlateDecode';}catch{pixels=rgb;}}
    const enc=new TextEncoder(), chunks=[],offsets=[0];let pos=0;
    const add=(part)=>{const bytes=typeof part==='string'?enc.encode(part):part;chunks.push(bytes);pos+=bytes.length;};
    const obj=(n,parts)=>{offsets[n]=pos;add(n+' 0 obj\n');parts.forEach(add);add('\nendobj\n');};
    add('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
    obj(3,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 288 432] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
    obj(4,['<< /Type /XObject /Subtype /Image /Width '+WIDTH+' /Height '+HEIGHT+' /ColorSpace /DeviceRGB /BitsPerComponent 8'+filter+' /Length '+pixels.length+' >>\nstream\n',pixels,'\nendstream']);
    const draw='q\n288 0 0 432 0 0 cm\n/Im0 Do\nQ\n';obj(5,['<< /Length '+enc.encode(draw).length+' >>\nstream\n'+draw+'endstream']);
    const xref=pos;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
  }
  function clearPrepared(){
    prepared=null;androidFile=null;$('save-prepared').hidden=true;
    if($('android-save')){
      $('android-save').hidden=true;$('android-download').removeAttribute('href');
      $('android-image').removeAttribute('src');$('android-preview').hidden=true;$('android-preview').open=false;
      if($('android-share'))$('android-share').hidden=true;
      if($('android-pick'))$('android-pick').hidden=true;
    }
    if(androidUrl){const old=androidUrl;androidUrl=null;setTimeout(()=>URL.revokeObjectURL(old),60000);}
  }
  function offerAndroidDownload(file){
    // Android's share sheet may not have a local-save destination; keep a genuine
    // download link available for another explicit tap, even if auto-download fails.
    androidFile=file;androidUrl=URL.createObjectURL(file);
    const link=$('android-download'), png=file.type==='image/png';
    link.href=androidUrl;link.download=file.name;
    link.textContent=(png?'PNG':'PDF')+'をダウンロード';
    $('android-save').hidden=false;
    $('android-preview').hidden=!png;
    if(png)$('android-image').src=androidUrl;
    if($('android-share'))$('android-share').hidden=!canShare(file);
    if($('android-pick'))$('android-pick').hidden=typeof window.showSaveFilePicker!=='function';
    $('save-status').textContent='ファイルを作成しました。保存先に見つからない場合は、下の別の保存方法をお試しください。';
    if(navigator.userActivation?.isActive!==false)link.click();
  }
  // Alternative output methods use only the generated local file, not a server.
  $('android-share')?.addEventListener('click',async()=>{
    const file=androidFile;if(!file||!canShare(file)||saving)return;
    saving=true;render();
    try{if(!await tryShare(file))$('save-status').textContent='共有メニューを開けませんでした。ダウンロードなど別の方法をご利用ください。';}
    finally{saving=false;schedule();}
  });
  $('android-pick')?.addEventListener('click',async()=>{
    const file=androidFile;if(!file||typeof window.showSaveFilePicker!=='function'||saving)return;
    saving=true;render();
    try{
      const ext=file.type==='image/png'?'.png':'.pdf';
      const handle=await window.showSaveFilePicker({suggestedName:file.name,types:[{description:ext==='.png'?'PNG画像':'PDF書類',accept:{[file.type]:[ext]}}]});
      const stream=await handle.createWritable();
      try{await stream.write(file);await stream.close();}
      catch(error){try{await stream.abort();}catch{}throw error;}
      $('save-status').textContent='選択した場所に保存しました。';
    }catch(error){
      $('save-status').textContent=error?.name==='AbortError'?'保存をキャンセルしました。もう一度保存できます。':'保存先を選べませんでした。ダウンロードなど別の方法をご利用ください。';
    }finally{saving=false;schedule();}
  });
  $('android-preview')?.addEventListener('toggle',()=>{
    const file=androidFile,preview=$('android-preview'),img=$('android-image');
    if(!preview.open||!file||file.type!=='image/png'||img.src.startsWith('data:'))return;
    // A data-URI image offers the browser's native long-press route without a blob download.
    const reader=new FileReader();
    reader.onload=()=>{if(androidFile===file&&preview.open&&typeof reader.result==='string')img.src=reader.result;};
    reader.readAsDataURL(file);
  });
  function download(file){
    const link=document.createElement('a'),url=URL.createObjectURL(file);
    link.href=url;link.download=file.name;link.rel='noopener';link.target='_blank';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    $('save-status').textContent='保存を開始しました。プレビューが開いた場合は共有メニューから保存し、元の画面に戻ってもう一方の形式も保存できます。';
  }
  function canShare(file){
    try{return navigator.maxTouchPoints>0&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}
    catch{return false;}
  }
  async function tryShare(file){
    try{
      await navigator.share({files:[file]});
      $('save-status').textContent='共有メニューを閉じました。選んだ保存先をご確認ください。';
      return true;
    }catch(e){
      if(e?.name==='AbortError'){
        $('save-status').textContent='保存をキャンセルしました。もう一度保存できます。';return true;
      }
      return false;
    }
  }
  function offerPrepared(file){
    prepared=file;$('save-prepared').hidden=false;
    $('save-status').textContent='ファイルができました。「保存先を選ぶ」を押して保存してください。';
  }
  async function save(ext){
    if(saving||!values().word)return;
    clearPrepared();
    if(renderId)cancelAnimationFrame(renderId);refreshDate();render();
    saving=true;$('save-png').disabled=$('save-pdf').disabled=true;$('save-status').textContent='保存ファイルを作成中…';
    try{
      const blob=ext==='png'?await canvasBlob('image/png'):await makePdf();
      const file=new File([blob],'KOTOBABITO-'+dateKey.replace(/\./g,'-')+'.'+ext,{type:blob.type});
      if(android){offerAndroidDownload(file);}
      else if(canShare(file)){
        if(navigator.userActivation?.isActive===false||!await tryShare(file))offerPrepared(file);
      }else download(file);
    }catch(e){$('save-status').textContent='保存できませんでした。もう一度お試しください。';}
    finally{saving=false;schedule();}
  }
  $('save-prepared').addEventListener('click',async()=>{
    if(saving||!prepared)return;
    const file=prepared;clearPrepared();saving=true;render();
    try{if(!await tryShare(file))download(file);}
    catch(e){$('save-status').textContent='保存できませんでした。もう一度お試しください。';}
    finally{saving=false;schedule();}
  });
  $('save-png').addEventListener('click',()=>save('png'));$('save-pdf').addEventListener('click',()=>save('pdf'));
  // Keep transient editor contents in the current document, including when
  // iOS temporarily opens a download preview or restores this tab from cache.
  // No values are written to browser storage, cookies, URLs or the server.
  addEventListener('pageshow',()=>{refreshDate();schedule();});
  refreshDate();updateCounts();render();setInterval(()=>{if(refreshDate())schedule();},30000);
})();
