/* Automatic audio-only WebRTC link. STUN discovers direct network paths;
   an optional authenticated TURN relay is used if a direct path is unavailable.
   No microphone, camera or recorded audio uploads.
   Keep the phone's local output until the TV confirms play.
   ES5 syntax is intentional: legacy TV browsers must still render the lyrics. */
(function(root){
  "use strict";
  var mix=null;
  var endpoint="/api/ably-token?action=audio-signal";
  // Different networks allow different STUN ports. Prefer the standard
  // direct ICE path, but add an optional server-issued TURN relay.
  function directServers(){return [
    {urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},
    {urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.cloudflare.com:443"}
  ]}
  function iceOptions(ticket,id){
    return signal("POST",ticket,id,"ice").then(function(d){
      var all=directServers();
      if(d&&Array.isArray(d.iceServers))d.iceServers.forEach(function(s){
        if(!s||typeof s.username!=="string"||typeof s.credential!=="string")return;
        var urls=(Array.isArray(s.urls)?s.urls:[s.urls]).filter(function(u){return typeof u==="string"&&/^turns?:turn\.cloudflare\.com:(?:80|443|3478|5349)\?transport=(?:tcp|udp)$/.test(u)});
        if(urls.length)all.push({urls:urls,username:s.username,credential:s.credential});
      });
      return all;
    },directServers);
  }
  function peer(servers){return new root.RTCPeerConnection({iceServers:servers,iceTransportPolicy:"all"})}
  function diagnostic(code){var e=Error(code);e.castCode=code;return e}
  var errorMessages={
    unsupported:"Telewizor nie obsługuje przesyłania dźwięku.",
    "no-ice":"Nie znaleziono ścieżki sieciowej (ICE).",
    "ice-failed":"Nie udało się połączyć urządzeń w sieci (ICE). Sprawdź wspólne Wi-Fi i VPN; spróbuj ponownie.",
    "offer-error":"TV nie odebrał oferty połączenia.",
    "answer-error":"Nie udało się uzgodnić formatu audio z TV.",
    "signal-error":"Nie udało się wymienić danych połączenia z TV.",
    blocked:"TV zablokował odtwarzanie dźwięku.",
    timeout:"TV nie potwierdził odtwarzania na czas.",
    failed:"Nie udało się uruchomić dźwięku na TV."
  };
  function errorText(code){return (errorMessages[code]||errorMessages.failed)+" Dźwięk pozostaje w telefonie."}
  function getMix(context){
    if(mix&&mix.context===context)return mix;
    var master=context.createGain(),local=context.createGain(),output=master;
    // The metronome, instruments and reverb share a single 56% gain boost (+30% relative to the prior 1.2 setting).
    // A fast peak limiter catches louder sums without changing track balances.
    if(typeof context.createDynamicsCompressor==="function"){
      try{
        var limiter=context.createDynamicsCompressor();
        limiter.threshold.value=-2;limiter.knee.value=0;limiter.ratio.value=20;
        limiter.attack.value=.001;limiter.release.value=.12;
        output.connect(limiter);output=limiter;
      }catch(e){}
    }
    // Transparent below 90% of full scale; a smooth safety ceiling catches
    // exceptional transients that pass the compressor, including stereo sums.
    if(typeof context.createWaveShaper==="function"){
      try{
        var ceiling=context.createWaveShaper(),curve=new Float32Array(4097);
        for(var i=0;i<curve.length;i++){
          var x=2*i/(curve.length-1)-1,a=Math.abs(x),z=Math.max(0,(a-.9)/.1);
          curve[i]=(x<0?-1:1)*(a<=.9?a:.9+.1*(z-z*z/2));
        }
        ceiling.curve=curve;ceiling.oversample="none";
        output.connect(ceiling);output=ceiling;
      }catch(e){}
    }
    // If an old browser lacks both protection nodes, keep its original level.
    master.gain.value=output===master?1:1.56;
    output.connect(local);local.connect(context.destination);
    mix={context:context,master:master,output:output,local:local};
    return mix;
  }
  function route(context,node){node.connect(getMix(context).master)}
  function support(){
    return typeof root.RTCPeerConnection==="function"&&typeof root.Promise==="function"&&root.isSecureContext!==false;
  }
  function request(method,ticket,id,type,sdp,reason,cb){
    var xhr=new XMLHttpRequest(),done=false;
    function finish(err,data){if(done)return;done=true;cb(err,data)}
    var url=endpoint+(method==="GET"?"&ticket="+encodeURIComponent(ticket)+"&id="+encodeURIComponent(id):"");
    xhr.open(method,url,true);xhr.timeout=6000;
    xhr.onload=function(){try{if(xhr.status!==200)throw Error("HTTP "+xhr.status);finish(null,JSON.parse(xhr.responseText))}catch(e){finish(e)}};
    xhr.onerror=xhr.ontimeout=function(){finish(Error("Connection unavailable"))};
    if(method==="POST"){xhr.setRequestHeader("Content-Type","application/json");xhr.send(JSON.stringify({ticket:ticket,id:id,type:type,sdp:sdp,reason:reason}))}
    else xhr.send();
  }
  function signal(method,ticket,id,type,sdp,reason){
    return new root.Promise(function(resolve,reject){
      request(method,ticket,id,type,sdp,reason,function(e,d){if(e)reject(e);else resolve(d)});
    });
  }
  function randomId(){
    var bytes=new Uint8Array(16),id="";root.crypto.getRandomValues(bytes);
    for(var i=0;i<bytes.length;i++)id+=("0"+bytes[i].toString(16)).slice(-2);
    return id;
  }
  function gather(pc){
    return new root.Promise(function(resolve,reject){
      var timeout=setTimeout(finish,14000);
      function cleanup(){clearTimeout(timeout);pc.removeEventListener("icegatheringstatechange",change)}
      function finish(){
        cleanup();
        var sdp=pc.localDescription&&pc.localDescription.sdp;
        // A slow/unreachable STUN server must not discard already collected
        // LAN candidates. Conversely, never send a candidate-free SDP.
        if(sdp&&/^a=candidate:/m.test(sdp))resolve(sdp);else reject(diagnostic("no-ice"));
      }
      function change(){if(pc.iceGatheringState==="complete")finish()}
      pc.addEventListener("icegatheringstatechange",change);change();
    });
  }
  function linked(pc){return pc.connectionState==="connected"||pc.iceConnectionState==="connected"||pc.iceConnectionState==="completed"}
  function failed(pc){return pc.connectionState==="failed"||pc.connectionState==="closed"||pc.iceConnectionState==="failed"||pc.iceConnectionState==="closed"}
  function disconnected(pc){return pc.connectionState==="disconnected"||pc.iceConnectionState==="disconnected"}
  function watch(pc,callback){pc.onconnectionstatechange=pc.oniceconnectionstatechange=callback}
  function createSender(options){
    var attempt=null,requestId="",state="idle",message="";
    function paint(next,msg){state=next;message=msg||"";options.onState(state,message)}
    function setRequest(value){if(requestId===value)return;requestId=value;options.onRequest(value)}
    function restore(a){
      if(!a)return;
      clearTimeout(a.poll);clearTimeout(a.deadline);clearTimeout(a.disconnect);
      if(a.mix){a.mix.local.gain.value=1;if(a.destination){try{a.mix.output.disconnect(a.destination)}catch(e){}}}
      if(a.silence){try{a.silence.stop();a.silence.disconnect()}catch(e){}}
      if(a.destination){a.destination.stream.getTracks().forEach(function(t){t.stop()})}
      if(a.pc){watch(a.pc,null);try{a.pc.close()}catch(e){}}
    }
    function stop(msg){
      var a=attempt;attempt=null;restore(a);setRequest("");paint(msg?"error":"idle",msg||"");
    }
    function fail(a,msg){if(attempt===a)stop(msg||"Nie udało się połączyć dźwięku z TV. Dźwięk pozostaje w telefonie.")}
    function confirm(a){
      if(attempt!==a||!a.ready||!a.answer||!linked(a.pc)||a.active)return;
      a.active=true;clearTimeout(a.deadline);clearTimeout(a.poll);
      a.mix.local.gain.value=0;
      paint("active","Dźwięk odtwarzany na TV");
    }
    function check(a){
      if(attempt!==a||a.active)return;
      signal("GET",a.ticket,a.id).then(function(d){
        if(attempt!==a)return;
        if(d.status==="error"){fail(a,errorText(d.reason));return}
        a.ready=d.status==="ready";a.signalFailures=0;
        var apply=d.answer&&!a.answer?a.pc.setRemoteDescription({type:"answer",sdp:d.answer}).then(function(){a.answer=true},function(){throw diagnostic("answer-error")}):root.Promise.resolve();
        return apply.then(function(){
          if(attempt!==a)return;
          if(!a.active){
            var hint=d.progress==="autoplay"?"TV blokuje automatyczne odtwarzanie. Kliknij „Odtwórz dźwięk” na TV.":linked(a.pc)?"Połączenie zestawione. Czekam na odtwarzanie na TV…":d.answer||d.progress==="connecting"?"TV potwierdził. Łączenie urządzeń…":"Automatyczne łączenie dźwięku z TV…";
            if(hint!==message)paint("pending",hint);
          }
          confirm(a);if(!a.active)a.poll=setTimeout(function(){check(a)},1000);
        });
      }).catch(function(e){if(attempt===a&&!a.active){if(e&&e.castCode){fail(a,errorText(e.castCode));return}if(++a.signalFailures>=4){fail(a,errorText("signal-error"));return}a.poll=setTimeout(function(){check(a)},1500)}});
    }
    function start(){
      if(attempt){stop();return}
      if(!support()||!root.crypto||!root.crypto.getRandomValues){paint("error","Ta przeglądarka nie obsługuje przesyłania dźwięku.");return}
      var context,ticket=options.getTicket();
      try{context=options.getContext();if(!ticket||!context||typeof context.createMediaStreamDestination!=="function")throw Error("Unsupported");context.resume().catch(function(){})}
      catch(e){paint("error","Nie można uruchomić przesyłania dźwięku na tym urządzeniu.");return}
      var a={id:randomId(),ticket:ticket,signalFailures:0};attempt=a;paint("pending","Wyszukiwanie połączenia z telewizorem…");
      try{
        a.mix=getMix(context);a.destination=context.createMediaStreamDestination();a.mix.output.connect(a.destination);
        // Keep the stream live even before Start is pressed. This source is
        // exactly zero and feeds only the stream, never the phone speakers.
        if(typeof context.createConstantSource==="function"){
          a.silence=context.createConstantSource();a.silence.offset.value=0;a.silence.connect(a.destination);a.silence.start();
        }
        iceOptions(a.ticket,a.id).then(function(servers){
        if(attempt!==a)return;
        a.pc=peer(servers);
        a.destination.stream.getAudioTracks().forEach(function(track){a.pc.addTrack(track,a.destination.stream)});
        watch(a.pc,function(){
          if(attempt!==a)return;
          if(failed(a.pc)){fail(a,errorText("ice-failed"));return}
          if(disconnected(a.pc)){if(!a.disconnect)a.disconnect=setTimeout(function(){a.disconnect=null;if(attempt===a&&disconnected(a.pc))fail(a,"Utracono połączenie z TV. Dźwięk wrócił do telefonu.")},2500)}
          else{clearTimeout(a.disconnect);a.disconnect=null;confirm(a)}
        });
        a.deadline=setTimeout(function(){fail(a,errorText(a.answer&&!linked(a.pc)?"ice-failed":"timeout"))},78000);
        a.pc.createOffer().then(function(offer){if(attempt!==a)throw Error("Cancelled");return a.pc.setLocalDescription(offer)})
          .then(function(){return gather(a.pc)}).then(function(sdp){if(attempt!==a)throw Error("Cancelled");return signal("POST",a.ticket,a.id,"offer",sdp).catch(function(){throw diagnostic("signal-error")})})
          .then(function(){if(attempt!==a)return;setRequest(a.id);paint("pending","Automatyczne łączenie dźwięku z TV…");check(a)})
          .catch(function(e){fail(a,errorText(e&&e.castCode||"offer-error"))});
        }).catch(function(e){fail(a,errorText(e&&e.castCode||"offer-error"))});
      }catch(e){fail(a)}
    }
    return {start:start,stop:stop,requestId:function(){return requestId},state:function(){return state},message:function(){return message}};
  }
  function createReceiver(options){
    var currentId="",attempt=null,button=options.button,audio=options.audio;
    function show(text,disabled){button.textContent=text;button.disabled=!!disabled;button.style.display="block"}
    function hide(){button.style.display="none";button.disabled=false}
    function dispose(){
      var a=attempt;attempt=null;
      if(a){clearTimeout(a.deadline);clearTimeout(a.disconnect);clearTimeout(a.retry);if(a.pc){watch(a.pc,null);try{a.pc.close()}catch(e){}}}
      try{audio.pause();audio.srcObject=null}catch(e){}
      hide();
    }
    function report(id,reason){request("POST",options.ticket,id,"error",null,reason,function(){})}
    function fail(a,reason){
      if(attempt!==a)return;
      var id=a.id;dispose();show(errorMessages[reason]||errorMessages.failed,true);report(id,reason);
    }
    function ready(a){
      if(attempt!==a||a.reported||a.reporting||!a.answerSent||!a.playing||!linked(a.pc))return;
      a.reporting=true;
      signal("POST",options.ticket,a.id,"ready").then(function(){
        if(attempt!==a)return;
        a.reported=true;a.reporting=false;clearTimeout(a.deadline);hide();
      }).catch(function(){if(attempt===a){a.reporting=false;a.retry=setTimeout(function(){ready(a)},1200)}});
    }
    function progress(a,stage){
      if(attempt!==a||a.stage===stage)return;
      a.stage=stage;request("POST",options.ticket,a.id,"progress",null,stage,function(){});
    }
    function play(a){
      if(attempt!==a||!audio.srcObject||!linked(a.pc))return;
      function blocked(){
        if(attempt!==a)return;
        if(a.playing&&!audio.paused)return;
        a.playing=false;show("Odtwórz dźwięk",false);progress(a,"autoplay");
        try{button.focus()}catch(e){}
      }
      try{
        audio.muted=false;audio.volume=1;
        var p=audio.play();
        if(p&&typeof p.then==="function")p.then(function(){
          // Firefox may resolve play() without a new playing event if the
          // stream was already started by a previous user gesture.
          if(attempt===a&&!audio.paused){a.playing=true;ready(a)}
        },blocked);
      }catch(e){blocked()}
    }
    function tryPlay(a){
      if(attempt!==a||a.triedPlay||!a.answerSent||!audio.srcObject||!linked(a.pc))return;
      a.triedPlay=true;show("Odtwórz dźwięk",false);
      play(a);
    }
    audio.addEventListener("playing",function(){if(attempt){attempt.playing=true;ready(attempt)}});
    audio.addEventListener("pause",function(){if(attempt){attempt.playing=false;if(attempt.reported)fail(attempt,"blocked")}});
    function connect(a){
      show("Łączenie dźwięku…",true);progress(a,"connecting");
      a.deadline=setTimeout(function(){fail(a,a.pc&&linked(a.pc)?"blocked":"ice-failed")},67000);
      try{
        iceOptions(options.ticket,a.id).then(function(servers){
        if(attempt!==a)return;
        a.pc=peer(servers);
        a.pc.ontrack=function(event){
          if(attempt!==a||event.track.kind!=="audio")return;
          audio.srcObject=event.streams&&event.streams[0]?event.streams[0]:new root.MediaStream([event.track]);
          tryPlay(a);
        };
        watch(a.pc,function(){
          if(attempt!==a)return;
          if(failed(a.pc)){fail(a,"ice-failed");return}
          if(disconnected(a.pc)){if(!a.disconnect)a.disconnect=setTimeout(function(){a.disconnect=null;if(attempt===a&&disconnected(a.pc))fail(a,"ice-failed")},2500)}
          else{clearTimeout(a.disconnect);a.disconnect=null;tryPlay(a);ready(a)}
        });
        signal("GET",options.ticket,a.id).then(function(d){
          if(attempt!==a||!d.offer)throw diagnostic("offer-error");
          return a.pc.setRemoteDescription({type:"offer",sdp:d.offer})
        },function(){throw diagnostic("signal-error")}).then(function(){return a.pc.createAnswer()}).then(function(answer){return a.pc.setLocalDescription(answer)})
          .then(function(){return gather(a.pc)}).then(function(sdp){if(attempt!==a)throw Error("Cancelled");return signal("POST",options.ticket,a.id,"answer",sdp).catch(function(){throw diagnostic("signal-error")})})
          .then(function(){if(attempt===a){a.answerSent=true;tryPlay(a);ready(a)}}).catch(function(e){fail(a,e&&e.castCode||"answer-error")});
        }).catch(function(e){fail(a,e&&e.castCode||"answer-error")});
      }catch(e){fail(a,"failed")}
    }
    button.onclick=function(){var a=attempt;if(!a||button.disabled)return;play(a)};
    function observe(id){
      id=typeof id==="string"&&/^[a-f0-9]{32}$/.test(id)?id:"";
      if(id===currentId)return;
      dispose();currentId=id;if(!id)return;
      if(!support()||!("srcObject" in audio)){show("TV nie obsługuje przesyłania dźwięku",true);report(id,"unsupported");return}
      // The signed TV session starts negotiation automatically. Only a browser
      // autoplay restriction should require a press on the TV.
      attempt={id:id};connect(attempt);
    }
    return {observe:observe,stop:function(){currentId="";dispose()}};
  }
  root.AudioCast={route:route,createSender:createSender,createReceiver:createReceiver};
})(window);
