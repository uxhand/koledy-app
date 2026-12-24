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
    var meter=typeof options.meter==="string"&&/^\d{1,2}\/\d{1,2}$/.test(options.meter)?options.meter:"";
    var view=overlay.__interludeView;
    if(!view||view.title.parentNode!==overlay||view.total!==total||view.kind!==options.kind){
      overlay.textContent="";
      var title=document.createElement("div"),dots=document.createElement("div"),label=document.createElement("div");
      title.className="interlude-title";
      dots.className="interlude-dots";dots.setAttribute("aria-hidden","true");
      var items=[];
      for(var i=0;i<total;i++){var dot=document.createElement("span");dots.appendChild(dot);items.push(dot);}
      label.className="interlude-count";
      overlay.appendChild(title);overlay.appendChild(dots);overlay.appendChild(label);
      view=overlay.__interludeView={title:title,items:items,label:label,total:total,kind:options.kind};
    }
    var heading=isIntro?"♫ Wstęp muzyczny aktywny":"♫ "+(isCount?"Nabicie":"Przygrywka")+(meter?" · "+meter:"");if(root.I18n)heading=root.I18n.text(heading);
    if(view.title.textContent!==heading)view.title.textContent=heading;
    var n=isIntro?1:barsLeft(remaining,total),active=total-n;
    var phase=period>0?((now-pulseAt)%period+period)%period:0;
    var pulse=phase<Math.min(180,period*.4)&&!(isCount&&remaining>=total&&now<pulseAt);
    if(isIntro)pulse=pulse&&options.running===true&&pulseAt>0&&now>=(options.pulseStartAt||pulseAt);
    for(var j=0;j<total;j++){
      var cls=j<active?"done":j===active?(pulse?"current pulse":"current"):"";
      if(view.items[j].className!==cls)view.items[j].className=cls;
    }
    view.label.hidden=isIntro;
    if(isIntro){view.label.textContent="";return;}
    var english=root.I18n&&root.I18n.lang()==="en";var caption=english?("Remaining: "+n+(n===1?" bar":" bars")):("Pozostało: "+n+(n===1?" takt":" takty"));
    if(isCount&&options.beatCount>0){
      var beats=options.beatCount,elapsed=Math.max(0,Math.min(total*beats-1e-6,(total-remaining)*beats));
      var beat=Math.floor(elapsed+1e-8)%beats+1;
      caption+=(english?" · beat ":" · miara ")+beat;
    }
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
    return {remaining:Math.max(0,Math.min(total,remaining)),at:at,barMs:barMs,pulseAt:pulse,period:period,options:{kind:isIntro?"intro":isCount?"countIn":"interlude",meter:d.meter,totalBars:total,beatCount:beats,running:d.introRunning===true,pulseStartAt:firstPulse}};
  }
  function paintClock(overlay,c,now){
    paint(overlay,c.remaining-Math.max(0,now-c.at)/c.barMs,c.pulseAt,c.period,now,c.options);
  }
  root.InterludeView={align:align,clearLayout:clearLayout,barsLeft:barsLeft,paint:paint,clock:clock,paintClock:paintClock};
})(window);

