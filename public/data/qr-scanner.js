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
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Zamknij';
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    dialog.append(title,video,status,cancel);document.body.append(dialog);
    let stream,timer,closed=false,stopped=false;
    const stopTracks=s=>{if(s)s.getTracks().forEach(t=>t.stop())};
    function stop(){stopped=true;clearTimeout(timer);stopTracks(stream);stream=null;video.srcObject=null;video.hidden=true;}
    function close(){
      if(closed)return;closed=true;stop();activeClose=null;
      document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',close);
      if(dialog.open&&dialog.close)dialog.close();dialog.remove();
      if(opener.isConnected)opener.focus({preventScroll:true});
    }
    function visibility(){if(document.hidden)close()}
    activeClose=close;cancel.onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('close',close);
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',close);
    function failure(message){if(!closed){stop();status.textContent=message}}
    if(typeof dialog.showModal!=='function'){
      close();onCode(null);return;
    }
    dialog.showModal();cancel.focus();
    async function start(){
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!ctx){failure('Aparat jest niedostępny. Zamknij okno i wklej link z kodu QR.');return}
      try{
        const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
        if(closed||stopped){stopTracks(s);return}
        stream=s;video.srcObject=s;video.hidden=false;
        await video.play();if(closed||stopped)return;
        const decode=await decoder();if(closed||stopped)return;
        status.textContent='Skieruj aparat na kod QR wyświetlony na telewizorze.';
        let lastInvalid='';
        function scan(){
          if(closed||stopped)return;
          try{
            if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
              const scale=Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
              const w=Math.max(1,Math.round(video.videoWidth*scale)),h=Math.max(1,Math.round(video.videoHeight*scale));
              if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
              ctx.drawImage(video,0,0,w,h);
              const result=decode(ctx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'attemptBoth'});
              if(result){
                const code=parseCode(result.data);
                if(code){close();onCode(code);return}
                if(result.data!==lastInvalid){lastInvalid=result.data;status.textContent='To nie jest kod sesji tej aplikacji. Zeskanuj kod QR z telewizora.'}
              }
            }
          }catch(e){failure('Nie udało się odczytać obrazu. Zamknij okno i wklej link z kodu QR.');return}
          timer=setTimeout(scan,150);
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
