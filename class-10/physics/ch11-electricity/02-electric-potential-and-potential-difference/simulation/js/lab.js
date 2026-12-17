
(function(){
'use strict';

const $=id=>document.getElementById(id);

const s={
  w:36,
  q:6
};

const fmt=n=>Number(n.toFixed(2)).toString();
const V=()=>s.w/s.q;
const vec=p=>new THREE.Vector3(...p);

const canvas=$('model');

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x111827);

const camera=new THREE.PerspectiveCamera(38,1,.1,100);
const home=new THREE.Vector3(5,7.5,12);

camera.position.copy(home);

const renderer=new THREE.WebGLRenderer({
  canvas,
  antialias:true
});

scene.add(
  new THREE.HemisphereLight(0xffffff,0x607080,2)
);

const sun=new THREE.DirectionalLight(0xffffff,2);
sun.position.set(4,8,6);
scene.add(sun);

const root=new THREE.Group();
scene.add(root);

const controls=new THREE.OrbitControls(camera,canvas);

let beads=[];
let tick=()=>{};


// MATERIALS

const mat=(c,extra)=>new THREE.MeshStandardMaterial(
  Object.assign({
    color:c,
    roughness:.4,
    metalness:.1
  },extra)
);

const glass=(c,o)=>mat(c,{
  transparent:true,
  opacity:o,
  depthWrite:false
});


// 3D OBJECT HELPERS

function mesh(g,m,x,y,z){
  const o=new THREE.Mesh(g,m);
  o.position.set(x,y,z);
  root.add(o);
  return o;
}

const box=(x,y,z,a,b,c,m)=>
  mesh(new THREE.BoxGeometry(a,b,c),m,x,y,z);

const ball=(x,y,z,r,m)=>
  mesh(new THREE.SphereGeometry(r,20,14),m,x,y,z);

function rod(a,b,r,m){

  const p=vec(a);
  const q=vec(b);

  const d=q.clone().sub(p);

  const o=mesh(
    new THREE.CylinderGeometry(
      r,r,d.length(),16
    ),
    m,0,0,0
  );

  o.position.copy(p).add(q).multiplyScalar(.5);

  o.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,1,0),
    d.normalize()
  );

  return o;
}

const wires=(p,m,r=.055)=>
  p.slice(1).forEach((b,i)=>
    rod(p[i],b,r,m)
  );


// TEXT LABELS

function label(text,x,y,z,width=1.3){

  const c=document.createElement('canvas');
  const g=c.getContext('2d');

  c.width=480;
  c.height=96;

  g.fillStyle='#ffffff';
  g.fillRect(4,8,472,80);

  g.fillStyle='#002147';
  g.font='700 36px system-ui,sans-serif';
  g.textAlign='center';
  g.textBaseline='middle';

  g.fillText(text,240,49,450);

  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;

  const sp=new THREE.Sprite(
    new THREE.SpriteMaterial({
      map:t,
      transparent:true,
      depthTest:false
    })
  );

  sp.position.set(x,y,z);
  sp.scale.set(width,width/5,1);

  root.add(sp);
}


// MOVING CHARGES

function flow(path,count,color,r){

  const pts=path.map(vec);
  const len=[0];

  for(let i=1;i<pts.length;i++){

    len[i]=len[i-1]+
      pts[i].distanceTo(pts[i-1]);

  }

  const total=len[len.length-1];

  for(let j=0;j<count;j++){

    const particleMaterial=mat(color,{
      emissive:color,
      emissiveIntensity:.5
    });

    const particle=ball(
      0,0,0,
      r,
      particleMaterial
    );

    beads.push({

      o:particle,

      pts:pts,
      len:len,
      total:total,

      d:j/count*total

    });

  }
}


// ELECTRIC CIRCUIT

