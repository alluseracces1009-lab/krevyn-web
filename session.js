'use strict';
// Only a verified session can opt in. No password or TOTP secret is stored.
const sessionKey='krevyn.verified.v1';
let renewTimer,sessionId='',cutoff=0;
function stopSession(leaving){
 clearTimeout(renewTimer);
 try{if(!leaving&&sessionId&&JSON.parse(localStorage.getItem(sessionKey))?.id===sessionId)localStorage.removeItem(sessionKey)}catch{}
 sessionId='';cutoff=0
}
function schedule(auth){
 clearTimeout(renewTimer);
 const delay=Math.min(cutoff-Date.now(),Math.max(15000,(auth.expires_in-90)*1000));
 renewTimer=setTimeout(()=>renew(false),Math.max(0,delay))
}
function rememberVerified(auth){
 if(!$('remember').checked||!auth.refresh_token)return;
 try{
  sessionId=crypto.randomUUID();cutoff=Date.now()+86400000;
  localStorage.setItem(sessionKey,JSON.stringify({id:sessionId,refresh:auth.refresh_token,until:cutoff}));
  schedule(auth)
 }catch{stopSession(false)}
}
async function renew(initial){
 try{
  const refresh=async()=>{
   const item=JSON.parse(localStorage.getItem(sessionKey));
   if(!item||item.id!==sessionId||item.until<=Date.now())throw Error('expired');
   const result=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:item.refresh});
   if(!result.refresh_token||JSON.parse(localStorage.getItem(sessionKey))?.id!==sessionId)throw Error('expired');
   const part=result.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
   if(JSON.parse(atob(part)).aal!=='aal2')throw Error('verification required');
   localStorage.setItem(sessionKey,JSON.stringify({...item,refresh:result.refresh_token}));
   useToken(result);schedule(result);refreshChannel()
  };
  if(navigator.locks)await navigator.locks.request(sessionKey,refresh);else await refresh();
  if(initial){
   [me]=await rest('krevyn_members?select=user_id,display_name');
   if(!me)throw Error('No membership');
   await openDesk()
  }
 }catch{clearSession('Sign in again to verify your session.')}
}
window.addEventListener('storage',e=>{
 if(sessionId&&e.key===sessionKey&&(!e.newValue||JSON.parse(e.newValue).id!==sessionId))clearSession('Session changed. Please sign in again.')
});
async function begin(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(sessionKey))}catch{}
 if(saved&&!location.search&&!location.hash){
  sessionId=saved.id;cutoff=saved.until;
  $('login').hidden=true;$('alert').textContent='Restoring verified session…';
  await renew(true);if(me)$('alert').textContent=''
 }
 await googleLogin()
}
begin().catch(()=>{$('alert').textContent='Please sign in again from the same browser.'});
