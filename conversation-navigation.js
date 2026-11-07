(() => {
 const panel=document.querySelector('#alExplorer'),menu=panel.querySelector('.explorer-main-menu');
 const resources=document.createElement('section');resources.id='explorerResources';resources.hidden=true;menu.after(resources);
 let kind=null,version=0;
 for(const [key,label,icon] of [['document','Dokumenti','▤'],['image','Slike','▧'],['link','Linkovi','↗']]){
  const button=document.createElement('button');button.type='button';button.textContent=icon+' '+label;button.dataset.resourceKind=key;button.setAttribute('aria-expanded','false');button.onclick=()=>{kind=kind===key?null:key;renderResources();};menu.append(button);
 }
 async function renderResources(){
  const load=++version,id=current?.id,user=currentUser?.id;resources.replaceChildren();resources.hidden=!kind;
  menu.querySelectorAll('[data-resource-kind]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.resourceKind===kind)));
  if(!kind)return;
  const title=document.createElement('h3');title.textContent='Tekuća konverzacija';resources.append(title);
  if(!id){resources.append(document.createTextNode('Otvorite konverzaciju.'));return;}
  if(kind==='link'){
   const urls=new Map();
   for(const message of current.messages||[]){
    const source=document.createElement('div');renderAssistantContent(source,message.content||'');
    for(const link of source.querySelectorAll('a[href]')){try{const url=new URL(link.href);if(['https:','http:'].includes(url.protocol))urls.set(url.href,link.textContent||url.href);}catch{}}
    for(const match of (message.content||'').matchAll(/https?:\/\/[^\s<>"'\)\]]+/g)){try{const url=new URL(match[0].replace(/[.,;!?]+$/,''));urls.set(url.href,urls.get(url.href)||url.href);}catch{}}
   }
   for(const [url,label] of urls){const button=document.createElement('button');button.type='button';button.className='conversation-resource-link';button.textContent=label;button.title=url;button.onclick=()=>window.alWebBrowser?.navigate(url);resources.append(button);}
   if(!urls.size)resources.append(document.createTextNode('Nema linkova u ovoj konverzaciji.'));return;
  }
  const status=document.createElement('p');status.textContent='Učitavanje…';resources.append(status);
  try{
   const result=await api('/api/files');if(load!==version||id!==current?.id||user!==currentUser?.id)return;
   const files=result.files.filter(f=>String(f.conversation_id)===String(id)&&f.kind===kind);status.textContent=files.length?files.length+' stavki':'Nema priloga ove vrste u ovoj konverzaciji.';
   for(const file of files){const card=document.createElement('article');card.className='file-card';const name=document.createElement('strong');name.textContent=file.name;card.append(name);
    if(file.kind==='image'){const img=document.createElement('img');img.src='/api/files/'+file.id;img.alt=file.name;img.loading='lazy';card.prepend(img);}
    const preview=document.createElement('button');preview.type='button';preview.textContent='Prikaži';preview.onclick=()=>{if(id!==current?.id||user!==currentUser?.id)return;openFilePreview(file,1,file.kind==='image'?{files:files.slice(),conversationId:id,session:epoch}:null);};
    const download=document.createElement('a');download.href='/api/files/'+file.id;download.download=file.name;download.textContent='Preuzmi';card.append(preview,download);resources.append(card);
   }
  }catch(error){if(load===version)status.textContent=error.message;}
 }
 const rail=document.createElement('nav');rail.className='message-rail';rail.setAttribute('aria-label','Poruke u konverzaciji');document.body.append(rail);
 let visibilityOwner,alwaysVisible=true;
 const visibilityToggle=document.createElement('button');visibilityToggle.type='button';visibilityToggle.className='message-rail-toggle';
 visibilityToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
 function syncVisibility(){rail.classList.toggle('message-rail-hover-only',!alwaysVisible);visibilityToggle.setAttribute('aria-pressed',String(alwaysVisible));visibilityToggle.title=alwaysVisible?'Tačke su stalno vidljive · prikaži samo prelaskom miša':'Tačke se prikazuju prelaskom miša · prikaži stalno';visibilityToggle.setAttribute('aria-label',visibilityToggle.title);}
 visibilityToggle.onclick=event=>{if(event.detail>0)visibilityToggle.blur();alwaysVisible=!alwaysVisible;try{if(currentUser?.id)localStorage.setItem('al-ai-message-dots-'+currentUser.id,alwaysVisible?'always':'hover');}catch{}syncVisibility();};
 const tooltip=document.createElement('div');tooltip.className='message-rail-preview assistant';tooltip.hidden=true;document.body.append(tooltip);
 tooltip.tabIndex=0;tooltip.setAttribute('role','region');tooltip.setAttribute('aria-label','Pregled poruke');
 let previewTimer=null,previewPinned=false,shownMessage=null,forwardingPreviewAction=false;
 const previewActions=document.createElement('div');previewActions.className='message-preview-actions';
 function sourceControl(selector){if(shownMessage?.conversation!==current?.id||shownMessage?.user!==currentUser?.id)return null;return [...messagesElement.children].find(row=>String(row.dataset.messageId)===String(shownMessage.id))?.querySelector(selector);}
 function activateSource(selector){const button=sourceControl(selector);if(!button||button.disabled)return;forwardingPreviewAction=true;try{button.click();}finally{forwardingPreviewAction=false;}}
 const copyPreview=document.createElement('button');copyPreview.type='button';copyPreview.className='message-preview-copy';copyPreview.title='Kopiraj poruku';copyPreview.setAttribute('aria-label','Kopiraj poruku');copyPreview.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg>';copyPreview.onclick=()=>activateSource('.copy-message');
 const deletePreview=document.createElement('button');deletePreview.type='button';deletePreview.className='message-preview-delete';deletePreview.dataset.busy='';deletePreview.title='Obriši poruku';deletePreview.setAttribute('aria-label','Obriši poruku');deletePreview.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 3 6 6-11 12H5l-4-4L15 3ZM8 10l7 7M10 21h12"/></svg>';deletePreview.onclick=()=>activateSource('.delete-message');
 previewActions.append(copyPreview,deletePreview);
 function cancelPreviewClose(){clearTimeout(previewTimer);}
 function closePreview(){cancelPreviewClose();tooltip.hidden=true;previewPinned=false;shownMessage=null;}
 function schedulePreviewClose(){cancelPreviewClose();if(previewPinned)return;previewTimer=setTimeout(()=>{if(!tooltip.matches(':hover')&&!tooltip.contains(document.activeElement))closePreview();},600);}
 tooltip.addEventListener('mouseenter',cancelPreviewClose);tooltip.addEventListener('mouseleave',schedulePreviewClose);
 tooltip.addEventListener('focusin',cancelPreviewClose);tooltip.addEventListener('focusout',schedulePreviewClose);
 document.addEventListener('click',event=>{if(!forwardingPreviewAction&&!tooltip.contains(event.target)&&!rail.contains(event.target))closePreview();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!tooltip.hidden)closePreview();});
 function place(){const rect=messagesElement.getBoundingClientRect();rail.style.top=(rect.top+8)+'px';rail.style.left=(rect.right-30)+'px';rail.style.height=Math.max(0,rect.height-16)+'px';}
 function render(){rail.replaceChildren();if(shownMessage&&(shownMessage.conversation!==current?.id||shownMessage.user!==currentUser?.id||!current?.messages?.some(message=>message.id===shownMessage.id)))closePreview();rail.hidden=!currentUser||!current?.messages?.length;place();
  if(visibilityOwner!==currentUser?.id){visibilityOwner=currentUser?.id;alwaysVisible=true;try{if(visibilityOwner)alwaysVisible=localStorage.getItem('al-ai-message-dots-'+visibilityOwner)!=='hover';}catch{}}
  rail.append(visibilityToggle);syncVisibility();
  deletePreview.disabled=!!(isSending||current?.request?.status==='pending');
  for(const [index,message] of (current?.messages||[]).entries()){
   const dot=document.createElement('button');dot.type='button';dot.className='message-dot';dot.setAttribute('aria-label','Poruka '+(index+1)+' · '+(message.role==='user'?'Vi':'AL AI'));
   const show=(pin=false)=>{cancelPreviewClose();const content=message.content||message.image?.name||'Slika';const same=shownMessage?.id===message.id&&shownMessage?.conversation===current?.id;if(!same||shownMessage.content!==content){tooltip.replaceChildren();const body=document.createElement('div');body.className='bubble';renderAssistantContent(body,content);tooltip.append(body,previewActions);tooltip.scrollTop=0;}deletePreview.disabled=!!(isSending||current?.request?.status==='pending');previewPinned=pin||previewPinned;shownMessage={id:message.id,conversation:current?.id,user:currentUser?.id,content};tooltip.hidden=false;const r=dot.getBoundingClientRect();tooltip.style.right=Math.max(8,innerWidth-r.left+10)+'px';tooltip.style.top=Math.max(8,Math.min(r.top,innerHeight-tooltip.offsetHeight-8))+'px';};
   dot.onmouseenter=()=>show();dot.onfocus=()=>show();dot.onmouseleave=schedulePreviewClose;dot.onblur=schedulePreviewClose;
   dot.onclick=()=>{const row=[...messagesElement.children].find(row=>String(row.dataset.messageId)===String(message.id));row?.scrollIntoView({behavior:'smooth',block:'start'});show(true);};rail.append(dot);
  }
  if(kind)renderResources();
 }
 window.addEventListener('conversation-rendered',render);window.addEventListener('resize',place);new ResizeObserver(place).observe(messagesElement);render();
})();
