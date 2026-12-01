'use strict';
(() => {
  const videos = [...document.querySelectorAll('#generation .ar-video-card video')];
  const visible = new WeakMap();
  const internalPauses = new WeakSet();
  const userPaused = new WeakSet();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motionPaused = () => document.documentElement.dataset.motion === 'paused' || reduced.matches;
  const pause = video => {
    if (!video.paused) { internalPauses.add(video); video.pause(); }
  };
  const update = video => {
    const active = visible.get(video) && !document.hidden && !motionPaused() && !userPaused.has(video);
    video.autoplay = Boolean(active);
    if (active) video.play().catch(() => { /* Native play controls remain available. */ });
    else pause(video);
  };
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target;
      visible.set(video, entry.isIntersecting && entry.intersectionRatio > .05);
      update(video);
    }
  }, {threshold:[0,.05]}) : null;
  for (const video of videos) {
    video.muted = video.defaultMuted = true;
    video.defaultPlaybackRate = video.playbackRate = 1;
    video.autoplay = false;
    visible.set(video,false);
    video.addEventListener('pause', () => {
      if (internalPauses.delete(video) || document.hidden || !visible.get(video) || video.ended) return;
      userPaused.add(video);
    });
    video.addEventListener('play', () => {
      if (document.hidden || (observer && !visible.get(video))) { pause(video); return; }
      userPaused.delete(video);
    });
    video.addEventListener('error', () => {
      video.closest('.ar-video-card').querySelector('.ar-video-error').hidden = false;
    });
    observer?.observe(video);
  }
  document.addEventListener('visibilitychange', () => videos.forEach(update));
  document.addEventListener('nar:motionchange', () => videos.forEach(update));
  reduced.addEventListener('change', () => videos.forEach(update));
  addEventListener('pagehide', () => videos.forEach(pause));
})();
