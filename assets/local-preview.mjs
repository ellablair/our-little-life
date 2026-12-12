// Loaded only by the local Jekyll configuration. No authentication or remote writes.
if(!['127.0.0.1','localhost'].includes(location.hostname))throw new Error('Local preview only');
const notes=document.querySelector('.post-comments');
if(notes){
 const $=selector=>notes.querySelector(selector),key='ours-refinement-notes:'+notes.dataset.postId;
 let saved=[];try{saved=JSON.parse(localStorage.getItem(key))||[];}catch{}
 const show=note=>{const li=document.createElement('li');li.className='comment';li.dataset.authorId='362587048';const header=document.createElement('header'),author=document.createElement('strong'),time=document.createElement('time'),body=document.createElement('p');author.textContent='Ella · local preview';time.textContent=new Date(note.time).toLocaleString();body.className='comment-body';body.textContent=note.body;header.append(author,time);li.append(header,body);$('.comment-list').append(li);$('.comments-empty').hidden=true;};
 saved.forEach(show);
 $('.comments-status').textContent='Local note demonstration. Notes stay in this browser; nothing is sent to the website.';
 $('.comment-signin').onclick=()=>{$('.comment-signin').hidden=true;$('.comment-form').hidden=false;$('.comment-body')?.focus();notes.querySelector('textarea').focus();};
 $('.comment-form').onsubmit=event=>{event.preventDefault();const input=notes.querySelector('textarea'),body=input.value.trim();if(!body)return;const note={body,time:Date.now()};try{localStorage.setItem(key,JSON.stringify([...saved,note]));saved.push(note);show(note);input.value='';$('.comments-status').textContent='Note saved in the local preview.';}catch{$('.comments-status').textContent='Device storage is unavailable. Keep your note here and try again.';}};
}
const upload=document.getElementById('workshop-form');
if(upload){document.getElementById('workshop-signin').onclick=()=>{upload.hidden=false;document.getElementById('workshop-signin').hidden=true;document.getElementById('workshop-identity').textContent='Ella · local preview identity';};upload.onsubmit=event=>{event.preventDefault();document.getElementById('workshop-status').textContent='Project preview checked. Nothing was uploaded or published.';};}

const resetVillage=document.getElementById('preview-reset-village');
if(resetVillage)resetVillage.onclick=()=>{try{localStorage.removeItem('ours-refinement-village-v1');document.getElementById('preview-reset-status').textContent='Local village reset. Open a village scene to start again. Your real shared save is unchanged.';}catch{document.getElementById('preview-reset-status').textContent='Device storage is unavailable.';}};

const resetGame=document.getElementById('preview-reset-game');
if(resetGame)resetGame.onclick=()=>{try{for(const scenario of ['new','garden','fishing','inside','lake'])localStorage.removeItem('ours-village-game-design-v1-'+scenario);document.getElementById('preview-reset-status').textContent='Game review scenes reset. Open a scene again; the real village is unchanged.';}catch{document.getElementById('preview-reset-status').textContent='Device storage is unavailable.';}};

const resetInGame=document.getElementById('preview-reset-in-game');
if(resetInGame)resetInGame.onclick=()=>{try{for(const scenario of ['new','garden','fishing','inside','lake','gathering'])localStorage.removeItem('ours-village-in-game-v1-'+scenario);document.getElementById('preview-reset-status').textContent='Local in-game review scenes reset. Reopen a scene to start again; the real village is unchanged.';}catch{document.getElementById('preview-reset-status').textContent='Device storage is unavailable.';}};

const resetLakeside=document.getElementById('preview-reset-lakeside');
if(resetLakeside)resetLakeside.onclick=()=>{try{for(const scenario of ['new','garden','fishing','inside','lake','gathering'])for(const motion of ['normal','reduce'])localStorage.removeItem('ours-village-lake-details-v1-'+scenario+'-'+motion);document.getElementById('preview-reset-status').textContent='Local lakeside review scenes reset. The online world is unchanged.';}catch{document.getElementById('preview-reset-status').textContent='Device storage is unavailable.';}};
