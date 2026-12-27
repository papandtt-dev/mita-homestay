(() => {
 'use strict';
 const $=id=>document.getElementById(id), list=$('public-review-list');
 if(!list)return;
 const db=window.MitaCloud?.create(false), status=$('public-review-status'), more=$('more-reviews'), submit=$('guest-review-submit'), result=$('guest-review-result');
 const pageSize=6;let offset=0,loading=false;
 function node(tag,text,className){const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;return e;}
 function sourceLink(row){try{const u=new URL(row.source_url);if(u.protocol!=='https:'||u.username||u.password)return null;const a=node('a','View source ↗','text-link');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}}
 function card(row){const el=document.createElement('article');el.className='mita-review-card';el.append(node('div','★ '+row.rating+' / '+row.rating_scale,'mita-review-rating'),node('blockquote',row.review_text),node('h3',row.guest_name),node('p',row.source+(row.review_date?' · '+row.review_date:''),'mita-review-note'));const a=sourceLink(row);if(a)el.append(a);return el;}
 async function load(){
  if(loading)return;loading=true;more.disabled=true;
  try{
   const {data,error}=await db.from('mita_reviews').select('guest_name,review_text,rating,rating_scale,source,source_url,review_date').eq('published',true).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+pageSize);
   if(error)throw error;
   for(const row of data.slice(0,pageSize))list.append(card(row));offset+=Math.min(data.length,pageSize);more.hidden=data.length<=pageSize;
   status.textContent=offset?'':'No reviews published yet. Be the first to share your experience.';submit.disabled=false;
  }catch{status.textContent='Guest reviews are currently unavailable.';more.hidden=true;}
  finally{loading=false;more.disabled=false;}
 }
 if(!db){status.textContent='Guest reviews are currently unavailable.';return;}
 more.addEventListener('click',load);
 $('guest-review-form').addEventListener('submit',async e=>{
  e.preventDefault();if(submit.disabled)return;submit.disabled=true;result.classList.remove('mita-review-error');result.textContent='Submitting…';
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
