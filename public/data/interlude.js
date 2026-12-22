/* Shared by the pilot and the older Samsung TV browser (ES5 syntax). */
(function(root){
  function barsLeft(remaining){
    return Math.max(1,Math.min(4,Math.ceil(remaining-1e-8)));
  }
  function align(sc,rows,index,screen){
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
      visible.push(node);node=node.nextElementSibling;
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
  function paint(overlay,remaining,pulseAt,period,now){
    var view=overlay.__interludeView;
    if(!view||view.title.parentNode!==overlay){
      overlay.textContent="";
      var title=document.createElement("div"),dots=document.createElement("div"),label=document.createElement("div");
      title.className="interlude-title";title.textContent="♫ Przygrywka";
      dots.className="interlude-dots";dots.setAttribute("aria-hidden","true");
      var items=[];
      for(var i=0;i<4;i++){var dot=document.createElement("span");dots.appendChild(dot);items.push(dot);}
      label.className="interlude-count";
      overlay.appendChild(title);overlay.appendChild(dots);overlay.appendChild(label);
      view=overlay.__interludeView={title:title,items:items,label:label};
    }
    var n=barsLeft(remaining),active=4-n;
    var phase=period>0?((now-pulseAt)%period+period)%period:0;
    var pulse=phase<Math.min(180,period*.4);
    for(var j=0;j<4;j++){
      var cls=j<active?"done":j===active?(pulse?"current pulse":"current"):"";
      if(view.items[j].className!==cls)view.items[j].className=cls;
    }
    var caption="Pozostało: "+n+(n===1?" takt":" takty");
    if(view.label.textContent!==caption)view.label.textContent=caption;
  }
  root.InterludeView={align:align,clearLayout:clearLayout,barsLeft:barsLeft,paint:paint};
})(window);
