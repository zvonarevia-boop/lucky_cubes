// One metre per world unit. All rigid parts sharing a finish are batched.
function makeCar(paint,accent,num,variant=0,lod=false){
  const T=THREE, car=new T.Group(), wheels=[], tau=Math.PI*2;
  const mat=(color,metalness=.1,roughness=.45,props={})=>
    new T.MeshStandardMaterial({color,metalness,roughness,...props});
  const body=mat(paint,.31,.195), trim=mat(accent,.24,.25),
    cf=mat(0x161b22,.46,.39), tyre=mat(0x18181b,.06,.65),
    metal=lod?cf:mat(0x657185,.81,.24), gold=mat(0xffcb25,.25,.35),
    glass=lod?cf:mat(0x152744,.7,.1), white=lod?trim:mat(0xfafdfd,.18,.23),
    brake=mat(0xff1837,.15,.3,{emissive:0xff0011,emissiveIntensity:.5});
  const V=(...a)=>new T.Vector3(...a), batches=new Map();
  function add(g,m,x=0,y=0,z=0){
    if(!batches.has(m))batches.set(m,[]);
    batches.get(m).push(g.translate(x,y,z));
  }
  function finish(parent){
    for(const [m,gs] of batches){
      const p=[],n=[],uv=[],ix=[];
      for(const g of gs){
        const off=p.length/3, a=g.attributes;
        for(let i=0;i<a.position.array.length;i++){p.push(a.position.array[i]);n.push(a.normal.array[i]);}
        if(m.map)uv.push(...a.uv.array);
        const ids=g.index?.array;
        for(let i=0;i<(ids?.length||a.position.count);i++)ix.push(off+(ids?ids[i]:i));
        g.dispose();
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      if(m.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(ix);
      const mesh=new T.Mesh(g,m);
      mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
    }
    batches.clear();
  }
  function box(m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz),m,x,y,z);
  }
  function egg(m,x,y,z,w,h,d){
    add(new T.SphereGeometry(1,lod?8:20,lod?5:12).scale(w,h,d),m,x,y,z);
  }
  function rod(m,a,b,r,r2=r){
    let u=V(...a),v=V(...b),dir=v.clone().sub(u);
    const g=new T.CylinderGeometry(r2,r,dir.length(),lod?6:10);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
    add(g,m,...u.lerp(v,.5).toArray());
  }
  // Bodywork lofts, each station = [longitudinal position, half-width, floor, crest, x offset].
  function shell(m,stations,power=.7){
    const count=lod?10:28, pos=[],idx=[],f=a=>Math.sign(a)*Math.abs(a)**power;
    for(const [z,w,b,t,x=0] of stations){
      let j=pos.length/3;
      for(let i=0;i<count;i++){
        const a=tau*i/count;
        pos.push(x+w*f(Math.cos(a)),(t+b+(t-b)*f(Math.sin(a)))*.5,z);
        if(j){let k=j+i,h=j+(i+1)%count;idx.push(k-count,h-count,k,k,h-count,h);}
      }
    }
    const j=pos.length/3-count;
    for(let i=2;i<count;i++)idx.push(0,i,i-1,j,j+i-1,j+i);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();add(g,m);
  }
  const spec = variant % 3;
  const canvas=document.createElement('canvas'),s=lod?.25:1;
  canvas.width=1024*s;canvas.height=512*s;
  const c=canvas.getContext('2d'); c.scale(s,s);c.textAlign='center';c.textBaseline='middle';
  function print(t,x,y,size,color,stretch=1){
    c.save();c.translate(x,y);c.scale(stretch,1);c.fillStyle=color;
    c.font='italic 1000 '+size+'px Arial,sans-serif';c.fillText(t,0,0,(y<130?640:x<200?215:680)/stretch);c.restore();
  }
  c.fillStyle='#11161f';c.fillRect(0,0,1024,128);
  c.fillStyle=accent;
  for(let x of [36,94,838,896]){c.beginPath();c.moveTo(x,128);c.lineTo(x+66,0);c.lineTo(x+103,0);c.lineTo(x+37,128);c.fill();}
  print('V O L T',503,68,95,'white',1.45);
  print(String(num).padStart(2,'0'),120,259,155,'white',1.1);
  print('VOLT',621,254,149,'#fff',1.55);

  let map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const label=mat(0xffffff,.07,.45,{map,alphaTest:.35});
  function decal(x,y,z,w,h,rx,ry,rect){
    const g=new T.PlaneGeometry(w,h).rotateX(rx).rotateY(ry),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+uv.getX(i)*rect[2])/1024,1-(rect[1]+(1-uv.getY(i))*rect[3])/512);
    add(g,label,x,y,z);
  }

  // Slick tyres with smoothly rounded shoulders, wheel nuts and recessed rims.
  for(const z of [-1.57,1.68]){
    const rear=z>0,w=rear?.203:.166,x=rear?.86:.865,rad=rear?.364:.356;
    for(const side of [-1,1]){
      const group=new T.Group();
      const profile=[[.214,-w],[rad-.045,-w],[rad-.016,-w+.011],[rad-.004,-w+.03],[rad,-w+.065],[rad,w-.065],[rad-.004,w-.03],[rad-.016,w-.011],[rad-.045,w],[.214,w],[.214,-w]];
      add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),lod?16:44).rotateZ(-Math.PI/2),tyre);
      const edge=side*(w+.002);
      function rim(m,r,d,at=edge){
        add(new T.TorusGeometry(r,d,lod?3:6,lod?20:52).rotateY(Math.PI/2),m,at,0,0);
      }
      rim(gold,.293,.007);
      rod(lod?tyre:cf,[-w+.01,0,0],[w-.01,0,0],.221);
      if(!lod){
        rim(metal,.21,.008);rim(tyre,.315,.003);rim(tyre,.245,.004);
        for(let i=0;i<10;i++){
          const a=tau*i/10;
          box(cf,edge,.123*Math.cos(a),.123*Math.sin(a),.02,.18,.022,a);
          box(metal,edge+side*.011,.125*Math.cos(a),.125*Math.sin(a),.002,.145,.004,a);
        }
        rod(metal,[edge,0,0],[edge+side*.027,0,0],.07,.052);
        rod(gold,[edge+side*.024,0,0],[edge+side*.034,0,0],.031);
        for(let k=0;k<2;k++){
          for(let i=-4;i<=4;i++){
            const a=k*Math.PI+i*.08;
            box(gold,edge,.265*Math.cos(a),.265*Math.sin(a),.004,.016,i%3?.015:.009,a);
          }
        }
      }
      finish(group);group.position.set(side*x,rad,z);
      wheels.push(group);car.add(group);
    }
  }

  // Monocoque, cockpit tub, sculpted nose and upper airbox.
  box(cf,0,.096,.52,1.72,.068,2.4);
  shell(body,[[-2.63,.068,.172,.242],[-2.52,.118,.15,.302],[-2.22,.136,.18,.338],[-1.45,.177,.235,.473],[-.91,.236,.145,.547],[-.65,.296,.113,.585],[-.31,.325,.112,.526],[.18,.316,.114,.571],[.55,.29,.118,.654],[1.32,.19,.15,.47],[2.08,.105,.17,.356]]);
  shell(trim,[[-2.61,.031,.24,.257],[-2.51,.045,.30,.311],[-2.22,.044,.33,.346],[-1.7,.029,.419,.44],[-1.24,.008,.496,.516]]);
  decal(0,.516,-1.25,.25,.267,-1.709,0,[0,132,251,242]);
  egg(cf,0,.554,-.123,.266,.088,.47);
  shell(body,[[.115,.11,.524,.776],[.22,.162,.52,1.054],[.348,.179,.488,1.078],[.52,.179,.441,1.036],[.83,.158,.345,.926],[1.33,.102,.287,.709],[1.76,.054,.285,.551],[1.99,.023,.303,.44]],.84);
  egg(cf,0,.917,.212,.118,.099,.053);
  box(cf,0,1.087,.342,.038,.077,.054);
  box(gold,0,1.132,.342,.214,.029,.054);
  shell(trim,[[.48,.016,.978,1.055],[.75,.017,.899,1.002],[1.62,.014,.556,.747],[1.68,.012,.563,.659]]);
  egg(white,0,.727,-.104,.151,.184,.174);
  egg(gold,0,.798,-.105,.145,.126,.168);
  egg(glass,0,.756,-.167,.156,.078,.135);
  rod(cf,[0,.57,-.61],[0,.785,-.47],.023);
  for(let side of [-1,1]){
    const x=side;
    let prev=[0,.785,-.47];
    for(let i=1;i<=7;i++){
      const a=i/7*1.65,p=[.244*x*Math.sin(a),.785+.016*Math.sin(a),-.47+.423*(1-Math.cos(a))];
      rod(cf,prev,p,.022);prev=p;
    }
    rod(cf,prev,[.269*x,.599,.263],.024,.053);
    rod(cf,[x*.26,.545,-.478],[x*.498,.683,-.51],.014);
    egg(body,.519*x,.682,-.505,.104,.043,.061);
    if(!lod)egg(metal,.519*x,.68,-.46,.079,.031,.013);
    // Sidepods with undercuts and tapered coke-bottle rear.
    const extra=spec*.024;
    shell(body,[[-.56,.258,.302,.476,.515*x],[-.485,.304,.238,.576,.532*x],[-.27,.33,.199,.613+extra,.531*x],[.04,.342,.179,.623+extra,.524*x],[.43,.322,.155,.596,.514*x],[.77,.273,.139,.532,.462*x],[1.12,.224,.128,.454,.352*x],[1.56,.127,.144,.364,.26*x],[1.875,.079,.16,.297,.169*x]],.54);
    egg(cf,.54*x,.407,-.559,.21,.078,.027);
    if(spec===1){
      shell(trim,[[-.395,.018,.553,.606,.544*x],[-.27,.086,.596,.643,.54*x],[.04,.082,.625,.654,.51*x],[.43,.052,.56,.61,.471*x],[.77,.013,.501,.54,.39*x]]);
      box(trim,.983*x,.287,-2.324,.08,.019,.485,-.069);
    }
    if(spec===2){
      shell(cf,[[-.465,.025,.544,.596,.562*x],[-.27,.142,.578,.674,.538*x],[.04,.14,.609,.684,.53*x],[.43,.113,.566,.626,.487*x],[.77,.065,.491,.553,.414*x],[1.08,.015,.43,.472,.345*x]]);
      box(trim,.78*x,.212,-2.28,.071,.019,.424,-.295);
    }
    shell(trim,[[-.483,.01,.46,.51,.832*x],[-.27,.016,.476,.539,.85*x],[.04,.015,.496,.55,.853*x],[.43,.019,.443,.493,.825*x],[.77,.026,.338,.41,.725*x],[1.22,.013,.21,.233,.509*x]]);
    decal(.871*x,.392,-.017,.614,.152,0,x*Math.PI/2,[264,132,744,240]);
    box(cf,.865*x,.141,.32,.034,.101,1.9);
    box(trim,.884*x,.164,.269,.006,.02,1.613);
    if(!lod)for(let i=0;i<6;i++)box(cf,.515*x,.616+extra-.009*i,.205+.048*i,.245,.016,.019,.07,x*.13);
    for(const z of [-1.57,1.68]){
      for(let y of [.22,.426]){
        for(let dz of [-.369,.381]){
          rod(cf,[x*.115,y,z+dz],[x*.79,.35+(y-.32)*.88,z],.024,.018);
        }
      }
      rod(metal,[x*.181,.467,z+.119],[x*.706,.228,z],.017);
    }
    // Front cascade and tip plates.
    box(body,x*.17,.173,-2.333,.047,.155,.211);
    box(spec===2?cf:body,x*1.005,.183,-2.344,.026,.245,.553,-.069);
    box(trim,x*1.022,.272,-2.343,.012,.037,.521,-.069);
    for(let i=0;i<3;i++)box(i===2?trim:cf,.588*x,.111+i*.063,-2.462+i*.157,.852,.021,.205,-.265-i*.06,.047*x);
    // Rear suspension, diffuser and wing pylons.
    box(cf,.126*x,.526,2.036,.042,.57,.119,.176);
    rod(metal,[x*.456,.268,1.924],[x*.454,.505,2.256],.018);
    box(cf,x*.531,.755,2.208,.037,.542,.553,-.033);
    box(spec===2?trim:body,x*.551,.817,2.21,.009,.42,.535,-.033);
    box(trim,x*.556,.644,2.22,.011,.041,.508,-.033);
    decal(x*.558,.837,2.216,.282,.242,0,x*Math.PI/2,[0,132,251,242]);
    if(!lod)for(let i=0;i<4;i++)box(cf,x*(.177+i*.132),.143,2.051,.019,.207,.599,-.089);
    rod(metal,[.136*x,.42,1.879],[.136*x,.458,2.217],.059);
    rod(cf,[.136*x,.457,2.206],[.136*x,.46,2.224],.047);
  }
  box(cf,0,.076,-2.441,2.025,.041,.416,-.086);
  box(body,0,.067,-2.623,2.031,.034,.059,-.075);
  box(cf,0,.207,2.02,1.161,.065,.66,-.16);
  box(cf,0,.367,2.224,1.058,.031,.184,-.298);
  box(cf,0,.754,2.187,1.022,.079,.466,-.21);
  box(cf,0,.921,2.368,1.038,.171,.16,-.107);
  box(trim,0,1.003,2.359,1.045,.019,.185,-.107);
  decal(0,.912,2.451,1.03,.14,-.107,0,[0,2,1024,124]);
  box(cf,0,.259,2.346,.162,.302,.099);
  for(let i=0;i<5;i++) box(brake,0,.183+.041*i,2.402,.107,.027,.014);
  finish(car);
  car.userData={wheels,brake};
  return car;
}
