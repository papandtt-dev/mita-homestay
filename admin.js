(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const cloud=window.MitaCloud, db=cloud?.create(true);
 const notify=(message,error=false)=>{
  const node=$('admin-message');node.textContent=message;node.classList.toggle('error',error);node.hidden=false;
 };
 const clear=()=>{$('admin-message').hidden=true;};
 const login=$('admin-login'), dashboard=$('admin-dashboard');
 const loginBtn=$('login-button'), signout=$('signout');
 let authorized=false, busy=false, previewUrl=null;
 const festival=window.MitaFestival?.init(db,cloud,()=>authorized);
 const reviews=window.MitaReviews?.init(db,()=>authorized);
 function showLogin(){authorized=false;festival?.reset();reviews?.reset();dashboard.hidden=true;login.hidden=false;$('admin-password').value='';$('signed-in-as').textContent='';$('rate-list').replaceChildren();$('admin-photos').replaceChildren();}
 function assertAdmin(){if(!authorized)throw new Error('Sign in with your authorized admin account.');}
 if(!db){loginBtn.disabled=true;notify('Admin setup required. Connect the Supabase project in cloud-config.js and run the setup instructions first.',true);return;}
 async function authorizeUser(user) {
   if(!user)return false;
   const { data,error }=await db.from('mita_admins').select('user_id').eq('user_id',user.id).maybeSingle();
   if(error)throw error;
   return Boolean(data);
 }
 async function openDashboard(user){
  authorized=await authorizeUser(user);
  if(!authorized){await db.auth.signOut();showLogin();notify('This account does not have Mita administrator access.',true);return;}
  login.hidden=true;dashboard.hidden=false;$('signed-in-as').textContent='Signed in as '+(user.email || 'administrator');clear();
  await Promise.allSettled([loadRates(),loadPhotos(),festival?.load() || Promise.resolve(),reviews?.load() || Promise.resolve()].map(p=>p.catch(e=>notify('Unable to load dashboard: '+e.message,true))));
 }
 $('login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;busy=true;loginBtn.disabled=true;clear();
  const email=$('admin-email').value.trim(),password=$('admin-password').value;
  try{
   const {data,error}=await db.auth.signInWithPassword({email,password});
   if(error)throw error;
   await openDashboard(data.user);
  }catch(e){showLogin();notify('Sign-in failed: '+e.message,true);}
  finally{$('admin-password').value='';busy=false;loginBtn.disabled=false;}
 });
 signout.addEventListener('click',async()=>{
  signout.disabled=true;
  try{const {error}=await db.auth.signOut();if(error)throw error;showLogin();notify('You have been signed out.');}
  catch(e){notify('Could not sign out: '+e.message,true);}
  finally{signout.disabled=false;}
 });
 db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){showLogin();}});
 (async()=>{try{const {data:{session}}=await db.auth.getSession();if(session){const {data,error}=await db.auth.getUser();if(error)throw error;await openDashboard(data.user);}}catch(e){showLogin();notify('Please sign in again. '+e.message,true);}})();
 async function loadRates(){
  assertAdmin();const {data,error}=await db.from('mita_rates').select('stay_key,nightly_rate');if(error)throw error;
  const rates=Object.fromEntries(data.map(r=>[r.stay_key,r.nightly_rate]));
  const fragment=document.createDocumentFragment();
  for(const item of cloud.roomList){
   const form=document.createElement('form');form.className='rate-row';
   const h=document.createElement('h3');h.textContent=item.label;
   const wrap=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');
   label.textContent='Nightly rate (₹)';label.htmlFor='rate-'+item.key;input.id=label.htmlFor;input.type='number';input.min='1';input.max='999999';input.step='0.01';input.inputMode='decimal';input.placeholder='Enquire for rates';input.value=rates[item.key]??'';
   wrap.append(label,input);
   const btn=document.createElement('button');btn.className='btn';btn.type='submit';btn.textContent='Save rate';form.append(h,wrap,btn);
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(!form.reportValidity())return;
    btn.disabled=true;input.disabled=true;clear();
    try{assertAdmin();const value=input.value.trim()===''?null:Number(input.value);
      if(value!==null&&(!Number.isFinite(value)||value<1||value>999999))throw new Error('Enter a rate from ₹1 to ₹9,99,999, or leave blank.');
      const {data,error}=await db.from('mita_rates').update({nightly_rate:value}).eq('stay_key',item.key).select('stay_key,nightly_rate').single();
      if(error)throw error;input.value=data.nightly_rate??'';notify(item.label+' rate saved. It will appear on the website on refresh.');
    }catch(err){notify('Unable to save rate: '+err.message,true);}finally{btn.disabled=false;input.disabled=false;}
   });fragment.append(form);
  }
  $('rate-list').replaceChildren(fragment);
 }
 const photoFile=$('photo-file'),preview=$('upload-preview');
 photoFile.addEventListener('change',()=>{
   if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;preview.hidden=true;
   const file=photoFile.files[0];if(file&&['image/jpeg','image/png','image/webp'].includes(file.type)){previewUrl=URL.createObjectURL(file);preview.src=previewUrl;preview.hidden=false;}
 });
 $('photo-form').addEventListener('submit',async e=>{
   e.preventDefault();const button=$('upload-button');if(button.disabled)return;button.disabled=true;clear();let uploadedPath=null;
   try{
    assertAdmin();const file=photoFile.files[0],title=$('photo-title').value.trim(),caption=$('photo-caption').value.trim();
    const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    if(!file||!extensions[file.type])throw new Error('Select a JPG, PNG or WebP image.');
    if(file.size>6*1024*1024)throw new Error('Image must be no larger than 6 MB.');
    if(!title||title.length>100||caption.length>280)throw new Error('Enter a valid photo title and caption.');
    const path='gallery/'+crypto.randomUUID()+'.'+extensions[file.type];
    const {error:storageError}=await db.storage.from('mita-gallery').upload(path,file,{contentType:file.type,upsert:false,cacheControl:'3600'});if(storageError)throw storageError;
    uploadedPath=path;
    const {error:dbError}=await db.from('mita_gallery').insert({object_path:path,title,caption});if(dbError)throw dbError;
    uploadedPath=null;$('photo-form').reset();if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;preview.hidden=true;
    notify('Photo published to Gallery.');await loadPhotos();
   }catch(err){
    let cleanup='';if(uploadedPath){const {error}=await db.storage.from('mita-gallery').remove([uploadedPath]);if(error)cleanup=' Uploaded file cleanup failed; remove the unlisted file from Supabase Storage.';}
    notify('Photo upload failed: '+err.message+cleanup,true);
   }finally{button.disabled=false;}
 });
 async function loadPhotos(){
  assertAdmin();const {data,error}=await db.from('mita_gallery').select('id,object_path,title,caption,created_at').order('created_at',{ascending:false}).limit(500);
  if(error)throw error;
  const fragment=document.createDocumentFragment();
  if(!data.length){const p=document.createElement('p');p.textContent='No uploaded pictures yet.';fragment.append(p);}
  for(const row of data){
   const photo=document.createElement('figure');photo.className='admin-photo-card';
   const url=cloud.publicPhotoUrl(db,row.object_path);
   if(url){const img=document.createElement('img');img.src=url;img.alt=row.title;img.loading='lazy';photo.append(img);}
   const detail=document.createElement('div'),h=document.createElement('h4');h.textContent=row.title;detail.append(h);
   if(row.caption){const p=document.createElement('p');p.textContent=row.caption;detail.append(p);}
   const remove=document.createElement('button');remove.type='button';remove.textContent='Remove photo';remove.addEventListener('click',async()=>{
    if(!confirm('Remove this photo from the public Gallery? This cannot be undone.'))return;
    remove.disabled=true;clear();
    try{assertAdmin();const result=await db.from('mita_gallery').delete().eq('id',row.id).select('id').single();if(result.error)throw result.error;
      const {error}=await db.storage.from('mita-gallery').remove([row.object_path]);await loadPhotos();
      notify(error?'Photo removed from the gallery, but the storage copy could not be deleted. Remove it in Supabase Storage.':'Photo removed from the Gallery.',Boolean(error));
    }catch(e){notify('Unable to remove photo: '+e.message,true);remove.disabled=false;}
   });
   detail.append(remove);photo.append(detail);fragment.append(photo);
  }
  $('admin-photos').replaceChildren(fragment);
 }
})();
