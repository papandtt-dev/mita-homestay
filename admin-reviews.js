(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 function init(db,isAdmin){
  if(!db||!$('reviews-management'))return;
  const list=$('admin-review-list'),status=$('admin-review-status'),save=$('admin-review-save'),prev=$('review-prev'),next=$('review-next'),filter=$('review-filter'),form=$('admin-review-form');let page=0,serial=0,busy=false;
  const msg=(text,error=false)=>{status.textContent=text;status.classList.toggle('mita-review-error',error);};
  const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
  function auth(){if(!isAdmin())throw new Error('Sign in as an administrator.');}
  function button(text,cls,fn){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
  function rowView(row){
   const section=el('article','','admin-review-row'),head=el('h4',row.guest_name+' · '+row.source+' · '+row.rating+'/'+row.rating_scale),pill=el('span',row.published?'Published':'Unpublished','review-status-pill'+(row.published?' is-published':''));
   head.append(pill);section.append(head);if(row.review_date)section.append(el('p',row.review_date));section.append(el('blockquote',row.review_text));
   if(row.source_url){try{const u=new URL(row.source_url);if(u.protocol==='https:'&&!u.username&&!u.password){const a=el('a','Original source ↗','text-link');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';section.append(a);}}catch{}}
   const actions=el('div','','review-actions');
   async function change(remove){
    if(busy)return;if(remove&&!confirm('Permanently delete this review from the Mita website? The original external review will remain.'))return;
    busy=true;for(const b of actions.children)b.disabled=true;
    try{
     auth();const q=remove?db.from('mita_reviews').delete():db.from('mita_reviews').update({published:!row.published});
     const {error}=await q.eq('id',row.id).select('id').single();if(error)throw error;
     await load();if(isAdmin())msg(remove?'Review deleted.':row.published?'Review hidden.':'Review published.');
    }catch(e){if(isAdmin())msg('Unable to change review: '+e.message,true);}
    finally{busy=false;for(const b of actions.children)b.disabled=false;}
   }
   actions.append(button(row.published?'Hide review':'Publish review','btn secondary',()=>change(false)),button('Delete review','btn secondary',()=>change(true)));section.append(actions);return section;
  }
  async function load(){
   if(!isAdmin())return;const token=++serial;save.disabled=true;prev.disabled=next.disabled=true;msg('Loading reviews…');
   try {
    let q=db.from('mita_reviews').select('id,guest_name,review_text,rating,rating_scale,source,source_url,review_date,published').order('created_at',{ascending:false}).order('id',{ascending:false});
    if(filter.value!=='all')q=q.eq('published',filter.value==='published');
    const {data,error}=await q.range(page*25,page*25+25);if(error)throw error;if(token!==serial||!isAdmin())return;
    if(!data.length&&page>0){page--;return load();}
    list.replaceChildren(...data.slice(0,25).map(rowView));prev.disabled=page===0;next.disabled=data.length<=25;save.disabled=false;msg(data.length?'Page '+(page+1):'No reviews in this view.');
   }catch(e){if(token===serial&&isAdmin()){list.replaceChildren();msg('Unable to load reviews. Run Reviews_Setup.sql in Supabase if not already done. '+e.message,true);}}
  }
  function reset(){serial++;page=0;list.replaceChildren();form.reset();filter.value='all';save.disabled=true;prev.disabled=next.disabled=true;msg('Sign in to manage reviews.');syncFields();}
  function syncFields(){$('admin-review-rating').max=$('admin-review-scale').value;$('admin-review-url').required=$('admin-review-source').value!=='Website';}
  $('admin-review-source').addEventListener('change',syncFields);$('admin-review-scale').addEventListener('change',syncFields);
  filter.addEventListener('change',()=>{page=0;load();});$('review-refresh').addEventListener('click',load);prev.addEventListener('click',()=>{if(page>0){page--;load();}});next.addEventListener('click',()=>{page++;load();});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy||save.disabled)return;busy=true;save.disabled=true;
   try{
    auth();const guest_name=$('admin-review-name').value.trim(),review_text=$('admin-review-text').value.trim(),rating=Number($('admin-review-rating').value),rating_scale=Number($('admin-review-scale').value),source=$('admin-review-source').value,source_url=$('admin-review-url').value.trim()||null,review_date=$('admin-review-date').value||null;
    if(!guest_name||review_text.length<10||!Number.isFinite(rating)||rating<1||rating>rating_scale||!$('admin-review-permission').checked)throw new Error('Check the required review fields.');
    if(source_url){const u=new URL(source_url);if(u.protocol!=='https:'||u.username||u.password)throw new Error('Use a valid HTTPS source link.');}else if(source!=='Website')throw new Error('Add the original review or listing link.');
    const {error}=await db.from('mita_reviews').insert({guest_name,review_text,rating,rating_scale,source,source_url,review_date});if(error)throw error;
    if(!isAdmin())return;form.reset();syncFields();page=0;filter.value='all';await load();if(isAdmin())msg('Review saved. Use Publish review to display it on the Home page.');
   }catch(e){if(isAdmin()){msg('Unable to save review: '+e.message,true);save.disabled=false;}}finally{busy=false;}
  });
  return {load,reset};
 }
 window.MitaReviews={init};
})();
