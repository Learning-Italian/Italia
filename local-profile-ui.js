'use strict';
// Local-only feature: the old namespace is retained; no reset deletes saved progress.
const localProfileBase='italia.progress.v1:'+new URL('./',location.href).pathname;
let localProfileScope=null,localProfileError='';
try{
  localProfileScope=ItaliaLocalProfileCore.createLocalProfileScope(window.localStorage,localProfileBase,()=>crypto.randomUUID());
}catch(e){localProfileError=e.message||'Index de progression inaccessible';}
let localProfileBusy=false;
function localProfilePanel(){
 if(!localProfileScope)return '<section class="panel"><h2>Recommencer</h2><p>Gestion des parcours inaccessible. Ne supprimez pas les données du site.</p></section>';
 const options=localProfileScope.profiles.filter(p=>p.id!==localProfileScope.active).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.id==='legacy'?'Progression historique':('Parcours du '+new Date(p.createdAt).toLocaleString('fr-FR')))+'</option>').join('');
 return '<section class="panel stack"><h2>Recommencer mon apprentissage</h2><p>Repartez de la première leçon A1 avec 0 % de progression. Vos réglages et votre parcours actuel seront conservés sur cet appareil dans un espace distinct.</p><button class="secondary" data-action="profile-new">Recommencer depuis le début</button>'+ (options?'<label>Parcours précédent<select id="local-profile-choice">'+options+'</select></label><button class="secondary" data-action="profile-switch">Reprendre le parcours sélectionné</button>':'')+'<p class="safe-note">Ce sont des parcours locaux, pas des comptes privés. Ils ne sont pas synchronisés automatiquement. Exportez régulièrement vos données. Les anciennes preuves du pilote et des évaluations ne sont pas réinjectées dans le nouveau parcours.</p></section>';
}
function freshLocalLearning(){
 const next=fresh(), old=state.study, nf=ItaliaFree.ensure(next.study,courses), of=ItaliaFree.ensure(old,courses);
 next.voice.settings=JSON.parse(JSON.stringify(state.voice.settings));next.voice.settings.localRecognition=false;
 next.study.weekly=old.weekly;
 if(old.libraryRate!==undefined)next.study.libraryRate=old.libraryRate;
 next.study.bookmarks=[...(old.bookmarks||[])];
 for(const k of ['mode','language','chain','interval','bilanEvery'])if(of[k]!==undefined)nf[k]=of[k];
 const first=ItaliaFree.nextLesson(next.study,courses);
 if(first?.id!=='A1-001')throw Error('La première leçon du catalogue est indisponible dans ce mode. Passez en mode écran et réessayez.');
 const clean=validate(next);ItaliaFree.ensure(clean.study,courses);
 return JSON.stringify(clean);
}
async function localProfileAction(action){
 if(localProfileBusy||route!=='settings'||simulation||!state||!localProfileScope||!storageOK||storageConflict||backupBusy){flash('Action indisponible : vérifiez la sauvegarde et quittez la simulation.');return;}
 if(!navigator.locks?.request){flash('Verrou de sauvegarde indisponible dans ce navigateur. Utilisez Chrome en HTTPS.');return;}
 const create=action==='profile-new', target=document.getElementById('local-profile-choice')?.value;
 if(!create&&!target)return;
 if(!confirm(create?'Recommencer à A1-001 ? Votre parcours actuel restera récupérable sur cet appareil. Vos réglages seront conservés.':'Reprendre cet ancien parcours ? Le parcours actuel restera conservé sur cet appareil.'))return;
 localProfileBusy=true;
 try{
  await navigator.locks.request(localProfileScope.pointerKey,async()=>{
   if(route!=='settings'||document.hidden||simulation||storageConflict||backupBusy)throw Error('Écran ou état modifié.');
   localProfileScope.assertCurrent();
   stopAll();
   if(!save())throw Error('Sauvegarde du parcours actuel non confirmée.');
   if(create)localProfileScope.create(freshLocalLearning());else localProfileScope.switchTo(target);
   location.reload();
  });
 }catch(e){flash('Changement de parcours non confirmé : '+e.message+' Rechargez avant de réessayer.');}
 finally{localProfileBusy=false;}
}
