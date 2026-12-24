// The score timeline works in quarter-note units, including pickups and rests.
// Each lyric line owns a source interval; manual phrase breaks can occur inside bars.
function buildScoreTimeline(song, repeats) {
  const lines = [], boundaries = [];
  let time = 0;
  if (!song) return {lines, boundaries, duration:0};
  song.form.forEach((block, bi) => {
    if (bi && block.verse !== song.form[bi-1].verse) boundaries.push(time);
    for (let pass=0; pass<repeats(block,bi); pass++) {
      for (const [first,last,exactStart,exactEnd] of block.lines) {
        const sourceStart=exactStart??song.measureStarts[first], sourceEnd=exactEnd??song.measureStarts[last];
        const duration=sourceEnd-sourceStart;
        lines.push({start:time,end:time+duration,first,last,sourceStart,sourceEnd,verse:block.verse,block:bi,pass});
        time+=duration;
      }
    }
  });
  return {lines,boundaries,duration:time};
}
function timelineIndex(timeline, time) {
  const ix=timeline.lines.findIndex(line=>time<line.end);
  return ix<0?timeline.lines.length-1:ix;
}
function timelinePosition(song,timeline,time) {
  const line=timeline.lines[timelineIndex(timeline,time)];
  if(!song||!line)return {verse:1,measure:0};
  const sourceTime=line.sourceStart+Math.max(0,time-line.start);
  let measure=line.first;
  while(measure+1<line.last&&song.measureStarts[measure+1]<=sourceTime)measure++;
  return {verse:line.verse,measure};
}


// A read-ahead cue is strictly a visual concern. The score position, audio,
// measure highlight and repeat/interlude clock continue to use actual time.
function lyricCue(timeline, position, bpm, beats, stopAt=Infinity) {
  const current=timelineIndex(timeline,position);
  const line=timeline.lines[current],next=timeline.lines[current+1];
  const result={current,active:current,next:-1,nextAt:null,speed:Math.max(1,bpm)/60*(beats===6?1.5:1)};
  if(!line||!next||!Number.isFinite(position)||position>=timeline.duration)return result;
  // Never look through a pending interlude; it has its own countdown.
  if(next.start>=stopAt-1e-7)return result;
  const seconds=Math.max(.55,Math.min(.95,60/Math.max(1,bpm)));
  // A short pickup/phrase must stay active for at least half its duration.
  const advance=Math.min(seconds*result.speed,Math.max(0,(line.end-line.start)*.5));
  const nextAt=next.start-advance;
  if(position>=nextAt-1e-7)result.active=current+1;
  else {result.next=current+1;result.nextAt=nextAt;}
  return result;
}
