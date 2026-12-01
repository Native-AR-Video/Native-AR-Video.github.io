'use strict';
(() => {
  const c = window.NAR_DEMO;
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let savedPause = false;
  try { savedPause = localStorage.getItem('nar-motion-paused') === 'true'; } catch (_) { /* file URLs may restrict storage */ }
  let paused = savedPause || reduced.matches;
  function applyMotion() {
    paused = savedPause || reduced.matches;
    root.dataset.motion = paused ? 'paused' : 'enabled';
    $('motion-toggle').textContent = reduced.matches ? 'Reduced motion' : paused ? 'Enable motion' : 'Pause motion';
    $('motion-toggle').setAttribute('aria-pressed', String(paused));
    $('motion-toggle').disabled = reduced.matches;
    $('motion-toggle').title = reduced.matches ? 'Reduced motion follows your system preference. Videos can still be played manually.' : 'Control background effects, entrances and automatic video previews.';
    document.dispatchEvent(new CustomEvent('nar:motionchange', {detail:{paused}}));
  }
  $('motion-toggle').addEventListener('click', () => {
    savedPause = !savedPause;
    try { localStorage.setItem('nar-motion-paused', String(savedPause)); } catch (_) { /* keep in-memory choice */ }
    applyMotion();
  });
  reduced.addEventListener('change', applyMotion);
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('tab-hidden', document.hidden);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      root.classList.toggle('hero-out-of-view', !entries[0].isIntersecting);
    }, {threshold:0.08}).observe(document.querySelector('.hero'));
  }
  applyMotion();

  // The native dialog traps focus and makes the rest of the document inert.
  const viewer = $('image-viewer');
  let returnFocus;
  let oldOverflow = '';
  let currentPreview = null;
  const eligible = '#method-pdf, [data-figure-viewer]';
  function closeViewer() { if (viewer.open) viewer.close(); }
  document.addEventListener('click', e => {
    const a = e.target.closest(eligible);
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const img = a.querySelector('img');
    if (!img || typeof viewer.showModal !== 'function') return;
    e.preventDefault();
    returnFocus = a;
    currentPreview = {src:img.currentSrc || img.src, alt:img.alt};
    $('viewer-image').src = currentPreview.src;
    $('viewer-image').alt = currentPreview.alt;
    $('viewer-title').textContent = currentPreview.alt || 'Figure preview';
    $('viewer-original').href = a.href;
    viewer.classList.remove('actual-size');
    $('viewer-fit').textContent = 'Actual size';
    $('viewer-fit').setAttribute('aria-pressed','false');
    oldOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    viewer.showModal();
    $('viewer-close').focus();
  });
  $('viewer-close').addEventListener('click',closeViewer);
  viewer.addEventListener('click',e => { if (e.target === viewer) closeViewer(); });
  viewer.addEventListener('close', () => {
    root.style.overflow = oldOverflow;
    $('viewer-image').removeAttribute('src');
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    currentPreview = null;
  });
  $('viewer-fit').addEventListener('click', () => {
    const full = viewer.classList.toggle('actual-size');
    $('viewer-fit').textContent = full ? 'Fit image' : 'Actual size';
    $('viewer-fit').setAttribute('aria-pressed', String(full));
    $('viewer-canvas').scrollTop = 0;
    $('viewer-canvas').scrollLeft = 0;
  });

  // Progressive reveal: observer setup precedes styles that conceal anything.
  if ('IntersectionObserver' in window && c.effects?.reveals !== false) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); } });
    }, {threshold:0.08, rootMargin:'0px 0px -24px 0px'});
    document.querySelectorAll('.section-heading, .orbit-case-panel, .takeaway, .prompt, .video-card, .gallery-toolbar, .scene-track, .gallery-panel, .method-figure, .method-module, .results, .conclusion-lead, .conclusion-grid > div, .future').forEach((n,i) => {
      n.classList.add('reveal');
      n.style.setProperty('--reveal-delay', `${n.matches('.video-card, .method-module') ? (i%3)*55 : 0}ms`);
      revealObserver.observe(n);
    });
    root.classList.add('motion-ready');

  }
  if (c.effects?.ambient === false) root.classList.add('ambient-disabled');
  const chapters = [...document.querySelectorAll('main > section[id]')];
  const links = [...document.querySelectorAll('nav a')];
  let scheduled = false;
  function renderScroll() {
    const travel = document.documentElement.scrollHeight - innerHeight;
    $('reading-progress').style.transform = `scaleX(${travel > 0 ? Math.max(0,Math.min(1,scrollY/travel)) : 0})`;
    $('back-to-top').classList.toggle('visible',scrollY > 700);
    let active = chapters[0].id;
    chapters.forEach(n => { if(n.getBoundingClientRect().top <= Math.min(innerHeight*.35,260)) active=n.id; });
    links.forEach(a => {
      if (a.getAttribute('href') === '#'+active) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
    scheduled=false;
  }
  function queueScroll() { if (!scheduled) { scheduled=true; requestAnimationFrame(renderScroll); } }
  addEventListener('scroll',queueScroll,{passive:true});
  addEventListener('resize',queueScroll,{passive:true});
  renderScroll();
})();
