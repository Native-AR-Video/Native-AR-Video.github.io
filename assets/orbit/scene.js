// Geometry, transforms and palette ported from the original static_scene.gd.
export const orbit = {frames:121, radius:7.5, height:4.1, fov:46, near:.05, far:250, initialFrame:14};
export function buildScene(T, textTexture) {
  const scene=new T.Scene();scene.background=new T.Color('#b8c9d7');
  const objects=new T.Group();objects.name='OriginalOrbitScene';scene.add(objects);
  const materials={};
  for(const [name,color] of Object.entries({ivory:'f2e4c9',gray:'8c9baa',red:'df4b3f',blue:'246aba',green:'3c9b72',yellow:'f8c84b',purple:'965bbc',orange:'f39437',dark:'334357',white:'fff8e8',ground:'b6c0c5'}))materials[name]=new T.MeshStandardMaterial({color:'#'+color,roughness:.82});
  function mesh(geometry,position,mat,name,parent=objects){const node=new T.Mesh(geometry,materials[mat]);node.name=name;node.position.set(...position);node.castShadow=true;node.receiveShadow=true;parent.add(node);return node;}
  const box=(position,size,mat,name,parent)=>mesh(new T.BoxGeometry(...size),position,mat,name,parent);
  const cylinder=(position,radius,height,mat,name)=>mesh(new T.CylinderGeometry(radius,radius,height,48),position,mat,name);
  const sphere=(position,radius,mat,name)=>mesh(new T.SphereGeometry(radius,48,24),position,mat,name);
  box([0,-1.08,0],[200,.15,200],'ground','InfiniteGround');
  cylinder([0,-.95,0],3.22,.25,'dark','CircularPlinth');
  for(let ix=-3;ix<=3;ix++)for(let iz=-3;iz<=3;iz++){
    if(Math.hypot(ix*.82,iz*.82)>2.62)continue;
    box([ix*.82,-.85+.035,iz*.82],[.815,.045,.815],(ix+iz)%2===0?'ivory':'gray',`Tile_${ix}_${iz}`);
  }
  for(const [degrees,color] of [[0,'red'],[90,'blue'],[180,'green'],[270,'purple']]){
    const theta=degrees*Math.PI/180,root=new T.Group();root.name=`StaticAzimuth_${String(degrees).padStart(3,'0')}`;
    root.position.set(2.55*Math.sin(theta),-.77,2.55*Math.cos(theta));root.rotation.y=theta;objects.add(root);
    box([0,0,0],[1,.055,.5],color,'AzimuthPanel',root);
    if(textTexture){
      const label=new T.Mesh(new T.PlaneGeometry(.90,.43),new T.MeshBasicMaterial({map:textTexture(String(degrees).padStart(3,'0')),transparent:true,depthWrite:false}));
      label.name='AzimuthText';label.rotation.x=-Math.PI/2;label.position.y=.035;root.add(label);
    }
  }
  box([-1.52,-.01,.86],[.34,1.66,.42],'red','GateLeft');
  box([-.52,-.01,.86],[.34,1.66,.42],'red','GateRight');
  box([-1.02,.86,.86],[1.5,.32,.42],'red','GateTop');
  box([-1.02,1.08,.86],[.46,.12,.48],'white','GateCap');
  box([.65,.22,-1.12],[.72,2.14,.72],'blue','BlueTower');
  for(const y of [-.29,.38,1.05])box([.65,y,-1.12],[.79,.09,.79],'white','TowerBand');
  cylinder([.65,1.40,-1.12],.10,.28,'dark','GlobeSupport');
  sphere([.65,1.75,-1.12],.32,'yellow','YellowGlobe');
  for(let k=0;k<3;k++){const height=.34*(k+1);box([1.42,-.85+height/2,.12+k*.48],[1.02,height,.47],'green',`GreenStep_${k}`);}
  box([1.42,.25,1.10],[.20,.14,.22],'yellow','StepBadge');
  cylinder([-1.35,-.42,-1.15],.47,.85,'purple','PurplePedestal');
  const torus=new T.TorusGeometry((.32+.59)/2,(.59-.32)/2,24,48);torus.rotateX(Math.PI/2);
  mesh(torus,[-1.35,.25,-1.15],'yellow','YellowRing').rotation.x=68*Math.PI/180;
  sphere([.04,-.40,1.89],.43,'orange','OrangeSphere');
  box([.03,-.81,1.90],[.91,.07,.91],'white','SphereFoot');
  // WebGL's PBR light response differs from Godot; preserve the source light direction.
  scene.add(new T.AmbientLight('#eaf3ff',.8));
  const sun=new T.DirectionalLight('#fff2db',2.5);sun.name='FixedSun';
  sun.position.set(0,0,12).applyEuler(new T.Euler(-52*Math.PI/180,-32*Math.PI/180,0,'YXZ'));
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-6;sun.shadow.camera.right=6;sun.shadow.camera.top=6;sun.shadow.camera.bottom=-6;sun.shadow.camera.near=.5;sun.shadow.camera.far=30;sun.shadow.normalBias=.02;
  scene.add(sun);return scene;
}
