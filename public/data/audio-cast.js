/* Optional audio-only, local-network WebRTC link. No microphone, camera, TURN,
   or audio uploads. Keep the phone's local output until the TV confirms play.
   ES5 syntax is intentional: legacy TV browsers must still render the lyrics. */
(function(root){
  "use strict";
  var mix=null;
  var endpoint="/api/ably-token?action=audio-signal";
  function getMix(context){
    if(mix&&mix.context===context)return mix;
    var master=context.createGain(),local=context.createGain();
    master.connect(local);local.connect(context.destination);
    mix={context:context,master:master,local:local};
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
      if(pc.iceGatheringState==="complete"){resolve(pc.localDescription.sdp);return}
      var timeout=setTimeout(function(){cleanup();reject(Error("ICE gathering timed out"))},6500);
      function cleanup(){clearTimeout(timeout);pc.removeEventListener("icegatheringstatechange",change)}
      function change(){if(pc.iceGatheringState==="complete"){cleanup();resolve(pc.localDescription.sdp)}}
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
      if(a.mix){a.mix.local.gain.value=1;if(a.destination){try{a.mix.master.disconnect(a.destination)}catch(e){}}}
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
        if(d.status==="error"){fail(a,d.reason==="unsupported"?"Telewizor nie obsługuje przesyłania dźwięku. Dźwięk pozostaje w telefonie.":"Nie udało się uruchomić dźwięku na TV. Dźwięk pozostaje w telefonie.");return}
        a.ready=d.status==="ready";
        var apply=d.answer&&!a.answer?a.pc.setRemoteDescription({type:"answer",sdp:d.answer}).then(function(){a.answer=true}):root.Promise.resolve();
        return apply.then(function(){if(attempt!==a)return;confirm(a);if(!a.active)a.poll=setTimeout(function(){check(a)},1000)});
      }).catch(function(){if(attempt===a&&!a.active)a.poll=setTimeout(function(){check(a)},1500)});
    }
    function start(){
      if(attempt){stop();return}
      if(!support()||!root.crypto||!root.crypto.getRandomValues){paint("error","Ta przeglądarka nie obsługuje przesyłania dźwięku.");return}
      var context,ticket=options.getTicket();
      try{context=options.getContext();if(!ticket||!context||typeof context.createMediaStreamDestination!=="function")throw Error("Unsupported");context.resume().catch(function(){})}
      catch(e){paint("error","Nie można uruchomić przesyłania dźwięku na tym urządzeniu.");return}
      var a={id:randomId(),ticket:ticket};attempt=a;paint("pending","Łączenie z telewizorem…");
      try{
        a.mix=getMix(context);a.destination=context.createMediaStreamDestination();a.mix.master.connect(a.destination);
        a.pc=new root.RTCPeerConnection({iceServers:[]});
        a.destination.stream.getAudioTracks().forEach(function(track){a.pc.addTrack(track,a.destination.stream)});
        watch(a.pc,function(){
          if(attempt!==a)return;
          if(failed(a.pc)){fail(a);return}
          if(disconnected(a.pc)){if(!a.disconnect)a.disconnect=setTimeout(function(){a.disconnect=null;if(attempt===a&&disconnected(a.pc))fail(a,"Utracono połączenie z TV. Dźwięk wrócił do telefonu.")},2500)}
          else{clearTimeout(a.disconnect);a.disconnect=null;confirm(a)}
        });
        a.deadline=setTimeout(function(){fail(a,"TV nie potwierdził odtwarzania. Dźwięk pozostaje w telefonie.")},55000);
        a.pc.createOffer().then(function(offer){if(attempt!==a)throw Error("Cancelled");return a.pc.setLocalDescription(offer)})
          .then(function(){return gather(a.pc)}).then(function(sdp){if(attempt!==a)throw Error("Cancelled");return signal("POST",a.ticket,a.id,"offer",sdp)})
          .then(function(){if(attempt!==a)return;setRequest(a.id);paint("pending","Potwierdź odtwarzanie przyciskiem na ekranie TV.");check(a)})
          .catch(function(){fail(a)});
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
      var id=a.id;dispose();show(reason==="unsupported"?"TV nie obsługuje dźwięku":"Nie udało się uruchomić dźwięku TV",true);report(id,reason);
    }
    function ready(a){
      if(attempt!==a||a.reported||a.reporting||!a.answerSent||!a.playing||!linked(a.pc))return;
      a.reporting=true;
      signal("POST",options.ticket,a.id,"ready").then(function(){
        if(attempt!==a)return;
        a.reported=true;a.reporting=false;clearTimeout(a.deadline);hide();
      }).catch(function(){if(attempt===a){a.reporting=false;a.retry=setTimeout(function(){ready(a)},1200)}});
    }
    function play(a){
      if(attempt!==a||!audio.srcObject)return;
      try{
        var p=audio.play();
        if(p&&typeof p.catch==="function")p.catch(function(){if(attempt===a)show("Włącz dźwięk TV",false)});
      }catch(e){show("Włącz dźwięk TV",false)}
    }
    audio.addEventListener("playing",function(){if(attempt){attempt.playing=true;ready(attempt)}});
    audio.addEventListener("pause",function(){if(attempt){attempt.playing=false;if(attempt.reported)fail(attempt,"blocked")}});
    function connect(a){
      show("Łączenie dźwięku…",true);
      a.deadline=setTimeout(function(){fail(a,"failed")},46000);
      try{
        a.pc=new root.RTCPeerConnection({iceServers:[]});
        a.pc.ontrack=function(event){
          if(attempt!==a||event.track.kind!=="audio")return;
          audio.srcObject=event.streams&&event.streams[0]?event.streams[0]:new root.MediaStream([event.track]);
          show("Włącz dźwięk TV",false);play(a);
        };
        watch(a.pc,function(){
          if(attempt!==a)return;
          if(failed(a.pc)){fail(a,"failed");return}
          if(disconnected(a.pc)){if(!a.disconnect)a.disconnect=setTimeout(function(){a.disconnect=null;if(attempt===a&&disconnected(a.pc))fail(a,"failed")},2500)}
          else{clearTimeout(a.disconnect);a.disconnect=null;ready(a)}
        });
        signal("GET",options.ticket,a.id).then(function(d){
          if(attempt!==a||!d.offer)throw Error("Offer unavailable");
          return a.pc.setRemoteDescription({type:"offer",sdp:d.offer})
        }).then(function(){return a.pc.createAnswer()}).then(function(answer){return a.pc.setLocalDescription(answer)})
          .then(function(){return gather(a.pc)}).then(function(sdp){if(attempt!==a)throw Error("Cancelled");return signal("POST",options.ticket,a.id,"answer",sdp)})
          .then(function(){if(attempt===a){a.answerSent=true;ready(a)}}).catch(function(){fail(a,"failed")});
      }catch(e){fail(a,"failed")}
    }
    button.onclick=function(){var a=attempt;if(!a||button.disabled)return;if(a.pc)play(a);else connect(a)};
    function observe(id){
      id=typeof id==="string"&&/^[a-f0-9]{32}$/.test(id)?id:"";
      if(id===currentId)return;
      dispose();currentId=id;if(!id)return;
      if(!support()||!("srcObject" in audio)){show("TV nie obsługuje przesyłania dźwięku",true);report(id,"unsupported");return}
      attempt={id:id};show("Włącz dźwięk TV",false);
      try{button.focus()}catch(e){}
    }
    return {observe:observe,stop:function(){currentId="";dispose()}};
  }
  root.AudioCast={route:route,createSender:createSender,createReceiver:createReceiver};
})(window);