function circuit(){

  const y=.2;

  // Red wire material
  const wire=mat(0xc73532,{
    roughness:.35,
    metalness:.15
  });

  // Black wire material
  const ret=mat(0x111111,{
    roughness:.35,
    metalness:.15
  });

  const dark=mat(0x17191d);
  const steel=mat(0x98a4b0);
  const meter=mat(0x1f74d6);


  // CIRCUIT BASE

  box(
    0,-.24,0,
    8.2,.32,5.4,
    mat(0xd4c29f)
  );


  // BATTERY

  box(
    0,.12,-1.6,
    1.5,.18,.9,
    dark
  );

  [-.35,.35].forEach((x,i)=>{

    rod(
      [x,.2,-1.6],
      [x,.68,-1.6],
      .22,
      mat(i?0x17191d:0xb7252d)
    );

    rod(
      [x,.66,-1.6],
      [x,.76,-1.6],
      .08,
      steel
    );

  });

  label(
    'Battery (cell)',
    0,1.2,-1.6
  );


  // ELECTRIC BULB

  box(
    0,.05,.3,
    .9,.14,.7,
    dark
  );

  rod(
    [0,.12,.3],
    [0,.48,.3],
    .16,
    steel
  );

  const glow=mat(0xffc838,{
    emissive:0xffb622,
    emissiveIntensity:1
  });

  const core=ball(
    0,.68,.3,
    .22,
    glow
  );

  const halo=ball(
    0,.68,.3,
    .38,
    new THREE.MeshBasicMaterial({
      color:0xffc64a,
      transparent:true,
      opacity:.3,
      depthWrite:false
    })
  );

  const light=new THREE.PointLight(
    0xffbd45,1,3
  );

  light.position.set(0,.8,.3);
  root.add(light);

  label(
    'Lamp',
    0,1.3,.3,.8
  );


  // CLOSED CIRCUIT CONNECTIONS

  const loop=[

    [-.35,.76,-1.6],

    [-3,y,-1.6],

    [-3,y,.3],

    [-1.2,y,.3],

    [0,y,.3],

    [1.2,y,.3],

    [3,y,.3],

    [3,y,-1.6],

    [.35,.76,-1.6]

  ];


  // RED WIRE SECTION

  wires(
    loop.slice(0,5),
    wire
  );


  // BLACK WIRE SECTION

  wires(
    loop.slice(4),
    ret
  );


  // RED AND BLUE MOVING CHARGES

  flow(
    loop.concat([loop[0]]),
    22,
    0xdc143c,
    .08
  );


  // REFERENCE POINTS

  ball(
    -1.2,y,.3,
    .14,
    mat(0xffc20e)
  );

  ball(
    1.2,y,.3,
    .14,
    mat(0xffc20e)
  );

  label(
    'A: higher potential',
    -2.1,.75,.3,1.6
  );

  label(
    'B: lower potential',
    2.1,.75,.3,1.6
  );


  // VOLTMETER IN PARALLEL

  wires(
    [
      [-1.2,y,.3],
      [-1.2,y,1.8],
      [-.5,y,1.8]
    ],
    meter,
    .04
  );

  wires(
    [
      [1.2,y,.3],
      [1.2,y,1.8],
      [.5,y,1.8]
    ],
    meter,
    .04
  );


  rod(
    [0,.05,1.8],
    [0,.35,1.8],
    .55,
    dark
  );

  rod(
    [0,.35,1.8],
    [0,.39,1.8],
    .46,
    mat(0xffffff)
  );


  // VOLTMETER NEEDLE

  const needle=new THREE.Group();

  needle.position.set(
    0,.43,1.95
  );

  root.add(needle);

  const hand=new THREE.Mesh(
    new THREE.BoxGeometry(.035,.02,.46),
    mat(0xdc143c)
  );

  hand.position.z=-.23;

  needle.add(hand);

  label(
    'Voltmeter (0-120 V)',
    0,.95,2.2,1.6
  );


  // DYNAMIC BULB AND VOLTMETER

  tick=()=>{

    const k=Math.min(1,V()/36);

    glow.emissiveIntensity=.05+2*k;

    light.intensity=3*k;

    halo.material.opacity=.3*k;

    core.scale.setScalar(.8+.3*k);

    needle.rotation.y=
      (60-120*Math.min(1,V()/120))
      *Math.PI/180;

  };

}


// REBUILD CIRCUIT

