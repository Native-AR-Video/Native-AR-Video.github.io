'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const root = $('scaling-explorer');
  const plot = $('scaling-plot');
  const canvas = $('scaling-base');
  const overlay = $('scaling-overlay');
  const ctx = canvas.getContext('2d');
  const ink = overlay.getContext('2d');
  if (!ctx || !ink) return;
  let data, runs, frame, drag, scheduled = false;
  const state = { start:0, end:50000, window:500, log:true, raw:false, forecast:true, step:15000 };
  // Match the paper's distinct teal / blue / orange series colors.
  const colors = ['#009e73','#0072b2','#d55e00'];
  const format = n => n.toLocaleString('en-US');
  const lossText = n => Number.isFinite(n) ? n.toFixed(5) : '—';
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  function smooth(values, window) {
    if (!window) return values;
    const out = new Float64Array(values.length);
    // A rolling sum avoids retaining another full prefix array.
    let sum = 0;
    for (let i=0;i<values.length;i++) {
      sum += values[i];
      if (i>=window) sum -= values[i-window];
      out[i] = sum/Math.min(i+1,window);
    }
    return out;
  }
  function resmooth() {
    runs.forEach(r => { r.values = smooth(r.loss,state.window); });
    $('scaling-window').textContent = state.window ? `${format(state.window)} updates` : 'Raw';
    $('scaling-aggregation').textContent = state.window ? `${format(state.window)}-update mean` : 'Raw batch loss';
  }
  function getForecast(step) {
    // Only inspect recorded fit samples, not interpolated or extrapolated tooltips.
    if (step<=data.forecastAnchor) return null;
    let best = data.forecast[1];
    for (const pair of data.forecast) if (pair[0]>data.forecastAnchor && Math.abs(pair[0]-step)<Math.abs(best[0]-step)) best=pair;
    return best;
  }
  function ticks(min,max,log) {
    if (log) {
      const out=[];
      for (let e=Math.floor(Math.log10(min));e<=Math.ceil(Math.log10(max));e++) {
        for (const v of [1,2,5]) { const n=v*10**e; if(n>=min && n<=max) out.push(n); }
      }
      return out;
    }
    const rough=(max-min)/5, power=10**Math.floor(Math.log10(rough));
    const factor=[1,2,2.5,5,10].find(n=>n*power>=rough), step=factor*power;
    const out=[];
    for(let n=Math.ceil(min/step)*step;n<=max;n+=step)out.push(n);
    return out;
  }
  function draw() {
    scheduled=false;
    const width=Math.max(240,plot.clientWidth), height=plot.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,3);
    for (const c of [canvas,overlay]) { c.width=Math.round(width*ratio);c.height=Math.round(height*ratio); }
    ctx.setTransform(ratio,0,0,ratio,0,0);ink.setTransform(ratio,0,0,ratio,0,0);
    const left=width<500?53:65,right=width-24,top=24,bottom=height-49;
    let min=Infinity,max=-Infinity;
    const visible=runs.filter(r=>r.visible);
    const fit=state.forecast && runs[2].visible;
    for (const run of visible) {
      const a=Math.max(0,Math.ceil(state.start)-1),b=Math.min(run.loss.length,Math.floor(state.end));
      for(let i=a;i<b;i++) {
        min=Math.min(min,run.values[i]);max=Math.max(max,run.values[i]);
        if(state.raw){min=Math.min(min,run.loss[i]);max=Math.max(max,run.loss[i]);}
      }
    }
    if (fit) for (const [step,v] of data.forecast) if (step>=state.start&&step<=state.end){min=Math.min(min,v);max=Math.max(max,v);}
    $('scaling-empty').hidden=Number.isFinite(min);
    $('scaling-empty').textContent=visible.length?'No observed data in this range. Enable the 5B extrapolation or change the range.':'Select a model to inspect its training loss.';
    if (!Number.isFinite(min)) { min=.05;max=1; }
    if (state.log) { min=Math.max(1e-8,min/1.15);max*=1.15; }
    else { const pad=Math.max((max-min)*.1,.005);min=Math.max(0,min-pad);max+=pad; }
    const transform=n=>state.log?Math.log10(n):n;
    const lo=transform(min),hi=transform(max);
    const x=n=>left+(n-state.start)/(state.end-state.start)*(right-left);
    const y=n=>bottom-(transform(n)-lo)/(hi-lo)*(bottom-top);
    frame={width,height,left,right,top,bottom,x,y};
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
    if(fit && state.end>15000){ctx.fillStyle='#f8f8f8';ctx.fillRect(Math.max(left,x(15000)),top,right-Math.max(left,x(15000)),bottom-top);}
    ctx.font='12px -apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif';
    ctx.lineWidth=1;
    for (const value of ticks(min,max,state.log)) {
      const py=y(value);ctx.strokeStyle='#ececec';ctx.beginPath();ctx.moveTo(left,py);ctx.lineTo(right,py);ctx.stroke();
      ctx.fillStyle='#777';ctx.textAlign='right';ctx.fillText(Number(value.toPrecision(3)).toString(),left-12,py+4);
    }
    const count=width<500?4:5;
    for(let i=0;i<=count;i++) {
      const step=state.start+(state.end-state.start)*i/count,px=x(step);
      ctx.fillStyle='#888';ctx.textAlign='center';ctx.fillText(step>=1000?`${Number((step/1000).toFixed(1))}k`:String(Math.round(step)),px,bottom+23);
    }
    ctx.fillStyle='#888';ctx.fillText('Optimizer updates',(left+right)/2,height-7);
    ctx.textAlign='left';ctx.fillText('Loss',left,14);
    ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
    function line(run,values,alpha,width) {
      const a=Math.max(0,Math.ceil(state.start)-1),b=Math.min(values.length,Math.floor(state.end));
      // Preserve bucket extrema for visual detail while retaining every input value for inspection.
      const bucket=Math.max(1,Math.floor((b-a)/(right-left)/2));
      ctx.strokeStyle=run.color;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.setLineDash([]);ctx.beginPath();let first=true;
      const put=i=>{const px=x(i+1),py=y(values[i]);if(first){ctx.moveTo(px,py);first=false;}else ctx.lineTo(px,py);};
      for(let i=a;i<b;i+=bucket){
        const end=Math.min(b,i+bucket);let low=i,high=i;
        for(let j=i+1;j<end;j++){if(values[j]<values[low])low=j;if(values[j]>values[high])high=j;}
        if(low<high){put(low);put(high);}else{put(high);if(low!==high)put(low);}
      }
      if(b>a)put(b-1);ctx.stroke();ctx.globalAlpha=1;
    }
    if(state.raw)visible.forEach(r=>line(r,r.loss,.12,1));
    visible.forEach(r=>line(r,r.values,1,r.id==='5B'?2.4:2));
    if(fit){ctx.strokeStyle=colors[2];ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();data.forecast.forEach(([s,v],i)=>i?ctx.lineTo(x(s),y(v)):ctx.moveTo(x(s),y(v)));ctx.stroke();ctx.setLineDash([]);}
    ctx.restore();
    if(fit && state.start<15000 && state.end>15000){
      const px=x(15000);ctx.strokeStyle='#ccc';ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(px,top+22);ctx.lineTo(px,bottom);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#777';ctx.textAlign='left';ctx.fillText(width<500?'5B fit →':'5B extrapolation →',px+8,top+12);
    }
    inspect();
  }
  function inspect() {
    if (!frame) return;
    const f=frame,step=clamp(Math.round(state.step),Math.max(1,state.start),state.end);
    state.step=step;
    ink.clearRect(0,0,f.width,f.height);
    const px=f.x(step);
    ink.strokeStyle='#bbb';ink.lineWidth=1;ink.setLineDash([3,3]);ink.beginPath();ink.moveTo(px,f.top);ink.lineTo(px,f.bottom);ink.stroke();ink.setLineDash([]);
    const dot=(s,v,color)=>{ink.fillStyle='#fff';ink.strokeStyle=color;ink.lineWidth=2;ink.beginPath();ink.arc(f.x(s),f.y(v),4,0,Math.PI*2);ink.fill();ink.stroke();};
    $('scaling-step').textContent=format(step);
    for (const r of runs) {
      const card=$(`scaling-card-${r.id}`);card.hidden=!r.visible;
      const found=step>=1 && step<=r.loss.length;
      card.querySelector('strong').textContent=found?lossText(r.values[step-1]):'—';
      card.querySelector('small').textContent=found?`Raw ${lossText(r.loss[step-1])}`:`Not observed · ends at ${format(r.loss.length)}`;
      if(found && r.visible)dot(step,r.values[step-1],r.color);
    }
    const card=$('scaling-card-forecast'),pair=getForecast(step);
    card.hidden=!state.forecast||!runs[2].visible;
    card.querySelector('strong').textContent=pair?lossText(pair[1]):'—';
    card.querySelector('small').textContent=pair?`Fitted · sample at ${format(pair[0])}`:'Beyond 15,000 updates only';
    if(pair && !card.hidden && pair[0]>=state.start && pair[0]<=state.end)dot(pair[0],pair[1],colors[2]);
    if(drag){const a=Math.min(drag.x,drag.current),b=Math.max(drag.x,drag.current);ink.fillStyle='rgba(0,0,0,.06)';ink.fillRect(a,f.top,b-a,f.bottom-f.top);}
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(draw);}}
  function range(start,end) {
    start=Number(start);end=Number(end);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<100||start<0||end>50000){
      $('scaling-start').value=state.start;$('scaling-end').value=state.end;
      $('scaling-status').textContent='Choose a range from 0 to 50,000, at least 100 updates wide.';return;
    }
    state.start=Math.round(start);state.end=Math.round(end);state.step=clamp(state.step,Math.max(1,state.start),state.end);
    $('scaling-start').value=state.start;$('scaling-end').value=state.end;
    $('scaling-status').textContent=`Showing updates ${format(state.start)} to ${format(state.end)}.`;schedule();
  }
  function stepAt(event){return state.start+(clamp(event.clientX-plot.getBoundingClientRect().left,frame.left,frame.right)-frame.left)/(frame.right-frame.left)*(state.end-state.start);}
  function initialize() {
    data=window.NAR_SCALING_DATA;
    if(!data || data.runs.length!==3)throw new Error('Missing scaling data');
    runs=data.runs.map((r,i)=>({...r,color:colors[i],visible:true}));
    const cards=$('scaling-readouts');
    for (const r of [...runs,{id:'forecast',color:colors[2]}]) {
      const card=document.createElement('div');card.className='scaling-readout';card.id=`scaling-card-${r.id}`;
      const label=document.createElement('span');label.className='scaling-card-label';label.textContent=r.id==='forecast'?'5B · extrapolated':r.id;
      const swatch=document.createElement('i');swatch.style.borderColor=r.color;if(r.id==='forecast')swatch.style.borderTopStyle='dashed';label.prepend(swatch);
      card.append(label,document.createElement('strong'),document.createElement('small'));
      card.querySelector('strong').style.color=r.color;
      cards.append(card);
    }
    resmooth();
    root.hidden=false;$('scaling-fallback').hidden=true;
    document.querySelectorAll('[data-run]').forEach(button=>button.addEventListener('click',()=>{
      const run=runs.find(r=>r.id===button.dataset.run);run.visible=!run.visible;button.setAttribute('aria-pressed',String(run.visible));schedule();
    }));
    $('scaling-smoothing').addEventListener('input',e=>{state.window=Number(e.target.value);resmooth();schedule();});
    for (const key of ['log','raw','forecast'])$(`scaling-${key}`).addEventListener('change',e=>{state[key]=e.target.checked;schedule();});
    for (const key of ['start','end'])$(`scaling-${key}`).addEventListener('change',()=>range($('scaling-start').value,$('scaling-end').value));
    const reset=()=>range(0,50000);$('scaling-reset').addEventListener('click',reset);plot.addEventListener('dblclick',reset);
    plot.addEventListener('pointermove',e=>{if(!frame)return;state.step=stepAt(e);if(drag)drag.current=frame.x(state.step);inspect();});
    plot.addEventListener('pointerdown',e=>{
      if(!frame || e.button!==0)return;
      state.step=stepAt(e);plot.focus({preventScroll:true});
      if(e.pointerType==='mouse'){drag={x:frame.x(state.step),current:frame.x(state.step),step:state.step};plot.setPointerCapture(e.pointerId);}
      inspect();
    });
    plot.addEventListener('pointerup',e=>{if(!drag)return;const last=stepAt(e),first=drag.step,moved=Math.abs(drag.current-drag.x);drag=null;if(moved>8){let a=Math.round(Math.min(first,last)),b=Math.round(Math.max(first,last));if(b-a>=100)range(a,b);}inspect();});
    plot.addEventListener('pointercancel',()=>{drag=null;inspect();});
    plot.addEventListener('keydown',e=>{
      let next=state.step;
      if(e.key==='ArrowLeft')next-=e.shiftKey?100:1;
      else if(e.key==='ArrowRight')next+=e.shiftKey?100:1;
      else if(e.key==='Home')next=Math.max(1,state.start);
      else if(e.key==='End')next=state.end;
      else if(e.key==='Escape'){reset();return;}else return;
      e.preventDefault();state.step=clamp(next,Math.max(1,state.start),state.end);inspect();
      $('scaling-status').textContent=`Update ${format(state.step)}. `+runs.filter(r=>r.visible).map(r=>`${r.id}: ${state.step<=r.loss.length?lossText(r.values[state.step-1]):'not observed'}`).join('. ');
    });
    if('ResizeObserver'in window)new ResizeObserver(schedule).observe(plot);else addEventListener('resize',schedule);
    schedule();
  }
  function load(){
    const script=document.createElement('script');script.src='js/training-loss.js';
    script.onload=()=>{try{initialize();}catch(error){root.hidden=true;$('scaling-fallback').hidden=false;console.error(error);}};
    script.onerror=()=>{root.hidden=true;};document.head.append(script);
  }
  if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:'700px'});observer.observe($('model-scaling'));}else load();
})();
