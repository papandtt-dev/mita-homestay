(() => {
 'use strict';
 const todayIndia=(now=new Date())=>{
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
 };
 const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
 const state=(row,today)=>today>row.ends_on?'Ended':today>=row.starts_on?'Active':daysBetween(today,row.starts_on)<=row.reminder_days?'Reminder due':'Scheduled';
 const bounds=month=>{
  if(!/^\d{4}-\d{2}$/.test(month))return null;
  const [y,m]=month.split('-').map(Number);if(m<1||m>12||y<1000||y>9999)return null;
  return [month+'-01',month+'-'+String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,'0')];
 };
 const fmt=date=>new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(date+'T00:00:00Z'));
 function init(db,cloud,isAuthorized){
  const $=id=>document.getElementById(id);
  if(!db||!$('festival-form'))return null;
  let rows=[],editing=null,generation=0,selectEnd=false,ready=false,busy=false;
  const form=$('festival-form'),month=$('festival-month'),start=$('festival-start'),end=$('festival-end'),save=$('festival-save');
  const status=(message,error=false)=>{const n=$('festival-status');n.textContent=message;n.classList.toggle('error',error);};
  function sync(){save.disabled=!ready||busy||!isAuthorized();}
  function resetForm(){editing=null;selectEnd=false;form.reset();$('festival-reminder-days').value='30';$('festival-form-heading').textContent='Schedule festival rates';save.textContent='Save schedule';$('festival-cancel').hidden=true;renderCalendar();}
  function reset(){generation++;rows=[];ready=false;busy=false;month.value=todayIndia().slice(0,7);resetForm();$('festival-reminders').hidden=true;$('festival-list').replaceChildren();status('Loading festival schedules…');sync();}
  function renderCalendar(){
   const grid=$('festival-calendar');grid.replaceChildren();
   for(const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){const n=document.createElement('div');n.className='weekday';n.textContent=name;grid.append(n);}
   const b=bounds(month.value);if(!b)return;
   const today=todayIndia(),first=new Date(b[0]+'T00:00:00Z'),offset=(first.getUTCDay()+6)%7;
   for(let i=0;i<offset;i++){const blank=document.createElement('div');blank.setAttribute('aria-hidden','true');grid.append(blank);}
   for(let d=1;d<=Number(b[1].slice(-2));d++){
    const date=month.value+'-'+String(d).padStart(2,'0'),row=rows.find(r=>r.starts_on<=date&&date<=r.ends_on);
    const cell=document.createElement('button');cell.type='button';cell.className='day';cell.textContent=String(d);cell.setAttribute('aria-label',fmt(date)+(row?' — '+row.festival_name:''));
    if(row){cell.classList.add('scheduled');const small=document.createElement('small');small.textContent=row.festival_name;cell.append(small);}
    if(date===today)cell.classList.add('today');
    if(start.value&&end.value&&date>=start.value&&date<=end.value)cell.classList.add('selected');
    cell.addEventListener('click',()=>{
     if(!selectEnd||!start.value){start.value=date;end.value=date;selectEnd=true;}
     else {if(date<start.value){end.value=start.value;start.value=date;}else end.value=date;selectEnd=false;}
     renderCalendar();
    });grid.append(cell);
   }
  }
  function render(){
   renderCalendar();const today=todayIndia(),rem=$('festival-reminders'),list=$('festival-list');rem.replaceChildren();list.replaceChildren();
   for(const r of rows){const s=state(r,today);if(s==='Reminder due'||s==='Active'){const p=document.createElement('p');p.textContent=s==='Active'?r.festival_name+' pricing is active until '+fmt(r.ends_on)+'.':r.festival_name+' pricing starts in '+daysBetween(today,r.starts_on)+' day(s), on '+fmt(r.starts_on)+'.';rem.append(p);}}
   rem.hidden=!rem.childNodes.length;
   if(!rows.length){const p=document.createElement('p');p.textContent='No festival schedules yet.';list.append(p);return;}
   for(const r of rows){
    const card=document.createElement('article');card.className='festival-entry';
    const h=document.createElement('h4');h.textContent=r.festival_name;
    const badge=document.createElement('span');const s=state(r,today);badge.className='festival-state '+(s==='Active'?'active':s==='Reminder due'?'reminder':'');badge.textContent=s;h.append(badge);
    const dates=document.createElement('p');dates.textContent=fmt(r.starts_on)+' – '+fmt(r.ends_on)+' · Reminder '+r.reminder_days+' day(s) before';
    const prices=document.createElement('p');prices.textContent=cloud.roomList.map(x=>x.label+': '+(r[x.key]==null?'Normal rate':cloud.rateLabel(r[x.key]))).join('  |  ');
    const actions=document.createElement('div');actions.className='festival-actions';
    const edit=document.createElement('button');edit.type='button';edit.className='btn secondary';edit.textContent='Edit';
    edit.addEventListener('click',()=>{if(!isAuthorized()||busy)return;editing=r.id;selectEnd=false;$('festival-name').value=r.festival_name;start.value=r.starts_on;end.value=r.ends_on;month.value=r.starts_on.slice(0,7);$('festival-reminder-days').value=r.reminder_days;for(const x of cloud.roomList)$('festival-'+x.key).value=r[x.key]??'';$('festival-form-heading').textContent='Edit festival rates';save.textContent='Update schedule';$('festival-cancel').hidden=false;renderCalendar();form.scrollIntoView({block:'start',behavior:'smooth'});});
    const remove=document.createElement('button');remove.type='button';remove.className='btn secondary';remove.textContent='Delete';
    remove.addEventListener('click',async()=>{
     if(!isAuthorized()||busy||!confirm('Delete '+r.festival_name+' pricing schedule? Normal rates will apply if it is active.'))return;
     const g=generation;busy=true;sync();remove.disabled=true;
     try{const {error}=await db.from('mita_festival_rates').delete().eq('id',r.id).select('id').single();if(error)throw error;if(g!==generation)return;if(editing===r.id)resetForm();await load();if(ready&&g===generation)status('Schedule deleted.');}
     catch(e){if(g===generation)status('Could not delete schedule: '+e.message,true);}
     finally{if(g===generation){busy=false;sync();remove.disabled=false;}}
    });
    actions.append(edit,remove);card.append(h,dates,prices,actions);list.append(card);
   }
  }
  async function load(){
   if(!isAuthorized())return;
   const g=generation;
   try{const {data,error}=await db.from('mita_festival_rates').select('id,festival_name,starts_on,ends_on,reminder_days,room1,room2,room3,entire').order('starts_on',{ascending:true}).limit(1000);if(error)throw error;if(g!==generation||!isAuthorized())return;rows=data||[];ready=true;render();status('Schedules use Indian Standard Time. Today: '+fmt(todayIndia())+'.');}
   catch(e){if(g!==generation)return;ready=false;status('Could not load festival pricing. Run the V1.5 festival SQL in your existing Supabase project if not already done. '+e.message,true);}
   finally{if(g===generation)sync();}
  }
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(!isAuthorized()||!ready||busy||!form.reportValidity())return;
   const payload={festival_name:$('festival-name').value.trim(),starts_on:start.value,ends_on:end.value,reminder_days:Number($('festival-reminder-days').value)};
   if(!payload.festival_name||payload.ends_on<payload.starts_on){status('Enter a festival name and an end date on or after the start date.',true);return;}
   for(const x of cloud.roomList){const value=$('festival-'+x.key).value;payload[x.key]=value===''?null:Number(value);}
   if(cloud.roomList.every(x=>payload[x.key]===null)){status('Enter at least one special rate.',true);return;}
   if(rows.some(r=>r.id!==editing&&r.starts_on<=payload.ends_on&&r.ends_on>=payload.starts_on)){status('These dates overlap another schedule. Edit the existing schedule or choose different dates.',true);return;}
   const g=generation;busy=true;sync();
   try{const query=editing?db.from('mita_festival_rates').update(payload).eq('id',editing):db.from('mita_festival_rates').insert(payload);
    const {error}=await query.select('id').single();if(error)throw error;if(g!==generation||!isAuthorized())return;
    resetForm();await load();if(ready&&g===generation)status('Festival schedule saved. Rates switch automatically on the selected dates.');
   }catch(err){if(g===generation)status(err.code==='23P01'?'Dates overlap an existing schedule. Choose other dates.':'Unable to save schedule: '+err.message,true);}
   finally{if(g===generation){busy=false;sync();}}
  });
  month.value=todayIndia().slice(0,7);month.addEventListener('change',renderCalendar);
  $('festival-full-month').addEventListener('click',()=>{const b=bounds(month.value);if(b){[start.value,end.value]=b;selectEnd=false;renderCalendar();}});
  start.addEventListener('change',()=>{if(start.value){month.value=start.value.slice(0,7);if(!end.value||end.value<start.value)end.value=start.value;}selectEnd=false;renderCalendar();});
  end.addEventListener('change',()=>{selectEnd=false;renderCalendar();});
  $('festival-cancel').addEventListener('click',resetForm);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&isAuthorized()&&ready)render();});
  setInterval(()=>{if(isAuthorized()&&ready&&!document.hidden)render();},60000);
  renderCalendar();sync();return {load,reset};
 }
 window.MitaFestival=Object.freeze({init,todayIndia,daysBetween,state,bounds});
})();
