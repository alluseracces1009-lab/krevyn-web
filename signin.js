'use strict';
let factorId='',starter=false,qrURL='';
function resetFactor(){
 factorId='';starter=false;
 if(qrURL)URL.revokeObjectURL(qrURL);
 qrURL='';$('verify').hidden=true;$('enroll').hidden=true;
 $('manual').textContent='';$('qr').removeAttribute('src');$('otp').value='';
}
function useToken(auth){
 if(!auth.access_token||!auth.expires_in)throw Error('Please sign in again.');
 token=auth.access_token;
 clearTimeout(expires);
 expires=setTimeout(()=>clearSession('Session ended. Please sign in again.'),auth.expires_in*1000);
}
async function startVerification(auth){
 try{
  useToken(auth);
  [me]=await rest('krevyn_members?select=user_id,display_name');
  if(!me)throw Error('This account does not have team access.');
  const user=await request('/auth/v1/user');
  starter=!!user.user_metadata?.starter;
  const existing=(user.factors||[]).find(f=>f.factor_type==='totp'&&f.status==='verified');
  if(existing)factorId=existing.id;
  else{
   const setup=await request('/auth/v1/factors','POST',{factor_type:'totp',issuer:'Krevyn',friendly_name:'Krevyn '+Date.now()});
   factorId=setup.id;
   $('manual').textContent=setup.totp.secret;
   qrURL=URL.createObjectURL(new Blob([setup.totp.qr_code],{type:'image/svg+xml'}));
   $('qr').src=qrURL;$('enroll').hidden=false;
  }
  $('verifyTitle').textContent=existing?'Enter your code':'Set up verification';
  $('login').hidden=true;$('verify').hidden=false;$('otp').focus();
 }catch(e){await logout().catch(()=>{});throw e}
}
$('back').onclick=()=>logout().catch(()=>clearSession());
$('verify').onsubmit=e=>{
 e.preventDefault();
 task(e.submitter,async()=>{
  const path='/auth/v1/factors/'+encodeURIComponent(factorId);
  const code=$('otp').value;$('otp').value='';
  const challenge=await request(path+'/challenge','POST',{});
  const auth=await request(path+'/verify','POST',{challenge_id:challenge.id,code});
  useToken(auth);
  const change=starter;resetFactor();view='Briefing';
  if(change){passwordScreen();return}
  try{rememberVerified(auth);await openDesk()}catch(e){await logout().catch(()=>{});throw e}
 })
};
const verifierKey='krevyn-pkce';
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
$('google').onclick=()=>task($('google'),async()=>{
 const verifier=b64(crypto.getRandomValues(new Uint8Array(48)));
 const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 sessionStorage.setItem(verifierKey,verifier);
 sessionStorage.setItem('krevyn-remember',String($('remember').checked));
 const params=new URLSearchParams({provider:'google',redirect_to:location.origin+'/',code_challenge:challenge,code_challenge_method:'s256',prompt:'select_account'});
 location.assign(originURL+'/auth/v1/authorize?'+params);
});
async function googleLogin(){
 const params=new URLSearchParams(location.search);
 const code=params.get('code');
 if(code||params.has('error')||location.hash.includes('error=')){
  $('remember').checked=sessionStorage.getItem('krevyn-remember')==='true';
  sessionStorage.removeItem('krevyn-remember');
  history.replaceState(null,'',location.pathname);
  const verifier=sessionStorage.getItem(verifierKey);
  sessionStorage.removeItem(verifierKey);
  if(!code||!verifier){$('alert').textContent='Google sign-in was interrupted. Please try again.'}
  else await task($('login').querySelector('.primary'),async()=>{
   const auth=await request('/auth/v1/token?grant_type=pkce','POST',{auth_code:code,code_verifier:verifier});
   await startVerification(auth);
  });
 }
 try{
  const settings=await request('/auth/v1/settings');
  $('google').disabled=!settings.external.google;
 }catch{$('google').disabled=true}
 if($('google').disabled)$('google').textContent='Google sign-in unavailable';
}
