if(!['localhost','127.0.0.1'].includes(location.hostname))throw new Error('Local preview only');
const $=id=>document.getElementById('preview-'+id),key='ours-refinement-draft-v1';
const fields=['title','body','author','date','location'],initial=Object.fromEntries(fields.map(id=>[id,$(id).value]));
let timer,composing=false,storageOK=true;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved)for(const id of fields)if(typeof saved[id]==='string')$(id).value=saved[id];}catch{}
const message=text=>$('save-status').textContent=text;
function byline(){$('byline').textContent=[$('author').value,$('date').value,$('location').value].filter(Boolean).join(' · ');}
function save(){clearTimeout(timer);if(composing)return;try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(fields.map(id=>[id,$(id).value]))));message('Recovery saved on this device · Local preview');storageOK=true;}catch{storageOK=false;message('Device storage is unavailable. Keep this tab open.');}byline();}
for(const id of fields)$(id).addEventListener('input',()=>{message('Saving recovery on this device…');clearTimeout(timer);timer=setTimeout(save,1000);});
document.addEventListener('compositionstart',()=>{composing=true;});document.addEventListener('compositionend',()=>{composing=false;save();});
addEventListener('pagehide',save);
$('read').onclick=()=>{const reading=$('reading').hidden;$('reading').hidden=!reading;$('writing').hidden=reading;$('title').readOnly=reading;$('read').textContent=reading?'Write':'Read';$('read').setAttribute('aria-pressed',String(reading));$('reading').textContent=$('body').value;};
$('details').onclick=()=>$('details-dialog').showModal();$('details-dialog').addEventListener('close',()=>{save();$('details').focus();});
$('offline').onchange=()=>{message($('offline').checked?'Offline · Device recovery continues. Publish when back online.':'Online · Local preview ready.');$('publish').disabled=$('draft').disabled=$('offline').checked;};
$('draft').onclick=()=>{save();if(storageOK)message('Local draft saved · No GitHub request was made.');};
$('publish').onclick=()=>{if(!$('title').value.trim()){message('Add a title before publishing.');$('title').focus();return;}save();if(storageOK)message('Publication preview complete · Nothing was published to GitHub.');};
$('reset').onclick=()=>{for(const id of fields)$(id).value=initial[id];save();};
byline();
