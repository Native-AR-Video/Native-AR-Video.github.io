'use strict';
(() => {
  const button=document.getElementById('citation-copy');
  const code=document.getElementById('citation-code');
  const status=document.getElementById('citation-status');
  let timer;
  button.addEventListener('click',async()=>{
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent.trim()+'\n');
      button.textContent='Copied';status.textContent='BibTeX citation copied.';
    } catch (_) {
      const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(code);
      code.focus();selection.removeAllRanges();selection.addRange(range);
      button.textContent='Selected';status.textContent='Citation selected. Use your browser copy command.';
    }
    timer=setTimeout(()=>{button.textContent='Copy';},2000);
  });
})();
