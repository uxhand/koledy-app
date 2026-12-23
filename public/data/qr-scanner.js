/* QR recognition runs locally. Vendored jsQR 1.4.0 (Apache-2.0) is loaded only when scanning. */
(function(){
  let decoderPromise,activeClose;
  function decoder(){
    if(window.jsQR)return Promise.resolve(window.jsQR);
    if(!decoderPromise){
      decoderPromise=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='/vendor/jsQR-1.4.0.min.js';
        script.onload=()=>window.jsQR?resolve(window.jsQR):reject(Error('Decoder unavailable'));
        script.onerror=()=>{script.remove();reject(Error('Decoder unavailable'))};
        document.head.append(script);
      }).catch(e=>{decoderPromise=null;throw e});
    }
    return decoderPromise;
  }
  window.openQrScanner=function(opener,parseCode,onCode){
    if(activeClose)return;
    const dialog=document.createElement('dialog');dialog.className='qr-scanner';dialog.setAttribute('aria-labelledby','qrScannerTitle');
    const title=document.createElement('h2');title.id='qrScannerTitle';title.textContent='Zeskanuj kod QR';
    const video=document.createElement('video');video.autoplay=true;video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.hidden=true;
    const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.textContent='Uruchamianie aparatu…';
    const photo=document.createElement('button');photo.type='button';photo.className='qr-photo';photo.textContent='Zrób zdjęcie kodu QR';
    const file=document.createElement('input');file.type='file';file.accept='image/*';file.setAttribute('capture','environment');file.hidden=true;
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Zamknij';
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    dialog.append(title,video,status,photo,file,cancel);document.body.append(dialog);
    let stream,timer,closed=false,stopped=false,choosingPhoto=false;
    const stopTracks=s=>{if(s)s.getTracks().forEach(t=>t.stop())};
    function stop(){stopped=true;clearTimeout(timer);stopTracks(stream);stream=null;video.srcObject=null;video.hidden=true;}
    function close(){
      if(closed)return;closed=true;stop();activeClose=null;
      document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',close);
      if(dialog.open&&dialog.close)dialog.close();dialog.remove();
      if(opener.isConnected)opener.focus({preventScroll:true});
    }
    function visibility(){if(document.hidden&&!choosingPhoto)close()}
    activeClose=close;cancel.onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('close',close);
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',close);
    function failure(message){if(!closed){stop();status.textContent=message}}
    // Use detail from the camera rather than shrinking the entire image. A TV
    // QR can occupy just a small region of a high-resolution frame.
    function readFrame(source,sw,sh,decode,maxSize,crop){
      const size=crop?Math.min(sw,sh):0;
      const rw=crop?size:sw,rh=crop?size:sh,x=crop?Math.round((sw-rw)/2):0,y=crop?Math.round((sh-rh)/2):0;
      const scale=Math.min(1,maxSize/Math.max(rw,rh));
      const w=Math.max(1,Math.round(rw*scale)),h=Math.max(1,Math.round(rh*scale));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      ctx.drawImage(source,x,y,rw,rh,0,0,w,h);
      return decode(ctx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});
    }
    function accept(result){
      if(!result)return false;
      const code=parseCode(result.data);
      if(code){close();onCode(code);return true}
      status.textContent='To nie jest kod sesji tej aplikacji. Zeskanuj kod QR z telewizora.';
      return false;
    }
    // Local, system camera / still photo fallback for WebKit live-camera
    // focus and resolution problems; no image leaves the device.
    photo.onclick=()=>{choosingPhoto=true;stop();file.value='';file.click()};
    file.addEventListener('cancel',()=>{choosingPhoto=false;status.textContent='Nie rozpoznano kodu QR. Zrób zdjęcie ponownie lub wklej link z aparatu.'});
    file.onchange=async()=>{
      choosingPhoto=false;
      if(closed||!file.files||!file.files[0])return;
      status.textContent='Odczytywanie zdjęcia…';
      try{
        const selected=file.files[0];
        if(selected.size>30*1024*1024||!ctx)throw Error('Image too large');
        const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(selected)});
        const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src});
        const decode=await decoder();if(closed)return;
        const w=image.naturalWidth,h=image.naturalHeight;
        if(accept(readFrame(image,w,h,decode,1600,true))||accept(readFrame(image,w,h,decode,1600,false)))return;
        if(!closed)status.textContent='Nie rozpoznano kodu QR. Zrób zdjęcie ponownie lub wklej link z aparatu.';
      }catch(e){if(!closed)status.textContent='Nie rozpoznano kodu QR. Zrób zdjęcie ponownie lub wklej link z aparatu.'}
      finally{file.value=''}
    };
    if(typeof dialog.showModal!=='function'){
      close();onCode(null);return;
    }
    dialog.showModal();cancel.focus();
    async function start(){
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!ctx){failure('Aparat jest niedostępny. Zamknij okno i wklej link z kodu QR.');return}
      try{
        const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
        if(closed||stopped){stopTracks(s);return}
        stream=s;video.srcObject=s;video.hidden=false;
        await video.play();if(closed||stopped)return;
        const decode=await decoder();if(closed||stopped)return;
        status.textContent='Skieruj aparat na kod QR wyświetlony na telewizorze.';
        let frame=0;
        function scan(){
          if(closed||stopped)return;
          try{
            if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
              // Alternate full frame and centered native-detail region. Decode
              // only standard dark-on-light QR to reduce CPU usage on iPhone.
              const crop=(frame++%2===0);
              if(accept(readFrame(video,video.videoWidth,video.videoHeight,decode,1280,crop)))return;
            }
          }catch(e){failure('Nie udało się odczytać obrazu. Zamknij okno i wklej link z kodu QR.');return}
          timer=setTimeout(scan,220);
        }
        scan();
      }catch(e){
        if(closed||stopped)return;
        failure(e&&['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e.name)?'Brak dostępu do aparatu. Zezwól na dostęp w ustawieniach lub wklej link z kodu QR.':'Nie udało się uruchomić skanera. Zamknij okno i wklej link z kodu QR.');
      }
    }
    start();
  };
})();
