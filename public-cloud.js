(async () => {
  'use strict';
  const cloud = window.MitaCloud;
  if (!cloud) return;
  const rateEls = [...document.querySelectorAll('[data-mita-rate]')];
  const gallery = document.querySelector('#public-gallery');
  if (!rateEls.length && !gallery) return;
  const db = cloud.create(false);
  if (!db) return; // Existing site still displays enquiry rates and placeholders.
  async function loadRates() {
    if (!rateEls.length) return;
    let {data,error}=await db.rpc('mita_current_rates');
    // Existing V1.4 setup can continue to display normal rates until migration runs.
    if(error && ['PGRST202','42883'].includes(error.code)) ({data,error}=await db.from('mita_rates').select('stay_key,nightly_rate'));
    if(error)throw error;
    const byKey=Object.fromEntries((data||[]).map(r=>[r.stay_key,r]));
    for(const el of rateEls){
      const row=byKey[el.dataset.mitaRate];
      el.textContent=cloud.rateLabel(row?.nightly_rate)+(row?.festival_name?' · '+row.festival_name:'');
    }
  }
  async function loadGallery() {
    if (!gallery) return;
    const { data,error } = await db.from('mita_gallery').select('id,object_path,title,caption').order('created_at',{ascending:false}).limit(500);
    if (error) throw error;
    if (!data.length) return;
    const fragment=document.createDocumentFragment();
    for (const row of data) {
      const url=cloud.publicPhotoUrl(db,row.object_path);
      if (!url) continue;
      const card=document.createElement('figure');card.className='uploaded-photo';
      const img=document.createElement('img');img.src=url;img.alt=row.title;img.loading='lazy';img.decoding='async';
      img.addEventListener('error',()=>{img.hidden=true;const label=document.createElement('p');label.className='muted';label.textContent='Image temporarily unavailable.';card.prepend(label);},{once:true});
      const body=document.createElement('figcaption');
      const heading=document.createElement('h3');heading.textContent=row.title;body.append(heading);
      if (row.caption) {const p=document.createElement('p');p.textContent=row.caption;body.append(p);}
      card.append(img,body);fragment.append(card);
    }
    if (fragment.childNodes.length) {
      gallery.replaceChildren(fragment);
      const caption=document.querySelector('#gallery-status');if(caption)caption.textContent='Photographs from Mita Homestay.';
    }
  }
  if(rateEls.length){
    const refresh=()=>loadRates().catch(e=>{console.warn('Mita rates unavailable:',e.message);for(const el of rateEls)el.textContent='Enquire for rates';});
    setInterval(()=>{if(!document.hidden)refresh();},60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  }
  await Promise.allSettled([loadRates(),loadGallery()].map(p=>p.catch(e=>console.warn('Mita cloud content unavailable:',e.message))));
})();
