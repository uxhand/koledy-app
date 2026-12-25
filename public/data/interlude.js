/* Shared by the pilot and the older Samsung TV browser (ES5 syntax). */
(function(root){
  function barsLeft(remaining,total){
    return Math.max(1,Math.min(total||4,Math.ceil(remaining-1e-8)));
  }
  function align(sc,rows,index,screen,maxLines){
    var row=rows[index];
    if(!row)return null;
    if(sc.__interludeStart!==row){
      if(sc.__interludeStart)sc.__interludeStart.removeAttribute("data-interlude-start");
      row.setAttribute("data-interlude-start","");
      sc.__interludeStart=row;
    }
    sc.classList.add("interlude-preview");
    var y=screen.clientWidth*.025-row.offsetTop;
    var limit=screen.clientHeight/2-screen.clientWidth*.015;
    // Keep complete lyric lines, rather than cutting the last line in half.
    // Always retain the first line at extreme zoom, even if it wraps tall.
    var visible=[],node=row;
    while(node&&node.classList.contains("l")){
      if(node!==row&&node.offsetTop+node.offsetHeight+y>limit)break;
      visible.push(node);if(maxLines&&visible.length>=maxLines)break;node=node.nextElementSibling;
    }
    var previous=sc.__interludeVisible||[];
    for(var i=0;i<previous.length;i++)if(visible.indexOf(previous[i])===-1)previous[i].removeAttribute("data-interlude-visible");
    for(var j=0;j<visible.length;j++)if(previous.indexOf(visible[j])===-1)visible[j].setAttribute("data-interlude-visible","");
    sc.__interludeVisible=visible;
    return y;
  }
  function clearLayout(sc){
    if(sc.__interludeStart){sc.__interludeStart.removeAttribute("data-interlude-start");sc.__interludeStart=null;}
    var visible=sc.__interludeVisible||[];
    for(var i=0;i<visible.length;i++)visible[i].removeAttribute("data-interlude-visible");
    sc.__interludeVisible=[];
    sc.classList.remove("interlude-preview");
  }
  function paint(overlay,remaining,pulseAt,period,now,options){
    options=options||{};
    var isIntro=options.kind==="intro",isCount=options.kind==="countIn",total=isIntro?1:isCount?2:options.totalBars===2?2:4;
    var count=options.beatCount>0?Math.min(12,Math.floor(options.beatCount)):parseInt(options.meter,10)||4;
    if(options.meter==="6/8")count=2;
    var view=overlay.__interludeView;
    if(!view||view.title.parentNode!==overlay||view.total!==total||view.beatCount!==count||view.kind!==options.kind){
      overlay.textContent="";
      var title=document.createElement("div"),dots=document.createElement("div"),label=document.createElement("div");
      title.className="interlude-title";
      dots.className="interlude-dots";dots.setAttribute("aria-hidden","true");
      var items=[];
      for(var i=0;i<count;i++){var dot=document.createElement("span");dots.appendChild(dot);items.push(dot);}
      label.className="interlude-count";
      overlay.appendChild(title);overlay.appendChild(dots);overlay.appendChild(label);
      view=overlay.__interludeView={title:title,items:items,label:label,total:total,beatCount:count,kind:options.kind};
    }
    var heading=isIntro?"Wstęp":isCount?"Nabicie":"Przygrywka";if(root.I18n)heading=root.I18n.text(heading);
    if(view.title.textContent!==heading)view.title.textContent=heading;
    var elapsed=Math.max(0,Math.min(total-1e-8,total-remaining));
    var active=Math.floor(elapsed*count+1e-8)%count;
    // Follow the very same primary beat clock that drives the metronome.
    // The latest pulse anchor can be in the future when audio delay is set.
    if(typeof options.pulseIndex==="number"&&period>0&&pulseAt>0){
      var delta=Math.floor((now-pulseAt)/period+1e-8);
      active=((options.pulseIndex+delta)%count+count)%count;
    }
    if(isIntro&&options.running!==true||options.pulseStartAt>0&&now<options.pulseStartAt)active=-1;
    for(var j=0;j<count;j++){
      var cls=j===active?"current":"";
      if(view.items[j].className!==cls)view.items[j].className=cls;
    }
    view.label.hidden=isIntro;
    if(isIntro){view.label.textContent="";return;}
    var english=root.I18n&&root.I18n.lang()==="en",bar=Math.min(total,Math.floor(elapsed+1e-8)+1);
    var caption=english?("Bar "+bar+" of "+total):("Takt "+bar+" z "+total);
    if(view.label.textContent!==caption)view.label.textContent=caption;
  }
  // Both screens use the same local animation clock, independent of network polling.
  function clock(d,now){
    var isIntro=d.introActive===true,isCount=d.countIn>0,total=isIntro?1:isCount?2:d.interludeTotalBars===2?2:4;
    var sent=typeof d.interludeAt==="number"&&isFinite(d.interludeAt)?d.interludeAt:now;
    var skew=now-sent,at=skew>=-1000&&skew<=5000?sent:now;
    var bpm=typeof d.bpm==="number"&&d.bpm>=20&&d.bpm<=200?d.bpm:90;
    var period=typeof d.interludePulsePeriod==="number"&&d.interludePulsePeriod>=300&&d.interludePulsePeriod<=3000?d.interludePulsePeriod:60000/bpm;
    var beats=d.beats===6?2:typeof d.beats==="number"&&d.beats>=1&&d.beats<=12?d.beats:4;
    var barMs=typeof d.interludeBarMs==="number"&&d.interludeBarMs>0&&isFinite(d.interludeBarMs)?d.interludeBarMs:period*beats;
    var pulse=typeof d.interludePulseAt==="number"&&isFinite(d.interludePulseAt)?d.interludePulseAt+(at-sent):now;
    var firstPulse=typeof d.introPulseStartAt==="number"&&isFinite(d.introPulseStartAt)?d.introPulseStartAt+(at-sent):pulse;
    var remaining=isIntro?1:typeof d.interludeRemainingBars==="number"&&isFinite(d.interludeRemainingBars)?d.interludeRemainingBars:isCount?d.countIn:d.interlude;
    return {remaining:Math.max(0,Math.min(total,remaining)),at:at,barMs:barMs,pulseAt:pulse,period:period,options:{kind:isIntro?"intro":isCount?"countIn":"interlude",meter:d.meter,totalBars:total,beatCount:beats,pulseIndex:typeof d.interludePulseIndex==="number"?d.interludePulseIndex:undefined,running:d.introRunning===true,pulseStartAt:firstPulse}};
  }
  function paintClock(overlay,c,now){
    paint(overlay,c.remaining-Math.max(0,now-c.at)/c.barMs,c.pulseAt,c.period,now,c.options);
  }
  root.InterludeView={align:align,clearLayout:clearLayout,barsLeft:barsLeft,paint:paint,clock:clock,paintClock:paintClock};
})(window);

