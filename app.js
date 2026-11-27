const $ = id => document.getElementById(id);
let allMessages = [];
const fa = n => new Intl.NumberFormat('fa-IR').format(n);
function textOf(v){ if(Array.isArray(v)) return v.map(x=>typeof x==='string'?x:(x?.text||'')).join(''); if(typeof v==='string') return v; return ''; }
function addWhatsApp(raw, filename){
  const lines = raw.replace(/^\uFEFF/,'').split(/\r?\n/);
  let current = null, added = 0;
  const patterns = [
    /^(\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–]\s*([^:]+):\s?(.*)$/,
    /^\[(\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s?(.*)$/
  ];
  for(const line of lines){
    let m = patterns.map(p=>line.match(p)).find(Boolean);
    if(m){ if(current){allMessages.push(current);added++;}
      current={platform:'WhatsApp',date:m[1]+' '+m[2],sender:m[3].trim(),text:m[4]||'',contact:filename,direction:'received',file:filename};
    } else if(current){ current.text += '\n'+line; }
  }
  if(current){allMessages.push(current);added++;}
  return added;
}
function addTelegram(obj, filename){
  let chats = obj?.chats?.list || obj?.chats || [];
  if(!Array.isArray(chats) && obj?.messages) chats=[{name:filename,messages:obj.messages}];
  let added=0;
  for(const chat of chats){
    const msgs=chat.messages||[];
    for(const m of msgs){
      if(m.type==='service') continue;
      let date=m.date||m.date_unixtime||'';
      if(m.date_unixtime && /^\d+$/.test(String(m.date_unixtime))) date=new Date(Number(m.date_unixtime)*1000).toLocaleString('fa-IR');
      const sender=m.from||m.from_id||'نامشخص';
      let body=textOf(m.text);
      if(!body && m.media_type) body='['+m.media_type+']';
      if(!body && m.file) body='[فایل: '+String(m.file).split('/').pop()+']';
      allMessages.push({platform:'Telegram',date,sender:String(sender),text:body,contact:chat.name||chat.id||filename,direction:'received',file:m.file||m.photo||''});
      added++;
    }
  }
  return added;
}
function render(){
 const q=$('search').value.trim().toLowerCase(), c=$('contact').value.trim().toLowerCase(), p=$('platform').value,d=$('direction').value;
 const rows=allMessages.filter(m=>(!q||[m.text,m.sender,m.contact].join(' ').toLowerCase().includes(q))&&(!c||[m.contact,m.sender].join(' ').toLowerCase().includes(c))&&(!p||m.platform===p)&&(!d||m.direction===d)).slice().reverse();
 $('total').textContent=fa(allMessages.length)+' پیام';
 $('shown').textContent=fa(rows.length)+' نتیجه';
 const box=$('messages'); box.innerHTML='';
 if(!rows.length){box.innerHTML='<div class="empty">پیامی مطابق فیلترها پیدا نشد.</div>';return;}
 for(const m of rows.slice(0,500)){
  const el=document.createElement('article');el.className='msg '+m.direction;
  const meta=document.createElement('div');meta.className='meta';
  for(const v of [m.platform,m.contact,m.sender,m.date]){const s=document.createElement('span');s.textContent=v||'';meta.appendChild(s);}
  const body=document.createElement('div');body.className='body';body.textContent=m.text||'[بدون متن]';
  el.append(meta,body);box.appendChild(el);
 }
 if(rows.length>500){const note=document.createElement('div');note.className='hint';note.textContent='برای نمایش سریع، فقط ۵۰۰ نتیجه نخست نشان داده شده است.';box.appendChild(note);}
}
$('files').addEventListener('change',async e=>{
 let count=0, errors=[];
 for(const f of e.target.files){
  try{
   const raw=await f.text();
   if(f.name.toLowerCase().endsWith('.json')) count+=addTelegram(JSON.parse(raw),f.name);
   else count+=addWhatsApp(raw,f.name);
  }catch(err){errors.push(f.name);}
 }
 $('file-status').textContent=fa(count)+' پیام وارد شد'+(errors.length?'؛ فایل ناموفق: '+errors.join(', '):'');
 render(); e.target.value='';
});
['search','contact','platform','direction'].forEach(id=>$(id).addEventListener('input',render));
$('clear').addEventListener('click',()=>{if(confirm('همه پیام‌های واردشده از فهرست این صفحه پاک شوند؟')){allMessages=[];$('file-status').textContent='فهرست پاک شد.';render();}});
