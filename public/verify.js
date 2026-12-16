document.getElementById('b').addEventListener('click',async function(){
  var o=document.getElementById('out'),code=document.getElementById('c').value.trim();
  o.hidden=false;o.className='';o.textContent='בודק...';
  try{
    var r=await fetch('/api/claim-verify?code='+encodeURIComponent(code)),j=await r.json();
    if(j.error==='not-configured'){o.className='bad';o.textContent='השרת עוד לא הוגדר (חסר CLAIM_SECRET).';return}
    if(!j.valid){o.className='bad';o.textContent='הקוד לא תקין. לא נוצר באתר, או שונה.';return}
    var d=new Date(j.issuedAt).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'});
    o.className='ok';o.textContent='קוד תקין. שם: '+j.name+' | נקודות: '+j.balance+' | נוצר: '+d+' (לפני '+j.ageHours+' שעות)';
  }catch(e){o.className='bad';o.textContent='שגיאת רשת'}
});
