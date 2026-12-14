import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// A hand-built, stylized likeness inspired by the supplied portrait, not a scan.
// All of the figure's visible details are geometry and travel with the GLB.
export function createGraduateModel() {
  const root = new THREE.Group();
  root.name = 'Graduation keepsake — stylized portrait';
  root.userData = { description: 'Sculpted graduation keepsake inspired by a portrait; not photogrammetry.' };
  const figure = new THREE.Group();
  figure.name = 'Graduate';
  root.add(figure);
  const material = (color, roughness = .55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const skin = material('#e9b38f', .6);
  const skinShadow = material('#ce9474', .68);
  const cheek = material('#dfa18c', .74);
  const hair = material('#191a1b', .4);
  const hairLight = material('#292828', .47);
  const gown = material('#171d20', .7);
  const gownDeep = material('#101618', .78);
  const gownEdge = material('#303a39', .66);
  const orange = material('#e87920', .72);
  const orangeLight = material('#f59b35', .68);
  const green = material('#285746', .61);
  const gold = material('#d7a543', .35, .55);
  const goldThread = material('#edbf54', .52, .25);
  const black = material('#171b1c', .3);
  const white = material('#fcf5e9', .46);
  const iris = material('#493328', .35);
  const lip = material('#ad705f', .6);
  const shoe = material('#202628', .3);
  const sole = material('#11191b', .75);
  const mesh = (parent, name, geometry, mat, position = [0, 0, 0], scale) => {
    const obj = new THREE.Mesh(geometry, mat);
    obj.name = name;
    obj.position.set(...position);
    if (scale) obj.scale.set(...scale);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  };
  const ball = (name, pos, size, mat, parent = figure) => mesh(parent, name, new THREE.SphereGeometry(1, 32, 24), mat, pos, size);
  const rounded = (name, pos, size, radius, mat, parent = figure) => mesh(parent, name, new RoundedBoxGeometry(...size, 4, radius), mat, pos);
  const curve = (name, points, radius, mat, parent = figure) => {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(parent, name, new THREE.TubeGeometry(path, Math.max(12, points.length * 8), radius, 8, false), mat);
  };
  // Tubes with taper create flowing bangs, cloth folds, and soft sleeves.
  const sweep = (name, points, radii, mat, flatten = 1, parent = figure) => {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const steps = 36, sides = 16;
    const frames = path.computeFrenetFrames(steps, false);
    const positions = [], indices = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = path.getPoint(t), f = t * (radii.length - 1);
      const j = Math.min(Math.floor(f), radii.length - 2);
      const r = THREE.MathUtils.lerp(radii[j], radii[j + 1], f - j);
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * Math.PI * 2;
        const q = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r * flatten);
        positions.push(q.x, q.y, q.z);
        if (i < steps && k < sides) {
          const n = i * (sides + 1) + k;
          indices.push(n, n + 1, n + sides + 1, n + 1, n + sides + 2, n + sides + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return mesh(parent, name, geometry, mat);
  };

  // Turned porcelain display plinth, with a small metallic inlay.
  mesh(root, 'Ivory display plinth', new THREE.CylinderGeometry(1.18, 1.23, .18, 96), material('#eee8d8', .57), [0, .09, 0]);
  mesh(root, 'Forest-green plinth inset', new THREE.CylinderGeometry(1.215, 1.215, .045, 96), green, [0, .065, 0]);
  mesh(root, 'Brass inlay', new THREE.TorusGeometry(1.18, .012, 8, 96), gold, [0, .176, 0]).rotation.x = Math.PI / 2;
  // Polished loafers, separate soles, vamp seams, and trouser cuffs.
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.name = side < 0 ? 'Right loafer' : 'Left loafer';
    foot.position.set(side * .34, 0, .06);
    foot.rotation.y = side * -.12;
    figure.add(foot);
    rounded('Rubber sole', [0, .235, .11], [.49, .13, .84], .075, sole, foot);
    ball('Leather upper', [0, .34, .12], [.24, .17, .405], shoe, foot);
    rounded('Loafer saddle', [0, .417, .17], [.41, .055, .12], .025, black, foot);
    curve('Stitched toe seam', [[-.16,.34,.27],[-.15,.39,.42],[0,.405,.46],[.15,.39,.42],[.16,.34,.27]], .009, gownEdge, foot);
    const leg = rounded('Tailored black trousers', [side * .33, .84, -.035], [.44, 1.13, .43], .11, gownDeep);
    leg.rotation.z = side * -.02;
    rounded('Trouser cuff', [side * .33, .47, -.035], [.46, .12, .445], .045, gown);
    curve('Trouser crease', [[side*.33,.52,.185],[side*.33,.85,.19],[side*.33,1.22,.19]], .008, gownEdge);
  }

  // A pleated, closed-volume robe rather than a smooth primitive cone.
  const rings = [[.91,.86,.45],[1.04,.85,.45],[1.4,.80,.43],[1.9,.73,.405],[2.4,.67,.39],[2.9,.68,.39],[3.32,.82,.38],[3.48,.77,.32],[3.64,.35,.25]];
  const robePositions = [], robeIndices = [], segments = 112;
  for (let i = 0; i < rings.length; i++) {
    const [y, rx, rz] = rings[i];
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * Math.PI * 2;
      const fold = 1 + (.026 + .027 * (1 - i / rings.length)) * Math.cos(a * 16) + .014 * Math.sin(a * 9 + y);
      robePositions.push(Math.cos(a) * rx * fold, y + .018 * Math.cos(a * 8) * (i === 0 ? 1 : .2), Math.sin(a) * rz * fold - .035);
      if (i < rings.length - 1 && j < segments) {
        const n = i * (segments + 1) + j;
        robeIndices.push(n, n + segments + 1, n + 1, n + 1, n + segments + 1, n + segments + 2);
      }
    }
  }
  const robeGeo = new THREE.BufferGeometry();
  robeGeo.setAttribute('position', new THREE.Float32BufferAttribute(robePositions, 3));
  robeGeo.setIndex(robeIndices);
  robeGeo.computeVertexNormals();
  mesh(figure, 'Sixteen sculpted gown pleats', robeGeo, gown);
  // Hem underside and the long front opening keep the silhouette convincing from behind.
  mesh(figure, 'Robe hem underside', new THREE.CylinderGeometry(.85, .85, .035, 80), gownDeep, [0,.93,-.035], [1,1,.52]);
  sweep('Front overlap left', [[-.12,3.25,.37],[-.16,2.7,.40],[-.18,1.9,.405],[-.2,1.0,.46]], [.08,.075,.065,.07], gownDeep, .45);
  curve('Opening stitch', [[.028,3.2,.382],[.035,2.5,.377],[.04,1.75,.41],[.035,.98,.45]], .009, gownEdge);
  curve('Hem stitching', [[-.73,.98,.20],[-.5,.965,.37],[0,.96,.435],[.5,.965,.37],[.73,.98,.20]], .008, gownEdge);
  ball('Neck', [0,3.69,.015], [.26,.34,.245], skin);

  // Orange hood: thick strips follow the shoulders, with very fine green edging.
  const ribbon = (name, outer, inner, mat) => {
    const ps = [], ids = [];
    for (let i=0;i<outer.length;i++) {
      ps.push(...outer[i], ...inner[i]);
      if (i < outer.length-1) { const n=i*2; ids.push(n,n+2,n+1,n+1,n+2,n+3); }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setIndex(ids);g.computeVertexNormals();
    const m=mat.clone();m.side=THREE.DoubleSide;
    return mesh(figure,name,g,m);
  };
  for (const s of [-1,1]) {
    const edge=[[s*.78,3.45,.23],[s*.62,3.40,.365],[s*.36,3.29,.44],[0,3.14,.465]];
    const inner=[[s*.30,3.69,.21],[s*.25,3.58,.34],[s*.16,3.47,.39],[0,3.35,.42]];
    ribbon('Satin orange academic hood',edge,inner,orange);
    curve('Fine green hood piping',edge,.013,green);
    curve('Folded satin highlight',[[s*.31,3.66,.24],[s*.22,3.53,.37],[0,3.34,.434]],.016,orangeLight);
    ribbon('Hood back drape',[[s*.76,3.46,-.24],[s*.49,3.19,-.425],[0,2.98,-.45]],[[s*.3,3.65,-.22],[s*.2,3.46,-.39],[0,3.37,-.43]],orange);
    curve('Back hood piping',[[s*.76,3.46,-.24],[s*.49,3.19,-.43],[0,2.98,-.455]],.013,green);
  }
  ball('Hood fastening', [0,3.145,.477], [.042,.045,.018], gold);

  // Crossed arms: sleeve masses join shoulders to bent elbows and opposite wrists.
  for (const s of [-1,1]) {
    sweep('Draped upper sleeve',[[s*.71,3.32,.035],[s*.86,3.04,.11],[s*.82,2.66,.21]], [.30,.33,.25],gown,1.1);
    curve('Gathered shoulder seam',[[s*.37,3.48,.17],[s*.59,3.45,.29],[s*.78,3.30,.32]],.015,gownEdge);
    for(let j=0;j<3;j++) {
      curve('Shoulder gathering',[[s*(.54+j*.075),3.40,.28],[s*(.59+j*.08),3.23,.32],[s*(.60+j*.09),3.07,.35]],.009,gownDeep);
    }
  }
  sweep('Lower crossed sleeve', [[-.82,2.69,.24],[-.58,2.53,.48],[-.20,2.61,.57],[.38,2.82,.50]], [.25,.29,.24,.17], gownDeep,1.04);
  sweep('Upper crossed sleeve', [[.82,2.76,.26],[.64,2.74,.53],[.27,2.90,.64],[-.36,2.98,.54]], [.27,.29,.25,.17], gown,1.07);
  curve('Upper sleeve fold',[[.79,2.84,.46],[.56,2.90,.71],[.22,3.04,.75],[-.20,3.08,.64]],.014,gownEdge);
  curve('Lower sleeve fold',[[-.78,2.62,.43],[-.54,2.43,.64],[-.20,2.50,.69],[.21,2.70,.62]],.011,gownEdge);
  const hand = (x,y,z,flip) => {
    const h=ball('Relaxed crossed hand',[x,y,z],[.20,.105,.11],skin);
    h.rotation.z=flip*.15;
    for(let j=0;j<4;j++) {
      const finger=ball('Sculpted finger',[x+flip*(.025+j*.048),y-.013-j*.008,z+.045],[.037,.076,.065],skin);
      finger.rotation.z=flip*.22;
      curve('Finger joint',[[x+flip*(.025+j*.048)-.019,y-.035-j*.008,z+.103],[x+flip*(.025+j*.048)+.013,y-.04-j*.008,z+.103]],.0035,skinShadow);
    }
    ball('Thumb',[x-flip*.08,y+.065,z+.04],[.085,.055,.07],skin);
  };
  hand(-.45,2.995,.54,-1);
  hand(.44,2.83,.45,1);

  // Slightly oversized head, soft jaw and ears, with a modeled friendly face.
  const headGeo=new THREE.SphereGeometry(1,64,48);
  const hp=headGeo.attributes.position;
  for(let i=0;i<hp.count;i++) {
    const y=hp.getY(i), jaw=y<-.25 ? 1-(Math.abs(y)-.25)*.15 : 1;
    hp.setXYZ(i,hp.getX(i)*.69*jaw,hp.getY(i)*.77,hp.getZ(i)*.59);
  }
  headGeo.computeVertexNormals();
  // The two unused UV seam vertices at the sphere poles have no adjacent face.
  // Give them valid unit normals as well, so the exported GLB validates cleanly.
  const headNormals=headGeo.attributes.normal;
  for(let i=0;i<headNormals.count;i++){
    if(Math.hypot(headNormals.getX(i),headNormals.getY(i),headNormals.getZ(i))<.5){
      headNormals.setXYZ(i,0,Math.sign(hp.getY(i))||1,0);
    }
  }
  mesh(figure,'Sculpted vinyl face',headGeo,skin,[0,4.28,.03]);
  for(const s of [-1,1]) {
    ball('Ear',[s*.66,4.25,.035],[.14,.205,.115],skin);
    ball('Ear concha',[s*.716,4.25,.105],[.065,.12,.035],skinShadow);
    curve('Ear helix',[[s*.72,4.15,.12],[s*.76,4.26,.13],[s*.715,4.36,.12]],.014,skin);
    ball('Warm cheek',[s*.405,4.09,.49],[.135,.065,.022],cheek);
    ball('Eye white',[s*.28,4.34,.564],[.172,.102,.057],white);
    ball('Brown iris',[s*.265,4.345,.618],[.074,.077,.021],iris);
    ball('Pupil',[s*.265,4.345,.636],[.041,.05,.013],black);
    ball('Eye catchlight',[s*.265-.018,4.372,.65],[.017,.019,.008],white);
    curve('Upper eyelid',[[s*.13,4.36,.60],[s*.26,4.434,.61],[s*.43,4.375,.54]],.014,skinShadow);
    curve('Black eyebrow',[[s*.12,4.54,.566],[s*.27,4.57,.58],[s*.44,4.525,.51]],.032,hair);
  }
  ball('Nose bridge',[0,4.255,.605],[.074,.16,.066],skin);
  ball('Soft nose tip',[0,4.18,.676],[.104,.082,.09],skin);
  for(const s of [-1,1]) ball('Nostril',[s*.065,4.145,.69],[.019,.012,.012],skinShadow);
  curve('Gentle smile',[[-.18,4.008,.539],[-.08,3.985,.568],[.045,3.987,.57],[.17,4.025,.54]],.014,lip);
  curve('Lower lip',[[-.105,3.958,.552],[0,3.947,.566],[.09,3.963,.553]],.013,skinShadow);
  ball('Chin',[0,3.83,.397],[.21,.09,.035],skin);

  // Center-parted cap of hair and individually swept tapered bangs.
  mesh(figure,'Hair silhouette',new THREE.SphereGeometry(1,48,24,0,Math.PI*2,0,1.77),hair,[0,4.35,.015],[.714,.735,.612]);
  for(const s of [-1,1]) {
    ball('Sideburn',[s*.628,4.45,.21],[.075,.23,.16],hair);
    for(let j=0;j<6;j++) {
      const start=s*(.025+j*.058), end=s*(.15+j*.084);
      sweep('Swept center-part bang',[[start,4.98-j*.018,.20],[s*(.11+j*.066),4.88-j*.015,.49],[end,4.64-j*.022,.56-j*.024],[end+s*.08,4.54-j*.025,.50-j*.03]],[.055,.09,.058,.004],j%3===0?hairLight:hair,.6);
      if(j<4) curve('Hair strand detail',[[start+s*.015,4.99-j*.018,.22],[s*(.12+j*.066),4.89-j*.015,.52],[end,4.65-j*.022,.585-j*.024]],.006,hairLight);
    }
  }

  // Real rectangular acetate frames, clear lenses and temples wrapping to the ears.
  const roundedRect=(shape,x,y,w,h,r,reverse=false)=>{
    if(reverse) {
      shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
    } else {
      shape.moveTo(x+r,y);shape.quadraticCurveTo(x,y,x,y+r);shape.lineTo(x,y+h-r);shape.quadraticCurveTo(x,y+h,x+r,y+h);shape.lineTo(x+w-r,y+h);shape.quadraticCurveTo(x+w,y+h,x+w,y+h-r);shape.lineTo(x+w,y+r);shape.quadraticCurveTo(x+w,y,x+w-r,y);shape.lineTo(x+r,y);
    }
  };
  const lensMat=new THREE.MeshPhysicalMaterial({color:'#d2e2df',roughness:.12,transparent:true,opacity:.10,metalness:0,depthWrite:false});
  for(const s of [-1,1]) {
    const frameShape=new THREE.Shape();roundedRect(frameShape,-.248,-.157,.496,.314,.065);
    const hole=new THREE.Path();roundedRect(hole,-.217,-.126,.434,.252,.043,true);frameShape.holes.push(hole);
    const frame=mesh(figure,'Rectangular black glasses',new THREE.ExtrudeGeometry(frameShape,{depth:.032,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.007}),black,[s*.286,4.345,.641]);
    frame.rotation.y=s*.065;
    const lensShape=new THREE.Shape();roundedRect(lensShape,-.216,-.125,.432,.25,.043);
    const lens=mesh(figure,'Clear glasses lens',new THREE.ShapeGeometry(lensShape),lensMat,[s*.286,4.345,.654]);lens.rotation.y=s*.065;lens.castShadow=false;
    curve('Glasses temple',[[s*.53,4.41,.62],[s*.65,4.42,.39],[s*.70,4.36,.10]],.022,black);
    ball('Glasses hinge pin',[s*.511,4.423,.682],[.012,.011,.008],gold);
  }
  curve('Glasses bridge',[[-.05,4.388,.679],[0,4.418,.699],[.05,4.388,.679]],.025,black);

  // Fabric crown and the diamond mortarboard, complete with stitching and tassel.
  const crown=mesh(figure,'Graduation cap crown',new THREE.CylinderGeometry(.48,.61,.22,64),gownDeep,[0,4.98,-.03]);
  crown.scale.z=.87;
  curve('Cap front stitching',[[-.56,4.91,.13],[-.32,4.94,.43],[0,4.96,.49],[.32,4.94,.43],[.56,4.91,.13]],.008,gownEdge);
  const board=rounded('Diamond mortarboard',[0,5.155,-.025],[1.67,.085,1.67],.025,gownDeep);
  board.rotation.y=Math.PI/4;
  const top=rounded('Mortarboard top fabric',[0,5.202,-.025],[1.61,.018,1.61],.016,gown);
  top.rotation.y=Math.PI/4;
  ball('Cap button',[0,5.24,-.025],[.075,.027,.075],black);
  const tassel=new THREE.Group();tassel.name='Gold tassel on graduate right';figure.add(tassel);
  curve('Tassel cord',[[0,5.25,0],[-.35,5.24,.24],[-.83,5.235,.35],[-.94,5.14,.37],[-.955,4.70,.38]],.017,goldThread,tassel);
  ball('Tassel knot',[-.955,4.68,.38],[.053,.068,.05],gold,tassel);
  for(let j=0;j<16;j++) {
    const a=j/16*Math.PI*2, dx=Math.cos(a)*.044,dz=Math.sin(a)*.037;
    curve('Individual gold tassel thread',[[-.955+dx*.5,4.64,.38+dz*.5],[-.96+dx,4.43,.39+dz],[-.985+dx*1.45,4.17-(j%4)*.012,.40+dz*1.3]],.007,goldThread,tassel);
  }
  return root;
}

const disposeObject = object => {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  object.traverse(node => {
    if(node.geometry) geometries.add(node.geometry);
    if(node.material) for(const m of Array.isArray(node.material)?node.material:[node.material]) materials.add(m);
  });
  for(const m of materials) for(const value of Object.values(m)) if(value?.isTexture) textures.add(value);
  textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
};

/** Transparent, event-driven scene. UI owns all labeled buttons and live regions. */
export function mountGraduateScene(container, { reducedMotion = false } = {}) {
  let disposed=false, renderer, model, canvas, resizeObserver, intersectionObserver;
  let raf=0, onscreen=true, visible=!document.hidden, yaw=-.16, targetYaw=-.16, pitch=0, targetPitch=0;
  let celebrationStart=0, drag=null, width=0, height=0, contextLost=false;
  const listeners=[], urls=new Map();
  const listen=(target,type,fn,options)=>{target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options));};
  const status=(state,message)=>{
    container.dataset.state=state;container.dataset.figureState=state;
    container.dispatchEvent(new CustomEvent('graduate-ready',{bubbles:true,detail:{state,message}}));
    container.dispatchEvent(new CustomEvent('graduate-status',{bubbles:true,detail:{state,message}}));
  };
  const download=(data,name)=>{
    const a=document.createElement('a');a.download=name;
    if(typeof data==='string') a.href=data;
    else {const url=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));a.href=url;urls.set(url,setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url);},30000));}
    a.style.display='none';document.body.append(a);a.click();a.remove();
  };
  const fallback=()=>{
    if(disposed)return;
    canvas?.remove();
    const wrapper=document.createElement('div');wrapper.dataset.figureFallback='true';
    Object.assign(wrapper.style,{width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'12px'});
    const image=document.createElement('img');image.src='/images/graduate.jpg';image.alt='Ảnh chân dung tốt nghiệp — chế độ xem ảnh thay thế mô hình 3D.';
    Object.assign(image.style,{width:'auto',maxWidth:'85%',height:'auto',maxHeight:'82%',objectFit:'contain',borderRadius:'18px'});
    const note=document.createElement('p');note.textContent='Thiết bị đang hiển thị ảnh chân dung thay cho mô hình 3D.';
    Object.assign(note.style,{fontSize:'12px',lineHeight:'1.5',textAlign:'center',maxWidth:'28em',margin:'0'});
    wrapper.append(image,note);container.append(wrapper);
    status('fallback','Không thể mở WebGL. Đang hiển thị ảnh chân dung; bạn vẫn có thể tải mô hình GLB.');
    return wrapper;
  };
  try {
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  } catch {
    const wrapper=fallback();
    return {reset(){},celebrate(){},downloadModel(){download('/models/graduate-figure.glb','graduate-figure.glb');return Promise.resolve();},dispose(){disposed=true;wrapper?.remove();}};
  }
  canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Mô hình 3D kỷ niệm tốt nghiệp. Kéo ngang hoặc dùng phím mũi tên trái, phải để xoay.');
  canvas.setAttribute('role','img');
  Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',touchAction:'pan-y',cursor:'grab'});
  container.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(31,1,.1,70);
  const target=new THREE.Vector3(0,2.63,0);
  const hemi=new THREE.HemisphereLight('#fff4df','#617c73',1.9);scene.add(hemi);
  const key=new THREE.DirectionalLight('#fff1d9',3.1);key.position.set(-3,7,5);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-3.7;key.shadow.camera.right=3.7;key.shadow.camera.top=4;key.shadow.camera.bottom=-4;
  key.shadow.camera.near=.1;key.shadow.camera.far=20;key.shadow.normalBias=.025;key.shadow.bias=-.0002;key.shadow.radius=4;
  key.target.position.set(0,2.5,0);scene.add(key,key.target);
  const fill=new THREE.DirectionalLight('#d5e5ff',1.4);fill.position.set(4,4,3);scene.add(fill);
  const rim=new THREE.DirectionalLight('#ffe1ab',2.5);rim.position.set(2,6,-4);scene.add(rim);
  model=createGraduateModel();scene.add(model);
  const figure=model.getObjectByName('Graduate');
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.ShadowMaterial({color:'#314637',opacity:.075}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.012;floor.receiveShadow=true;floor.name='Runtime contact shadow';scene.add(floor);
  // A soft radial contact patch anchors the pedestal even on devices with simpler shadows.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d');
  if(ctx){const gradient=ctx.createRadialGradient(64,64,8,64,64,64);gradient.addColorStop(0,'rgba(28,48,36,.23)');gradient.addColorStop(.6,'rgba(28,48,36,.10)');gradient.addColorStop(1,'rgba(28,48,36,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(3.8,3.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));patch.rotation.x=-Math.PI/2;patch.position.y=-.008;scene.add(patch);}
  const confetti=new THREE.Group();confetti.visible=false;scene.add(confetti);
  const confettiGeo=new THREE.BoxGeometry(.045,.075,.012);
  const confettiMats=['#e6b756','#e78e3b','#517761'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.2}));
  for(let i=0;i<26;i++){const p=new THREE.Mesh(confettiGeo,confettiMats[i%3]);p.userData.phase=i/26*Math.PI*2;p.userData.lane=i%4;confetti.add(p);}
  const canRender=()=>!disposed&&!contextLost&&onscreen&&visible&&width>0&&height>0;
  const request=()=>{if(canRender()&&!raf)raf=requestAnimationFrame(frame);};
  const renderNow=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}if(canRender())frame(performance.now());};
  let lastFrameTime=performance.now()-16;
  function frame(now){
    raf=0;if(!canRender())return;
    const delta=Math.min(Math.max((now-lastFrameTime)/1000,0),.1);lastFrameTime=now;
    yaw=reducedMotion?targetYaw:THREE.MathUtils.damp(yaw,targetYaw,18,delta);
    pitch=reducedMotion?targetPitch:THREE.MathUtils.damp(pitch,targetPitch,18,delta);
    if(Math.abs(yaw-targetYaw)<.0003)yaw=targetYaw;
    if(Math.abs(pitch-targetPitch)<.0003)pitch=targetPitch;
    let celebrating=false, spin=0;
    figure.position.y=0;figure.rotation.z=0;
    if(celebrationStart){
      const t=Math.min((now-celebrationStart)/1800,1);celebrating=t<1;
      spin=Math.PI*2*(1-Math.pow(1-t,3));
      figure.position.y=Math.sin(t*Math.PI)*.18;
      figure.rotation.z=Math.sin(t*Math.PI*4)*.025*(1-t);
      confetti.visible=celebrating;
      confetti.children.forEach((p,i)=>{const a=p.userData.phase+t*1.4, r=1.1+Math.sin(t*Math.PI)*.55;p.position.set(Math.cos(a)*r,1.2+p.userData.lane*.9+Math.sin(t*Math.PI)*1.5-t*1.5,Math.sin(a)*r);p.rotation.set(t*7+i,t*5+i,t*9+i);p.scale.setScalar(Math.sin(t*Math.PI));});
      if(!celebrating){celebrationStart=0;spin=0;figure.position.y=0;figure.rotation.z=0;confetti.visible=false;}
    }
    model.rotation.y=yaw+spin;
    camera.position.set(0,target.y+Math.sin(.10+pitch)*camera.userData.distance,Math.cos(.10+pitch)*camera.userData.distance);camera.lookAt(target);
    renderer.render(scene,camera);
    if(celebrating||Math.abs(yaw-targetYaw)>.0003||Math.abs(pitch-targetPitch)>.0003)request();
  }
  const resize=()=>{
    const rect=container.getBoundingClientRect();width=rect.width;height=rect.height;
    if(width<=0||height<=0)return;
    camera.aspect=width/height;
    const halfHeight=2.99, halfWidth=1.55;
    const v=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    camera.userData.distance=Math.max(halfHeight/v,halfWidth/(v*camera.aspect))+.35;
    camera.updateProjectionMatrix();renderer.setSize(width,height,false);renderNow();
  };
  const endDrag=event=>{if(drag?.id!==event.pointerId)return;drag=null;canvas.style.cursor='grab';if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);};
  listen(container,'keydown',event=>{
    if(event.target!==container&&event.target!==canvas)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();targetYaw+=(event.key==='ArrowLeft'?-1:1)*.22;request();
    }else if(event.key==='Home'){
      event.preventDefault();targetYaw=-.16;targetPitch=0;request();
    }
  });
  listen(canvas,'pointerdown',event=>{
    if(event.isPrimary===false||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:targetYaw,pitch:targetPitch,captured:event.pointerType!=='touch'};
    if(drag.captured){canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';}
  });
  listen(canvas,'pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.captured){
      if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>7){drag=null;return;}
      if(Math.abs(dx)<7)return;
      drag.captured=true;canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';
    }
    targetYaw=drag.yaw+dx*.009;
    if(event.pointerType!=='touch')targetPitch=THREE.MathUtils.clamp(drag.pitch+dy*.0025,-.15,.23);
    request();
  });
  listen(canvas,'pointerup',endDrag);listen(canvas,'pointercancel',endDrag);listen(canvas,'lostpointercapture',()=>{drag=null;canvas.style.cursor='grab';});
  listen(document,'visibilitychange',()=>{visible=!document.hidden;if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}if(visible)renderNow();});
  let fallbackWrapper;
  listen(canvas,'webglcontextlost',event=>{event.preventDefault();contextLost=true;if(raf)cancelAnimationFrame(raf);raf=0;fallbackWrapper=fallback();});
  if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);}else listen(window,'resize',resize);
  if(typeof IntersectionObserver!=='undefined'){intersectionObserver=new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;if(!onscreen&&raf){cancelAnimationFrame(raf);raf=0;}if(onscreen)renderNow();},{rootMargin:'80px'});intersectionObserver.observe(container);}
  resize();status('ready','Mô hình 3D cách điệu đã sẵn sàng. Kéo ngang để xoay.');
  return {
    reset(){if(disposed)return;targetYaw=-.16;targetPitch=0;celebrationStart=0;confetti.visible=false;if(reducedMotion){yaw=targetYaw;pitch=targetPitch;}request();},
    celebrate(){if(disposed||contextLost)return;if(reducedMotion){status('ready','Chúc mừng tốt nghiệp! Hiệu ứng chuyển động đã tắt theo tùy chọn của bạn.');request();return;}celebrationStart=performance.now();request();},
    async downloadModel(){
      if(disposed)return;
      status(contextLost?'fallback':'ready','Đang chuẩn bị mô hình GLB…');
      const copy=model.clone(true);copy.rotation.set(0,0,0);
      const f=copy.getObjectByName('Graduate');f.position.y=0;f.rotation.set(0,0,0);
      try {const data=await new GLTFExporter().parseAsync(copy,{binary:true,onlyVisible:true});if(!disposed){download(data,'graduate-figure.glb');status(contextLost?'fallback':'ready','Đã tải mô hình graduate-figure.glb.');}}
      catch(error){if(!disposed){status(contextLost?'fallback':'ready','Đang tải bản GLB đã chuẩn bị sẵn.');download('/models/graduate-figure.glb','graduate-figure.glb');}console.warn('Graduate GLB export used the prebuilt model.',error);}
    },
    dispose(){
      if(disposed)return;disposed=true;if(raf)cancelAnimationFrame(raf);
      if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      listeners.forEach(off=>off());resizeObserver?.disconnect();intersectionObserver?.disconnect();
      for(const [url,timer] of urls){clearTimeout(timer);URL.revokeObjectURL(url);}urls.clear();
      disposeObject(scene);key.shadow.dispose();renderer.renderLists.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();fallbackWrapper?.remove();
    }
  };
}
