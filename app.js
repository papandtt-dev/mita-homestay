(() => {
 const config=window.MITA || {};
 const menu=document.querySelector('.menu'), nav=document.querySelector('#navigation');
 menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
 document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
 const contact=document.querySelector('[data-contact]');
 if(contact){
  const items=[["Phone",config.phone,config.phone&&'tel:'+config.phone.replace(/[^+0-9]/g,'')],["WhatsApp",config.whatsapp ? (config.whatsapp.startsWith("91") ? "+91 "+config.whatsapp.slice(2) : "+"+config.whatsapp) : "",config.whatsapp&&'https://wa.me/'+config.whatsapp],["Email",config.email,config.email&&'mailto:'+config.email]];
  for(const [name,value,url] of items){if(!value)continue;const div=document.createElement('div');div.className='contact-item';const b=document.createElement('b');b.textContent=name;const p=document.createElement('p');const a=document.createElement('a');a.href=url;a.textContent=value;a.className='text-link';p.append(a);div.append(b,p);contact.append(div);}
  if(!items.some(([,value])=>value)){const p=document.createElement("p");p.className="muted";p.textContent="Phone and email details will be added soon.";contact.append(p);}
 }
 const form=document.querySelector('#booking');if(!form)return;
 const stay=form.elements.stay,cin=form.elements.checkin,cout=form.elements.checkout;
 const choice=new URLSearchParams(location.search).get('stay');if([...stay.options].some(option=>option.value===choice))stay.value=choice;
 const dateString=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 cin.min=dateString(new Date());
 const updateDates=()=>{cout.setCustomValidity("");const d=cin.value?new Date(cin.value+'T12:00:00'):new Date();d.setDate(d.getDate()+1);cout.min=dateString(d);if(cout.value&&cout.value<cout.min)cout.value='';};
 cin.addEventListener('change',updateDates);updateDates();
 const result=document.querySelector('#enquiry-result'), output=document.querySelector('#enquiry-text'), status=document.querySelector('#enquiry-status');

 const wa=document.querySelector('#whatsapp-enquiry'), email=document.querySelector('#email-enquiry');
 const heading=result.querySelector('h3'), submit=form.querySelector('button[type="submit"]');
 const copyStatus=document.querySelector('#copy-status');
 let busy=false;
 const sent=new Set();
 const hasWhatsApp=/^\d{8,15}$/.test(config.whatsapp||'');
 function showResult(message,detail,manualEmail){
  heading.textContent=message;
  status.textContent=detail;
  wa.hidden=!hasWhatsApp;
  email.hidden=!manualEmail||!config.email;
 }
 form.addEventListener('input',e=>{
  if(!busy && e.target!==output){result.hidden=true;copyStatus.textContent='';}
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy||!form.reportValidity())return;
  if(cout.value<=cin.value){cout.setCustomValidity('Check-out must be after check-in.');cout.reportValidity();return;}
  const f=new FormData(form);
  if(f.get('botcheck'))return;
  const nights=Math.round((new Date(f.get('checkout')+'T00:00:00Z')-new Date(f.get('checkin')+'T00:00:00Z'))/86400000);
  output.value=['Hello Mita Homestay,','I would like to enquire about a stay.','', 'Name: '+f.get('name').trim(),'Phone: '+f.get('phone').trim(),'Email: '+(f.get('email')||'Not provided'),'Check-in: '+f.get('checkin'),'Check-out: '+f.get('checkout'),'Nights: '+nights,'Stay: '+stay.selectedOptions[0].textContent,'Guests: '+f.get('guests'),'Requests: '+(f.get('notes')||'None'),'','Please confirm availability and pricing.'].join('\n');
  const message=output.value;
  if(hasWhatsApp)wa.href='https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(message);
  if(config.email)email.href='mailto:'+config.email+'?subject='+encodeURIComponent('Mita Homestay booking enquiry')+'&body='+encodeURIComponent(message);
  copyStatus.textContent='';
  result.hidden=false;
  result.scrollIntoView({behavior:'smooth',block:'nearest'});
  const successDetail='Your enquiry was accepted for email delivery. To also notify us on WhatsApp, open the prepared message and tap Send. Your booking is not confirmed yet.';
  if(sent.has(message)){showResult('Enquiry already submitted.',successDetail,false);return;}
  if(!config.web3formsAccessKey){
   showResult('Your enquiry is ready.','Automatic email is not configured. Please send the enquiry using WhatsApp or your email app.',true);return;
  }
  busy=true;
  const controls=[...form.querySelectorAll('input,select,textarea,button[type="submit"]')].filter(el=>!el.disabled&&el!==output);
  controls.forEach(el=>el.disabled=true);
  submit.textContent='Sending enquiry…';
  form.setAttribute('aria-busy','true');
  heading.textContent='Submitting your enquiry…';
  status.textContent='Please wait while we submit your enquiry by email.';
  wa.hidden=true;email.hidden=true;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const payload={access_key:config.web3formsAccessKey,subject:'New Mita Homestay booking enquiry',from_name:'Mita Homestay website',name:f.get('name').trim(),message};
   if(f.get('email'))payload.email=f.get('email');
   const response=await fetch('https://api.web3forms.com/submit',{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify(payload),signal:controller.signal
   });
   const data=await response.json();
   if(!response.ok||data.success!==true)throw new Error('Email submission not confirmed');
   sent.add(message);
   showResult('Enquiry submitted.',successDetail,false);
  }catch{
   showResult('Email submission could not be confirmed.','Please send your enquiry using WhatsApp or your email app below. Your booking is not confirmed.',true);
  }finally{
   clearTimeout(timeout);
   controls.forEach(el=>el.disabled=false);
   submit.textContent='Send booking enquiry →';
   form.removeAttribute('aria-busy');
   busy=false;
  }
 });
 cout.addEventListener('input',()=>cout.setCustomValidity(''));
 document.querySelector('#copy-enquiry').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(output.value);copyStatus.textContent='Enquiry copied.';}
  catch{output.focus();output.select();copyStatus.textContent='Select and copy the enquiry manually.';}
 });
})();
