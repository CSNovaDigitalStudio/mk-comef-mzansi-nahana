'use strict';
const BASE='https://bsehbublokiqmvcfzhvd.supabase.co',KEY='sb_publishable_oMtVWFGlMTZKI_f5yKDBDg_-YtzqMlf', $=id=>document.getElementById(id);
let token=null, signedInUser=null, sessionEpoch=0, selected=null, page=0, emailFilter='', members=[], generation=0;
const pageSize=30;
function say(id,s){$(id).textContent=s;}
function cell(tr,s){const td=document.createElement('td');td.textContent=s;tr.append(td);return td;}
function fmtDate(s){return s?new Date(s).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',dateStyle:'medium',timeStyle:'short'}):'—';}
const roles={individual:'Community member / subscriber',thinking_champion:'Thinking Champion',community_hub:'Hub / organisation',partner:'Business / CSI / ESD partner'};
async function api(path,body=null,auth=true){const headers={apikey:KEY,'Content-Type':'application/json'};if(auth){if(!token)throw Error('Sign in required');headers.Authorization='Bearer '+token;}const response=await fetch(BASE+path,{method:body===null?'GET':'POST',headers,body:body===null?undefined:JSON.stringify(body),cache:'no-store'});if(response.status===401&&auth){signOut('Session expired or access denied. Sign in again.');throw Error('Access denied');}if(!response.ok)throw Error('Request failed');if(response.status===204||response.status===205)return null;const text=await response.text();return text?JSON.parse(text):null;}
function signOut(message='Signed out.'){generation++;sessionEpoch++;token=null;signedInUser=null;$('admin-password').reset();$('account-security').open=false;say('password-result','');selected=null;members=[];page=0;emailFilter='';$('admin-dashboard').hidden=true;$('admin-member').hidden=true;$('admin-login').hidden=false;$('member-list').replaceChildren();$('payment-list').replaceChildren();$('admin-auth').reset();say('auth-result',message);}
$('admin-auth').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const button=e.currentTarget.querySelector('button');button.disabled=true;say('auth-result','Signing in…');try{const r=await api('/auth/v1/token?grant_type=password',{email:String(f.get('email')).trim(),password:String(f.get('password'))},false);token=r.access_token;const authorised=await api('/rest/v1/rpc/is_membership_admin',{});if(authorised!==true){signOut('This account is not approved to administer membership.');return;}if(!r.user?.id||!r.user?.email)throw Error('Missing identity');signedInUser={id:r.user.id,email:r.user.email};sessionEpoch++;$('admin-auth').reset();$('admin-login').hidden=true;$('admin-dashboard').hidden=false;await loadMembers();}catch{signOut('Sign-in failed. Check your authorised account details.');}finally{button.disabled=false;}});
async function loadMembers(){const request=++generation;say('admin-result','Loading registrations…');const q=new URLSearchParams({select:'id,email,full_name,role,province,hub,created_at,account_state,registration_paid,current_paid',order:'created_at.desc',limit:String(pageSize+1),offset:String(page*pageSize)});if(emailFilter)q.set('email','eq.'+emailFilter.toLowerCase());try{const data=await api('/rest/v1/membership_admin_overview?'+q);if(request!==generation)return;members=data.slice(0,pageSize);$('member-list').replaceChildren();for(const person of members){const row=document.createElement('tr');cell(row,person.full_name+' · '+person.email);cell(row,roles[person.role]||person.role);cell(row,person.province+(person.hub?' · '+person.hub:''));cell(row,fmtDate(person.created_at));cell(row,person.account_state==='removed'?'Removed':person.account_state==='suspended'?'Suspended':person.registration_paid&&person.current_paid?'Active':person.registration_paid?'Subscription due':'Pending payment');const control=cell(row,'');const b=document.createElement('button');b.className='button outline';b.type='button';b.textContent='Review';b.addEventListener('click',()=>showMember(person));control.append(b);$('member-list').append(row);}say('admin-result',members.length?'Showing '+members.length+' registration(s).':'No registrations found.');say('admin-page','Page '+(page+1));$('admin-prev').disabled=page===0;$('admin-next').disabled=data.length<=pageSize;}catch{if(request===generation)say('admin-result','Unable to retrieve registrations.');}}
async function showMember(person){selected=person;$('admin-member').hidden=false;say('selected-member',person.full_name+' · '+person.email);say('payment-result','');say('state-result','');$('member-state').elements.state.value=person.account_state||'open';$('record-payment').reset();$('record-payment').hidden=!['individual','thinking_champion'].includes(person.role);$('payment-list').replaceChildren();say('member-status','Loading payment records…');try{const q=new URLSearchParams({select:'payment_kind,reference,amount_cents,currency,paid_at,period_end,refunded_at',member_id:'eq.'+person.id,order:'paid_at.desc'});const list=await api('/rest/v1/membership_payments?'+q);if(!selected||selected.id!==person.id)return;const reg=list.some(p=>p.payment_kind==='registration'&&p.amount_cents===5000&&!p.refunded_at),active=person.account_state==='open'&&reg&&list.some(p=>p.payment_kind==='subscription'&&p.amount_cents===3000&&!p.refunded_at&&new Date(p.period_end)>new Date());say('member-status',person.account_state==='removed'?'Removed membership (history retained)':person.account_state==='suspended'?'Suspended':active?'Current paid member':reg?'Registration confirmed; no current paid subscription':'Payment not yet confirmed');for(const p of list){const row=document.createElement('tr');cell(row,p.payment_kind+(p.refunded_at?' (refunded)':''));cell(row,p.reference);cell(row,'R'+(p.amount_cents/100).toFixed(2));cell(row,fmtDate(p.paid_at));cell(row,fmtDate(p.period_end));$('payment-list').append(row);}if(!list.length){const row=document.createElement('tr');cell(row,'No verified payments recorded.').colSpan=5;$('payment-list').append(row);}}catch{say('member-status','Unable to retrieve payments.');}}
$('record-payment').addEventListener('submit',async e=>{e.preventDefault();if(!selected)return;const person=selected,f=new FormData(e.currentTarget),button=e.currentTarget.querySelector('button');button.disabled=true;try{const raw=String(f.get('paid_at'));const paid=new Date(raw+':00+02:00');if(isNaN(paid))throw Error('Invalid time');await api('/rest/v1/rpc/record_membership_payment',{p_member_id:person.id,p_reference:String(f.get('reference')).trim(),p_kind:String(f.get('kind')),p_paid_at:paid.toISOString(),p_checked:f.get('checked')==='on'});await loadMembers();await showMember(person);say('payment-result','Verified payment recorded. The public counter will reflect qualifying payments.');}catch{say('payment-result','Unable to record payment. Check the reference, payment date, and whether the reference is already recorded.');}finally{button.disabled=false;}});
$('admin-search').addEventListener('submit',e=>{e.preventDefault();emailFilter=String(new FormData(e.currentTarget).get('email')).trim();page=0;loadMembers();});
$('admin-clear').addEventListener('click',()=>{$('admin-search').reset();emailFilter='';page=0;loadMembers();});
$('admin-refresh').addEventListener('click',()=>{loadMembers();if(selected)showMember(selected);});
$('admin-prev').addEventListener('click',()=>{if(page>0){page--;loadMembers();}});
$('admin-next').addEventListener('click',()=>{page++;loadMembers();});
$('admin-signout').addEventListener('click',async()=>{try{await api('/auth/v1/logout',{});}catch{}finally{signOut();}});

