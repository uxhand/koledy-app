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
