'use strict';
(() => {
  const image=document.getElementById('orbit-protocol-image');
  const link=document.getElementById('orbit-protocol-link');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still='assets/orbit/orbit-protocol.svg',animation='assets/orbit/orbit-protocol-animated.webp';
  let visible=!('IntersectionObserver'in window),failed=false;
  function update(){
    const paused=reduced.matches||document.documentElement.dataset.motion==='paused';
    const active=visible&&!document.hidden&&!paused&&!failed;
    const src=active?animation:still;
    if(image.getAttribute('src')!==src)image.src=src;
    link.href=src;
    image.alt=active?'Training and inference cameras start 180 degrees apart. Both complete one orbit, pause briefly, then start again. The scene retains its original numbered azimuth panels.':'Training and inference camera paths with distinct starts and the original numbered scene. Reference images are fitted to their image planes.';
  }
  document.addEventListener('nar:motionchange',update);reduced.addEventListener('change',update);document.addEventListener('visibilitychange',update);
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update();},{threshold:.05}).observe(image);
  image.addEventListener('error',()=>{if(image.getAttribute('src')===animation){failed=true;update();}});
  update();
})();
