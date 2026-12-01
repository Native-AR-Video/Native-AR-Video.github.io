'use strict';
(() => {
  const root=document.getElementById('orbit-scene'),host=document.getElementById('orbit-scene-view');
  const start=document.getElementById('orbit-scene-start'),reset=document.getElementById('orbit-scene-reset');
  const status=document.getElementById('orbit-scene-status');
  let loading=false,ready=false,renderer,scene,camera,controls,initial;
  function render(){if(ready&&!document.hidden)renderer.render(scene,camera);}
  async function initialize(){
    if(loading||ready)return;loading=true;start.disabled=true;start.textContent='Loading 3D…';
    try{
      const [T,{OrbitControls},{buildScene,orbit}]=await Promise.all([
        import('../assets/vendor/three/three.module.js'),import('../assets/vendor/three/OrbitControls.js'),import('../assets/orbit/scene.js')]);
      renderer=new T.WebGLRenderer({antialias:true,alpha:false});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.domElement.setAttribute('aria-label','Interactive original Orbit scene. Drag to rotate; use arrow keys to change the view.');renderer.domElement.tabIndex=0;
      const textTexture=text=>{
        const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
        ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='180px Arial, sans-serif';ctx.fillText(text,256,137);
        const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
      };
      scene=buildScene(T,textTexture);
      scene.background=new T.Color('#ffffff');
      const ground=scene.getObjectByName('InfiniteGround');
      ground.material=new T.ShadowMaterial({opacity:.13});ground.castShadow=false;

      camera=new T.PerspectiveCamera(orbit.fov,1,orbit.near,orbit.far);
      const theta=2*Math.PI*orbit.initialFrame/orbit.frames;
      initial=new T.Vector3(orbit.radius*Math.sin(theta),orbit.height,orbit.radius*Math.cos(theta));camera.position.copy(initial);camera.lookAt(0,0,0);
      controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.enablePan=false;controls.enableDamping=false;
      controls.minDistance=4.8;controls.maxDistance=18;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI/2-.05;controls.rotateSpeed=.65;
      host.append(renderer.domElement);ready=true;root.classList.add('scene-ready');reset.disabled=false;
      const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
      controls.addEventListener('change',render);
      if('ResizeObserver'in window)new ResizeObserver(resize).observe(host);else addEventListener('resize',resize);
      reset.addEventListener('click',()=>{camera.position.copy(initial);controls.target.set(0,0,0);controls.update();render();});
      renderer.domElement.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();
        if(e.key==='Home'){reset.click();return;}
        const spherical=new T.Spherical().setFromVector3(camera.position);
        if(e.key==='ArrowLeft')spherical.theta-=.06;if(e.key==='ArrowRight')spherical.theta+=.06;
        if(e.key==='ArrowUp')spherical.phi-=.05;if(e.key==='ArrowDown')spherical.phi+=.05;
        if(e.key==='+'||e.key==='=')spherical.radius*=.9;if(e.key==='-')spherical.radius*=1.1;
        spherical.phi=T.MathUtils.clamp(spherical.phi,controls.minPolarAngle,controls.maxPolarAngle);spherical.radius=T.MathUtils.clamp(spherical.radius,controls.minDistance,controls.maxDistance);
        camera.position.setFromSpherical(spherical);controls.update();render();
      });
      document.addEventListener('visibilitychange',render);
      renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();status.textContent='3D rendering paused. Reload the page to restore it.';});
      resize();status.textContent='3D scene ready.';
    }catch(error){
      if(renderer){renderer.dispose();renderer.domElement.remove();}ready=false;root.classList.remove('scene-ready');reset.disabled=true;
      start.disabled=false;start.textContent='Try 3D again';status.textContent='3D is unavailable in this browser. The original reference view is shown.';console.error('Orbit scene:',error);
    }finally{loading=false;}
  }
  start.addEventListener('click',initialize);
  if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();initialize();}},{rootMargin:'100px'});observer.observe(root);}
})();
