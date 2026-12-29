// Fotoğraf: sahneyi düğmeler olmadan resme çevirir, telefonda paylaşım menüsünü açar, bilgisayarda indirir.
{
const btn=document.getElementById('photo'),cv=document.getElementById('c');
if(!window.kar)btn.hidden=true;
const flash=document.body.appendChild(document.createElement('div'));flash.id='flash';
btn.onclick=()=>{
  kar.draw(); // toBlob aynı adımda çağrılmalı, yoksa resim boş çıkar
  cv.toBlob(async blob=>{
    if(!blob)return;
    flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on');
    const file=new File([blob],'kardan-adam.jpg',{type:'image/jpeg'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],text:'Hadi kar oynayalım '+location.href});return}catch(e){if(e.name=='AbortError')return}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  },'image/jpeg',.92);
};
}