function build(){

  while(root.children.length){

    const o=root.children.pop();

    root.remove(o);

    if(o.geometry){
      o.geometry.dispose();
    }

    if(o.material){

      if(o.material.map){
        o.material.map.dispose();
      }

      o.material.dispose();

    }

  }

  beads=[];

  circuit();

}


// CALCULATIONS AND UI

function update(){

  const v=fmt(V());

  $('wOut').textContent=
  $('wRead').textContent=s.w+' J';

  $('qOut').textContent=
  $('qRead').textContent=s.q+' C';

  $('vRead').textContent=v+' V';

  $('eRead').textContent=v+' J/C';

  $('formula').textContent=
    'V = W/Q = '+
    s.w+' J / '+
    s.q+' C = '+
    v+' V';


  $('notice').textContent=

    s.w===0

    ?'No work is done, so the potential difference is zero.'

    :'Each coulomb transfers '+
      v+
      ' J of energy between A and B. A higher potential difference produces a greater energy transfer per coulomb.';

  tick();

}


// RESPONSIVE CANVAS

function resize(){

  const r=canvas.parentElement.getBoundingClientRect();

  const w=Math.max(1,r.width);
  const h=Math.max(1,r.height);

  renderer.setPixelRatio(
    Math.min(devicePixelRatio||1,2)
  );

  renderer.setSize(w,h,false);

  camera.aspect=w/h;

  camera.zoom=Math.min(
    1,
    camera.aspect/1.2
  );

  camera.updateProjectionMatrix();

}


// WORK AND CHARGE SLIDERS

['w','q'].forEach(id=>{

  $(id).addEventListener('input',e=>{

    s[id]=Number(e.target.value);

    update();

  });

});


// CAMERA CONTROLS

document.querySelectorAll('[data-view]').forEach(b=>{

  b.addEventListener('click',()=>{

    const a=b.dataset.view;

    if(a==='reset'){

      camera.position.copy(home);

    }
    else{

      camera.position
        .sub(controls.target)
        .multiplyScalar(a==='in'?.82:1.22)
        .clampLength(
          controls.minDistance,
          controls.maxDistance
        )
        .add(controls.target);

    }

    controls.update();

  });

});


// SHOW AND HIDE ANSWER

$('show').addEventListener('click',()=>{

  const open=$('answer').hidden;

  $('answer').hidden=!open;

  $('show').setAttribute(
    'aria-expanded',
    String(open)
  );

  $('show').textContent=
    open?'Hide Answer':'Show Answer';

});


// RESIZE OBSERVER

window.addEventListener(
  'resize',
  resize
);

if('ResizeObserver' in window){

  new ResizeObserver(resize)
    .observe(canvas.parentElement);

}


// PARTICLE ANIMATION

let last=performance.now();

function animate(now){

  requestAnimationFrame(animate);

  const dt=Math.min(
    Math.max(0,now-last)/1000,
    .05
  );

  last=now;

  const speed=V()
    ?Math.min(3.5,.45*Math.sqrt(V()))
    :0;


  beads.forEach(b=>{

    // Move particle
    b.d=(b.d+dt*speed)%b.total;

    let k=1;

    while(
      k<b.len.length-1 &&
      b.len[k]<b.d
    ){
      k++;
    }

    const span=
      b.len[k]-b.len[k-1];

    const progress=span
      ?(b.d-b.len[k-1])/span
      :0;

    b.o.position.copy(
      b.pts[k-1]
    ).lerp(
      b.pts[k],
      progress
    );


    // CHANGE PARTICLE COLOUR
    // Segments 1-4: RED WIRE
    // Segments 5-8: BLACK WIRE
    // Segment 9: Battery connection

    const isBlackWire=
      k>=5 && k<=8;

    const chargeColor=
      isBlackWire
        ?0x168bff
        :0xdc143c;

    b.o.material.color.setHex(
      chargeColor
    );

    b.o.material.emissive.setHex(
      chargeColor
    );

  });


  controls.update();

  renderer.render(
    scene,
    camera
  );

}


// INITIALIZE

resize();

build();

update();

requestAnimationFrame(animate);

})();