$('admin-add').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),b=form.querySelector('button');b.disabled=true;try{const email=String(f.get('email')).trim();await api('/rest/v1/rpc/submit_membership',{p_full_name:String(f.get('full_name')).trim(),p_email:email,p_role:String(f.get('role')),p_province:String(f.get('province')),p_hub:String(f.get('hub')),p_consent:f.get('consent')==='on'});form.reset();emailFilter=email;page=0;await loadMembers();say('admin-add-result','Registration added or existing record found. Review the matching entry to record payments.');}catch{say('admin-add-result','Could not save registration.');}finally{b.disabled=false;}});
$('member-state').addEventListener('submit',async e=>{e.preventDefault();if(!selected)return;const person=selected,state=String(new FormData(e.currentTarget).get('state'));if(state==='removed'&&!window.confirm('Remove this member from the active register and growth count? Their payment history will be retained.'))return;const b=e.currentTarget.querySelector('button');b.disabled=true;try{await api('/rest/v1/rpc/set_member_state',{p_member_id:person.id,p_state:state});person.account_state=state;await loadMembers();await showMember(person);say('state-result','Membership status updated.');}catch{say('state-result','Unable to update status.');}finally{b.disabled=false;}});

/* Verify the old password against Supabase before letting the authenticated staff member update it.
   Passwords and tokens are kept in memory, never browser storage or the membership tables. */
async function endFreshSession(accessToken,scope){
  try{const r=await fetch(BASE+'/auth/v1/logout?scope='+scope,{
    method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+accessToken},
    cache:'no-store'
  });return r.ok;}catch{return false;}
}
$('admin-password').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!token||!signedInUser||$('admin-dashboard').hidden)return;
  const form=e.currentTarget, button=form.querySelector('button'), f=new FormData(form);
  const current=String(f.get('current_password')), next=String(f.get('new_password')), confirm=String(f.get('confirm_password'));
  const account={...signedInUser}, epoch=sessionEpoch;
  if(next!==confirm){say('password-result','The new passwords do not match.');return;}
  if(next===current){say('password-result','Choose a password different from your current password.');return;}
  if(next.length<12||new TextEncoder().encode(next).length>72){
    say('password-result','Use at least 12 characters and no more than 72 bytes.');return;
  }
  button.disabled=true;say('password-result','Verifying your current password…');
  let freshToken=null, changed=false, revocationOK=false;
  try{
    let verified;
    try{
      verified=await api('/auth/v1/token?grant_type=password',{email:account.email,password:current},false);
    }catch{
      if(epoch===sessionEpoch)say('password-result','Could not verify your current password. Check it and try again.');
      return;
    }
    freshToken=verified?.access_token;
    if(!freshToken||verified?.user?.id!==account.id||!token||epoch!==sessionEpoch)return;
    say('password-result','Updating your password…');
    const response=await fetch(BASE+'/auth/v1/user',{
      method:'PUT',
      headers:{apikey:KEY,Authorization:'Bearer '+freshToken,'Content-Type':'application/json'},
      body:JSON.stringify({password:next,current_password:current}),
      cache:'no-store'
    });
    if(!response.ok){
      if(epoch===sessionEpoch)say('password-result','Password could not be updated. Choose a strong, unique password and try again.');
      return;
    }
    changed=true;
    revocationOK=await endFreshSession(freshToken,'global');
    freshToken=null;
    signOut(revocationOK?'Password successfully changed. Sign in with your new password.':'Password successfully changed. Sign in with your new password.');
  }catch{
    if(!changed&&epoch===sessionEpoch)say('password-result','Could not complete the password change. Please try signing in again before retrying.');
  }finally{
    if(freshToken)await endFreshSession(freshToken,'local');
    form.reset();button.disabled=false;
    if(changed&&epoch===sessionEpoch)signOut('Password successfully changed. Sign in with your new password.');
  }
});
