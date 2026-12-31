(() => {
 'use strict';
 const $=id=>document.getElementById(id), list=$('public-review-list');
 if(!list)return;
 const db=window.MitaCloud?.create(false), status=$('public-review-status'), more=$('more-reviews'), submit=$('guest-review-submit'), result=$('guest-review-result');
 const pageSize=6;let loading=false,shown=0,stayClient=null;
 const feeds={verified:{offset:0,done:false},original:{offset:0,done:!db}};
 function node(tag,text,className){const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;return e;}
 function sourceLink(row){try{const u=new URL(row.source_url);if(u.protocol!=='https:'||u.username||u.password)return null;const a=node('a','View source ↗','text-link');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}}
 function card(row){const el=document.createElement('article');el.className='mita-review-card';el.append(node('div','★ '+row.rating+' / '+row.rating_scale,'mita-review-rating'),node('blockquote',row.review_text||'Rating only'),node('h3',row.guest_name),node('p',row.source+(row.review_date?' · '+row.review_date:''),'mita-review-note'));const a=sourceLink(row);if(a)el.append(a);return el;}
 // Reject all non-public credentials before making any request.
 function validPublicKey(key){
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
  if(!/^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key))return false;
  try{const p=key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'='))).role==='anon';}catch{return false;}
 }
 async function connectStayReviews(){
  if(stayClient)return stayClient;
  const response=await fetch(new URL('stay-reviews-config.json',document.baseURI),{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error('Review connection not configured');
  const cfg=await response.json(),url=new URL(cfg.supabaseUrl),key=typeof cfg.supabaseAnonKey==='string'?cfg.supabaseAnonKey.trim():'';
  if(url.protocol!=='https:'||!/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)||url.pathname!=='/'||url.search||url.hash||url.username||url.password||url.port||!validPublicKey(key)||!window.supabase?.createClient)throw Error('Invalid public review configuration');
  stayClient=window.supabase.createClient(url.origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'mita-public-stay-reviews-v39'}});
  return stayClient;
 }
 async function page(kind){
  if(feeds[kind].done)return [];
  const offset=feeds[kind].offset;
  let data,error;
  if(kind==='verified'){
    const client=await connectStayReviews();
    ({data,error}=await client.rpc('mita_public_stay_reviews',{p_limit:pageSize+1,p_offset:offset}));
  }else{
    ({data,error}=await db.from('mita_reviews').select('guest_name,review_text,rating,rating_scale,source,source_url,review_date').eq('published',true).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+pageSize));
  }
  if(error||!Array.isArray(data))throw error||Error('Invalid reviews response');
  const rows=data.slice(0,pageSize);
  feeds[kind].offset+=rows.length;feeds[kind].done=data.length<=pageSize;
  if(kind==='verified')return rows.filter(r=>Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&typeof r.reviewed_on==='string').map(r=>({guest_name:'Verified guest',source:'Verified stay',rating:r.rating,rating_scale:5,review_text:typeof r.comment==='string'?r.comment:'',review_date:r.reviewed_on}));
  return rows;
 }
 async function load(){
  if(loading)return;loading=true;more.disabled=true;
  try{
   const pages=await Promise.allSettled([page('verified'),page('original')]);
   for(const p of pages)if(p.status==='fulfilled')for(const row of p.value){list.append(card(row));shown++;}
   const errors=pages.some(p=>p.status==='rejected')||!db;
   more.hidden=feeds.verified.done&&feeds.original.done;
   more.textContent=errors?'More reviews / Retry':'More reviews';
   if(errors)status.textContent=shown?'Some guest reviews are currently unavailable.':'Guest reviews are currently unavailable.';
   else status.textContent=shown?'':'No reviews published yet. Be the first to share your experience.';
  }finally{loading=false;more.disabled=false;}
 }
 more.addEventListener('click',load);
 if(db)submit.disabled=false;
 $('guest-review-form').addEventListener('submit',async e=>{
  e.preventDefault();if(submit.disabled||!db)return;submit.disabled=true;result.classList.remove('mita-review-error');result.textContent='Submitting…';
  try{
   const guest_name=$('guest-review-name').value.trim(),review_text=$('guest-review-text').value.trim(),rating=Number($('guest-review-rating').value);
   if(!guest_name||review_text.length<10||review_text.length>2000||!Number.isInteger(rating)||rating<1||rating>5||!$('guest-review-consent').checked)throw new Error('Please complete all the required fields.');
   const {error}=await db.from('mita_reviews').insert({guest_name,review_text,rating});if(error)throw error;
   e.target.reset();result.textContent='Thank you! Your review was submitted for moderation and is not public yet.';
  }catch{result.classList.add('mita-review-error');result.textContent='Unable to submit your review. Check the fields and try again later.';}
  finally{submit.disabled=false;}
 });
 load();
})();
