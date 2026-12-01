'use strict';
(() => {
  const $=id=>document.getElementById(id),config=window.NAR_DEMO.orbit;
  const root=$('orbit-comparison'),toggle=$('orbit-comparison-toggle'),seek=$('orbit-comparison-seek'),time=$('orbit-comparison-time'),error=$('orbit-playback-error');
  const fps=config.fps,rows=config.rows;
  const tracks=rows.flatMap(row=>row.media.map(item=>{
    const video=root.querySelector(`[data-orbit-source="${item.id}"]`);
    if(video.getAttribute('src')!==item.src)video.src=item.src;
    video.poster=item.poster;video.muted=true;video.controls=false;video.loop=true;
    return {video,row};
  }));
  const groups=rows.map(row=>({row,tracks:tracks.filter(t=>t.row===row)}));
  const master=tracks.find(t=>t.row.id==='extrapolation').video;
  const last=rows.find(r=>r.id==='extrapolation').frames-1,duration=(last+1)/fps;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let running=false,starting=false,visible=false,userPaused=false,raf=0,epoch=0,scrubResume=false;
  rows.forEach(r=>$(`orbit-angle-${r.id}`).hidden=false);
  toggle.disabled=false;seek.disabled=!tracks.every(t=>t.video.readyState>0);seek.max=last;
  const seconds=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
  function paint(t=master.currentTime){
    const frame=Math.min(last,Math.max(0,Math.floor(t*fps+1e-5)));
    seek.value=frame;seek.setAttribute('aria-valuetext',`${seconds(t)} of ${seconds(duration)}`);
    time.textContent=`${seconds(t)} / ${seconds(duration)}`;
    for(const row of rows){
      const clock=groups.find(g=>g.row===row).tracks[0].video.currentTime;
      const sourceFrame=Math.min(row.frames-1,Math.max(0,Math.floor(clock*fps+1e-5)));
      $(`orbit-angle-${row.id}`).textContent=`GT rotation ${(360*sourceFrame/config.referencePeriodFrames).toFixed(1)}°`;
    }
    toggle.textContent=running?'Pause comparison':'Play comparison';toggle.setAttribute('aria-pressed',String(running));
  }
  function stop(){epoch++;running=false;starting=false;cancelAnimationFrame(raf);tracks.forEach(t=>t.video.pause());paint();}
  function align(t=null,force=false){
    for(const group of groups){
      const period=group.row.frames/fps;
      const clock=t===null?group.tracks[0].video.currentTime:t;
      const target=Math.max(0,clock)%period;
      for(const {video} of group.tracks){
        const difference=Math.abs(video.currentTime-target);
        // Treat the end and beginning as adjacent, avoiding a backward seek at a loop boundary.
        const drift=Math.min(difference,Math.abs(period-difference));
        if(video.readyState>0&&(force||drift>.09))video.currentTime=target;
      }
    }
  }
  function tick(){
    if(!running)return;
    align();paint();raf=requestAnimationFrame(tick);
  }
  async function play(manual=false){
    if(running||starting)return;
    if(manual)userPaused=false;
    starting=true;const token=++epoch;error.hidden=true;
    try{
      align(null,true);
      await Promise.all(tracks.map(track=>track.video.play()));
      if(token!==epoch)return;
      running=true;starting=false;paint();raf=requestAnimationFrame(tick);
    }catch(e){
      if(token!==epoch)return;
      stop();error.textContent='Playback paused. Press Play comparison to try again.';error.hidden=false;
    }
  }
  function autoSync(){
    if(!visible||document.hidden||reduced.matches||document.documentElement.dataset.motion==='paused'){stop();return;}
    if(window.NAR_DEMO.effects?.autoplayOrbit&&!userPaused)play();
  }
  toggle.addEventListener('click',()=>{
    if(running||starting){userPaused=true;stop();}else play(true);
  });
  seek.addEventListener('input',()=>{
    const t=Number(seek.value)/fps;scrubResume=scrubResume||running||starting;stop();
    align(t,true);paint(t);
  });
  seek.addEventListener('change',()=>{if(scrubResume){scrubResume=false;play(true);}});
  for(const track of tracks){
    track.video.addEventListener('loadedmetadata',()=>{seek.disabled=!tracks.every(t=>t.video.readyState>0);align();paint();});
    track.video.addEventListener('error',()=>{stop();error.textContent='A source clip could not load. Reload the page to try again.';error.hidden=false;});
  }
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;autoSync();},{threshold:.1}).observe(root);
  document.addEventListener('nar:motionchange',autoSync);document.addEventListener('visibilitychange',autoSync);reduced.addEventListener('change',autoSync);
  addEventListener('pagehide',stop);paint();
})();
