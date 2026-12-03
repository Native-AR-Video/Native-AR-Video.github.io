'use strict';
(() => {
  const c = window.NAR_DEMO;
  const $ = id => document.getElementById(id);
  const text = (id, value) => { $(id).textContent = value; };
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  };
  const image = (id, src) => { $(id).src = src; };
  const link = (id, href) => { $(id).href = href; };
  document.title = `${c.shortName} — ${c.title}`;
  text('orbit-intro', 'Analysis of bidirectional and autoregressive training.');
  text('orbit-caption', c.orbit.caption);
  text('orbit-takeaway', c.orbit.takeaway);
  text('orbit-hypothesis', c.orbit.hypothesis);
  const authorRoles = c.authorRoles || [];
  document.querySelectorAll('.author-role-marker').forEach(marker => marker.remove());
  authorRoles.forEach(role => {
    const author = [...document.querySelectorAll('.authors li')].find(node => node.dataset.author === role.name);
    if (!author) return;
    const marker = el('span', 'author-role-marker', `,${role.marker}`);
    marker.setAttribute('aria-label', role.label);
    author.querySelector('sup').append(marker);
  });
  $('author-notes').replaceChildren(...authorRoles.map(role => el('span', '', `${role.marker} ${role.label}`)));
  $('author-notes').hidden = authorRoles.length === 0;
  const paper = $('paper-link');
  if (c.paperUrl) {
    paper.href = c.paperUrl;
    paper.target = '_blank';
    paper.rel = 'noopener';
    paper.removeAttribute('aria-disabled');
    paper.removeAttribute('tabindex');
    text('paper-label', 'Paper');
  } else {
    paper.removeAttribute('href');
    paper.setAttribute('aria-disabled', 'true');
    paper.tabIndex = -1;
    text('paper-label', 'Paper (coming)');
  }
  if (c.codeUrl) {
    const a = el('a', 'button secondary', 'Code');
    a.href = c.codeUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    $('resource-links').append(a);
  }
  text('generation-title', c.generation.title);
  // The imported gallery keeps its native video controls and exact prompts in HTML.
  text('method-intro', c.method.intro);
  image('tf-task-image', c.method.taskFigure);
  link('tf-task-source', c.method.taskFigure);
  image('model-scaling-image', c.method.scalingFigure);
  link('model-scaling-source', c.method.scalingFigure);
  image('method-image', c.method.figure);
  link('method-pdf', c.method.figure);
  c.results.forEach(item => {
    const block = el('div');
    block.append(el('div', 'result-value', item.value), el('div', 'result-label', item.label), el('div', 'result-note', item.note));
    $('results').append(block);
  });
  $('conclusion-takeaways').replaceChildren(...c.conclusion.takeaways.map(item => el('li', '', item)));
  text('future-text', c.conclusion.future);
})();
