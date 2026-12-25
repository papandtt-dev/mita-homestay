(() => {
 const config=window.MITA || {};
 const menu=document.querySelector('.menu'), nav=document.querySelector('#navigation');
 menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
 document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
 const contact=document.querySelector('[data-contact]');
 if(contact){
  const items=[["Phone",config.phone,config.phone&&'tel:'+config.phone],["WhatsApp",config.whatsapp,config.whatsapp&&'https://wa.me/'+config.whatsapp],["Email",config.email,config.email&&'mailto:'+config.email]];
  for(const [name,value,url] of items){if(!value)continue;const div=document.createElement('div');div.className='contact-item';const b=document.createElement('b');b.textContent=name;const p=document.createElement('p');const a=document.createElement('a');a.href=url;a.textContent=value;a.className='text-link';p.append(a);div.append(b,p);contact.append(div);}
  if(!items.some(([,value])=>value)){const p=document.createElement("p");p.className="muted";p.textContent="Phone and email details will be added soon.";contact.append(p);}
 }
 const form=document.querySelector('#booking');if(!form)return;
 const stay=form.elements.stay,cin=form.elements.checkin,cout=form.elements.checkout;
 const choice=new URLSearchParams(location.search).get('stay');if([...stay.options].some(option=>option.value===choice))stay.value=choice;
 const dateString=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 cin.min=dateString(new Date());
 const updateDates=()=>{const d=cin.value?new Date(cin.value+'T12:00:00'):new Date();d.setDate(d.getDate()+1);cout.min=dateString(d);if(cout.value&&cout.value<cout.min)cout.value='';};
 cin.addEventListener('change',updateDates);updateDates();
 const result=document.querySelector('#enquiry-result'), output=document.querySelector('#enquiry-text'), status=document.querySelector('#enquiry-status');
 form.addEventListener('submit',e=>{
  e.preventDefault();if(!form.reportValidity())return;
  if(cout.value<=cin.value){cout.setCustomValidity('Check-out must be after check-in.');cout.reportValidity();return;}
  const f=new FormData(form), nights=Math.round((new Date(f.get('checkout')+'T00:00:00Z')-new Date(f.get('checkin')+'T00:00:00Z'))/86400000);
  output.value=['Hello Mita Homestay,','I would like to enquire about a stay.','', 'Name: '+f.get('name'),'Phone: '+f.get('phone'),'Email: '+(f.get('email')||'Not provided'),'Check-in: '+f.get('checkin'),'Check-out: '+f.get('checkout'),'Nights: '+nights,'Stay: '+stay.selectedOptions[0].textContent,'Guests: '+f.get('guests'),'Requests: '+(f.get('notes')||'None'),'','Please confirm availability and pricing.'].join('\n');
  const wa=document.querySelector('#whatsapp-enquiry'), email=document.querySelector('#email-enquiry');
  if(/^\d{8,15}$/.test(config.whatsapp||'')){wa.href='https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(output.value);wa.hidden=false;}
  if(config.email){email.href='mailto:'+config.email+'?subject='+encodeURIComponent('Mita Homestay booking enquiry')+'&body='+encodeURIComponent(output.value);email.hidden=false;}
  status.textContent=(!wa.hidden||!email.hidden)?'Use the available contact option to send your enquiry. No reservation is confirmed yet.':'Copy the enquiry to share with the homestay. Online contact details have not yet been configured.';
  result.hidden=false;result.scrollIntoView({behavior:'smooth',block:'nearest'});
 });
 cout.addEventListener('input',()=>cout.setCustomValidity(''));
 document.querySelector('#copy-enquiry').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);status.textContent='Enquiry copied. You can now share it.';}catch{output.focus();output.select();status.textContent='Select and copy the enquiry manually.';}});
})();
