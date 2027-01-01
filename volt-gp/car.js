// One metre per world unit. All rigid parts sharing a finish are batched.
function makeCar(paint,accent,num,variant=0,lod=false,id=-1){
  const T=THREE, car=new T.Group(), wheels=[], tau=Math.PI*2;
  const kind=cars[id]?.[8]||'',word=cars[id]?.[9]||'VOLT',retro=kind==='classic',hyper=kind==='hyper',old=kind==='lotus';
  const mat=(color,metalness=.1,roughness=.45,props={})=>
    new T.MeshStandardMaterial({color,metalness,roughness,...props});
  const body=mat(paint,.31,.195), trim=mat(accent,.24,.25),
    cf=mat(0x161b22,.46,.39), tyre=mat(0x18181b,.06,.65),
    metal=lod?cf:mat(0x657185,.81,.24), gold=mat(0xffcb25,.25,.35),
    glass=lod?cf:mat(0x152744,.7,.1), white=lod?trim:mat(0xfafdfd,.18,.23),
    brake=mat(0xff1837,.15,.3,{emissive:0xff0011,emissiveIntensity:.5});
  const rings=mat(({classic:0x262427,lotus:0xf9eacf,will:0xffffff,silver:0x05dbcf,env:0x79ff1c,audi:0xff3516,spark:0xeaeaea,gravity:0x77c8fc,hyper:0x262739})[kind]||0xffcb25,.25,.4);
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
  print(kind?word:'V O L T',503,68,95,'white',1.45);
  print(String(num).padStart(2,'0'),120,259,155,'white',1.1);
  print(word,621,254,149,'#fff',1.55);

  let map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const label=mat(0xffffff,.07,.45,{map,alphaTest:.35});
  function decal(x,y,z,w,h,rx,ry,rect){
    const g=new T.PlaneGeometry(w,h).rotateX(rx).rotateY(ry),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+uv.getX(i)*rect[2])/1024,1-(rect[1]+(1-uv.getY(i))*rect[3])/512);
    add(g,label,x,y,z);
  }

  // Slick tyres with smoothly rounded shoulders, wheel nuts and recessed rims.
  for(const z of (retro?[-1.27,1.32]:old?[-1.48,1.56]:[-1.57,1.68])){
    const rear=z>0,w=retro?.115:old&&rear?.254:rear?.203:.166,x=retro?.763:old&&rear?.833:rear?.86:.865,rad=rear?.364:.356;
    for(const side of [-1,1]){
      const group=new T.Group();
      const profile=[[.214,-w],[rad-.045,-w],[rad-.016,-w+.011],[rad-.004,-w+.03],[rad,-w+.065],[rad,w-.065],[rad-.004,w-.03],[rad-.016,w-.011],[rad-.045,w],[.214,w],[.214,-w]];
      add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),lod?16:44).rotateZ(-Math.PI/2),tyre);
      const edge=side*(w+.002);
      function rim(m,r,d,at=edge){
        add(new T.TorusGeometry(r,d,lod?3:6,lod?20:52).rotateY(Math.PI/2),m,at,0,0);
      }
      rim(rings,.293,kind?.009:.007);
      rod(lod?tyre:cf,[-w+.01,0,0],[w-.01,0,0],.221);
      if(!lod){
        rim(metal,.21,.008);rim(tyre,.315,.003);rim(tyre,.245,.004);
        for(let i=0;i<(retro?24:10);i++){
          const a=tau*i/(retro?24:10);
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
      if(hyper||kind==='audi'||kind==='papaya'){
        rod(kind==='audi'?trim:cf,[edge,0,0],[edge+side*.033,0,0],.204);
        rod(metal,[edge+.033*side,0,0],[edge+side*.052,0,0],.048);
        if(kind==='papaya'){
          const paints=[mat(0xff2642),mat(0xfacd00),mat(0x038bef),mat(0x00c04f)];
          for(let j=0;j<4;j++)add(new T.TorusGeometry(.164,.03,5,10,Math.PI*.49).rotateZ(j*Math.PI/2).rotateY(Math.PI/2),paints[j],edge+side*.044,0,0)
        }
        if(kind==='audi')for(let j=-8;j<=8;j++)box(cf,edge+side*.034,.022*j*.84,.022*j*.54,.003,.006,2*Math.sqrt(.04-(.022*j)**2),.57)
      }
      if(kind==='silver'||kind==='env'||old||retro)rim(retro?metal:old?trim:rings,.209,.017,edge+side*.014);
      finish(group);group.position.set(side*x,rad,z);
      wheels.push(group);car.add(group);
    }
  }

  // Distinct body families share a chassis coordinate system and wheel pivots.
  const teal=mat(0x55ebfd,.45,.2),warm=mat(0xffcd6c,.5,.32);
  const lamp=mat(0xcedce8,.45,.16,{emissive:0xd9f4ff,emissiveIntensity:0});
  const fogLamp=mat(0xffc46a,.35,.3,{emissive:0xffb741,emissiveIntensity:0});
  const lightX=retro?.314:hyper?.796:.82,lightY=retro?.52:hyper?.56:.206,lightZ=retro?-2.143:hyper?-2.02:-2.518;
  function driver(height,open=false){
    egg(cf,0,height-.15,-.015,.29,.135,.48);
    egg(open?white:gold,0,height+.055,-.05,.172,.208,.18);
    egg(glass,0,height+.055,-.118,.18,.085,.136);
    for(let d of [-1,1]){
      rod(open?white:body,[d*.16,height-.075,.02],[d*.167,height-.118,-.27],.051);
      egg(cf,d*.157,height-.124,-.293,.062,.06,.052);
    }
    if(!open){
      for(let d of [-1,1]){
        let a=[0,height+.1,-.48];
        for(let i=1;i<=7;i++){const t=i*.23,b=[.265*d*Math.sin(t),height+.13,-.48+.485*(1-Math.cos(t))];rod(cf,a,b,.023);a=b}
        rod(cf,a,[d*.25,height-.128,.245],.025,.046)
      }
      rod(cf,[0,height-.12,-.565],[0,height+.105,-.48],.026)
    }
  }
  function link(d,z){
    for(let v of [-1,1])for(let y of [.205,.425])rod(metal,[.25*d,y,z+v*.345],[.81*d,.347,z],.024);
  }
  function custom(){
    if(kind==='classic'){
      // Open 1950s cigar body, painted inlet, gold separating band, rolled tail.
      shell(body,[[-1.88,.455,.153,.783],[-1.46,.536,.122,.869],[-.65,.568,.116,.884],[-.39,.564,.128,.767],[.2,.553,.135,.72],[.64,.527,.141,.771],[1.33,.435,.229,.779],[1.88,.28,.324,.678],[2.074,.095,.426,.585],[2.123,.012,.481,.512]],.79);
      shell(trim,[[-2.23,.358,.202,.646],[-2.19,.408,.171,.712],[-2.05,.439,.163,.757],[-1.87,.461,.151,.79]],.78);
      shell(warm,[[-1.886,.461,.15,.793],[-1.838,.468,.145,.799]],.78);
      egg(cf,0,.427,-2.222,.344,.205,.048);
      for(let j=-5;j<=5;j++)rod(cf,[j*.05,.29,-2.261],[j*.05,.56,-2.261],.008);
      box(metal,0,.877,-1.03,.236,.05,.255,-.055);
      box(cf,0,.879,-1.169,.197,.036,.01);
      egg(body,0,.8,.58,.21,.156,.318);
      decal(0,.776,1.31,.307,.324,-1.69,0,[0,132,251,242]);egg(metal,0,.935,.58,.083,.045,.086);
      driver(.938,true);
      for(let d of [-1,1]){
        link(d,-1.27);link(d,1.32);
        rod(metal,[d*.22,.848,-.47],[d*.43,.932,-.447],.013);
        egg(body,d*.444,.934,-.448,.08,.048,.067);
        rod(metal,[d*.44,.214,.5],[d*.51,.25,1.9],.055,.046);
        for(let j=0;j<7;j++)box(metal,d*.32,.8,-1.22+j*.074,.092,.012,.018,0,0,-.55*d);
        decal(.568*d,.463,.012,.456,.416,0,d*Math.PI/2,[0,132,251,242])
      }
      decal(0,.852,-1.51,.383,.287,-1.38,Math.PI,[0,132,251,242]);
      decal(0,.586,-2.262,.18,.082,0,Math.PI,[264,132,744,240]);
      return
    }
    if(kind==='lotus'){
      shell(body,[[-2.38,.54,.127,.211],[-1.8,.46,.113,.291],[-.548,.39,.118,.549],[.13,.386,.134,.583],[.608,.36,.175,.582],[.786,.318,.183,.501]],.38);
      box(body,0,.135,-2.235,2.035,.059,.43,-.127);
      driver(.717,true);box(body,0,.76,.496,.278,.65,.34,-.11);
      egg(cf,0,1.056,.329,.123,.064,.04);
      decal(0,.297,-1.87,.4,.381,-1.415,Math.PI,[0,132,251,242]);
      for(let d of [-1,1]){
        link(d,-1.48);link(d,1.56);
        rod(trim,[.503*d,.226,-2.35],[.384*d,.556,-.5],.012);
        rod(trim,[.384*d,.556,-.5],[.37*d,.592,.58],.012);
        box(body,d*.613,.32,.38,.465,.456,.828);
        box(trim,d*.61,.553,.376,.46,.014,.85);
        box(body,.59*d,.566,.383,.425,.014,.814);
        decal(d*.85,.336,.36,.397,.373,0,d*Math.PI/2,[0,132,251,242]);
        rod(metal,[d*.296,.461,-.251],[d*.482,.614,-.225],.014);egg(trim,d*.48,.627,-.224,.073,.052,.11);
        box(metal,.24*d,.443,1.156,.264,.321,.906,0,0,-d*.38);
        for(let i=0;i<5;i++){
          const z=.89+i*.134;rod(metal,[.264*d,.518,z],[.393*d,.653,z],.046,.06);
          rod(cf,[.322*d,.392,z],[.451*d,.33,z+.248],.036)
        }
        rod(metal,[d*.22,.314,1.05],[d*.34,.461,2.09],.069);
        rod(cf,[d*.136,.27,1.18],[d*.23,.947,2.17],.049);
        box(body,d*.838,.992,2.093,.025,.32,.607,-.12);
        box(trim,d*.844,.849,2.12,.025,.018,.605,-.12);
        box(trim,d*.998,.146,-2.239,.017,.089,.415,-.12)
      }
      box(body,0,.987,2.107,1.68,.125,.577,-.13);
      box(trim,0,1.058,2.112,1.68,.011,.578,-.13);
      box(body,0,1.068,2.112,1.636,.011,.541,-.13);
      decal(0,1.085,2.123,1.29,.326,-1.7,0,[264,132,744,240]);
      decal(0,1.027,2.416,1.52,.111,-.1,0,[0,2,1024,124]);
      return
    }
    if(hyper){
      box(cf,0,.105,0,2.113,.104,4.52);
      shell(trim,[[-2.425,.289,.174,.47],[-2.087,.954,.104,.563],[-1.57,1.021,.096,.68],[-.83,.986,.103,.621],[0,.959,.109,.699],[.915,.987,.116,.739],[1.719,1.021,.14,.72],[2.211,.874,.168,.6]],.52);
      shell(body,[[-2.493,.112,.257,.47],[-2.1,.702,.434,.594],[-1.444,.692,.498,.646],[-1.07,.515,.522,.702],[.635,.642,.492,.624],[1.92,.723,.39,.573]],.62);
      shell(glass,[[-1.331,.328,.557,.689],[-.844,.535,.593,.902],[-.246,.547,.597,1.151],[.429,.543,.594,1.161],[1.022,.506,.546,.987],[1.593,.408,.511,.76]],.78);
      shell(trim,[[-.456,.275,1.037,1.155],[.076,.356,1.061,1.214],[.799,.378,.937,1.125],[1.737,.36,.6,.737]],.52);
      egg(body,0,1.21,.244,.193,.052,.325);
      egg(cf,0,1.211,-.014,.146,.039,.09);
      egg(body,0,.378,-2.431,.25,.259,.089);egg(cf,0,.359,-2.456,.214,.219,.082);
      egg(body,0,.524,-2.52,.049,.022,.015);
      box(trim,0,.973,2.036,1.952,.064,.373,-.09);box(body,0,1.01,2.038,1.95,.016,.365,-.09);
      for(let d of [-1,1]){
        shell(body,[[-2.318,.223,.207,.421,.719*d],[-2.085,.249,.318,.666,.776*d],[-1.55,.272,.576,.809,.791*d],[-1.11,.242,.55,.726,.789*d],[-.75,.108,.457,.591,.847*d]],.61);
        shell(trim,[[1.026,.144,.413,.664,.804*d],[1.612,.236,.48,.819,.816*d],[2.082,.222,.292,.763,.81*d],[2.297,.143,.212,.566,.842*d]]);
        box(body,.992*d,.49,.078,.073,.357,1.525,0,-d*.04);
        egg(cf,.982*d,.507,.456,.097,.154,.327);
        rod(body,[.947*d,.549,.55],[.514*d,.994,.801],.085,.029);
        rod(trim,[.56*d,.55,1.716],[.777*d,.957,2.03],.031,.066);
        for(let v of [-1,1]){
          rod(lamp,[.619*d,.653+v*.046,-2.172],[.944*d,.731-v*.046,-1.908],.019);
          rod(brake,[.385*d,.508+v*.147,2.246],[.93*d,.479-v*.137,2.287],.024)
        }
        for(let j=0;j<3;j++)box(cf,d*1.04,.338,-.731+j*.14,.045,.35,.059,.253);
        box(trim,d*.962,.938,2.016,.031,.233,.46,-.08);
        box(body,d*.514,.165,-2.307,.935,.027,.175,0,.09*d);
      }
      return
    }
    // Electric single seaters with wheel arches and split rear foils.
    const env=kind==='env',deck=env?trim:body,edging=env?body:trim;
    shell(body,[[-2.61,.083,.133,.216],[-2.12,.172,.149,.322],[-1.31,.213,.174,.461],[-.579,.303,.146,.59],[.391,.321,.114,.64],[1.155,.259,.154,.576],[2.042,.2,.125,.332]]);
    shell(trim,[[-2.607,.058,.211,.226],[-2.078,env?.158:.044,.313,.348],[-1.21,env?.19:.071,.46,.507],[-.605,.146,.576,.61]]);
    driver(.696);
    shell(deck,[[.237,.165,.48,.905],[.44,.191,.481,1.096],[.601,.186,.47,1.09],[1.383,.183,.361,.596],[2.05,.075,.292,.416]]);
    box(edging,0,1.081,.51,.419,.03,.337);
    box(cf,0,.11,.286,1.807,.126,3.456);
    for(let d of [-1,1]){
      link(d,-1.57);link(d,1.68);
      shell(body,[[-.935,.144,.116,.467,d*.484],[-.66,.362,.128,.499,d*.528],[.052,.348,.114,.617,d*.562],[.685,.341,.11,.611,d*.557],[1.409,.255,.114,.526,d*.391],[2.156,.174,.083,.387,d*.372]],.42);
      shell(deck,[[-.724,.165,.45,.514,d*.456],[.05,.375,.541,.643,d*.512],[.68,.346,.483,.654,d*.55],[1.55,.194,.325,.491,d*.393]]);
      rod(trim,[d*.88,.123,-.717],[d*.879,.125,.854],.02);
      rod(trim,[d*.743,.48,-.641],[d*.847,.614,.634],.016);
      decal(d*.926,.362,.151,1.05,.181,0,d*Math.PI/2,[264,132,744,240]);
      box(tyre,.838*d,.334,-2.266,.256,.33,.213,-.005);
      box(trim,.537*d,.087,-2.346,.954,.036,.39,-.07);
      box(body,.545*d,.139,-2.337,.936,.072,.336,-.12);
      box(deck,1.02*d,.295,-2.215,.023,.383,.487,-.139);
      rod(trim,[d*1.028,.137,-2.472],[d*1.028,.486,-2.418],.015);
      if(!env){
        for(const z of [-1.57,1.68]){
          for(let j=0;j<11;j++){
            const t=(j-5)*.242;
            const y=.36+.411*Math.cos(t),zz=z+.411*Math.sin(t);
            box(body,.851*d,y,zz,.435,.038,.113,t);
            box(trim,1.061*d,y+.012,zz,.024,.038,.12,t)
          }
        }
        if(kind==='gravity')for(let j=0;j<9;j++){
          const z=-.48+.128*j;
          rod(trim,[.916*d,.158,z],[.916*d,.505,z+(j%2?.24:-.165)],.005);
        }
      }
      box(body,.746*d,.468,1.071,.443,.565,.242,-.32);
      rod(deck,[.376*d,.465,1.47],[.884*d,.828,2.09],.073,.089);
      box(deck,.65*d,.789,2.02,.742,.051,.37,-.15,-.36*d,.194*d);
      box(edging,d*.985,.869,2.174,.043,.228,.416,-.167);
      rod(trim,[.338*d,.729,2.063],[d*.981,.862,2.321],.021);
      rod(metal,[.29*d,.48,-.42],[.46*d,.664,-.42],.016);egg(edging,d*.462,.654,-.46,.087,.047,.061)
    }
    if(kind==='gravity'){box(body,0,.916,2.152,1.56,.116,.283);decal(0,.919,2.296,1.29,.11,0,0,[0,2,1024,124])}
    decal(0,.503,-1.156,.177,.23,-1.416,Math.PI,[0,132,251,242]);
  }
  if(retro||old||hyper||['env','spark','gravity'].includes(kind))custom();else{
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
  if(kind){
    for(const d of [-1,1]){
      const stroke=kind==='will'?white:trim;
      rod(stroke,[.136*d,.32,-2.19],[.235*d,.526,-.935],.012);
      rod(stroke,[.215*d,.514,-.974],[.55*d,.581,-.409],.012);
      if(kind==='audi'){
        for(let j=0;j<4;j++){
          box(metal,d*.874,.39,-.278+j*.134,.012,.342,.071,.452);
          add(new T.TorusGeometry(.077,.008,5,20).rotateY(Math.PI/2),white,.885*d,.392,.264+j*.108)
        }
        box(trim,0,.958,2.437,1.011,.036,.05)
      }
      if(kind==='papaya'||kind==='will')box(cf,d*.583,.443,.228,.56,.331,.935,.24);
      if(kind==='silver')rod(trim,[d*.822,.562,-.36],[d*.845,.516,.477],.026);
      if(kind==='papaya')box(body,d*.609,.224,-2.151,.741,.028,.132,-.13)
    }
  }
  }
  for(const d of [-1,1]){
    if(!hyper){
      egg(cf,d*lightX,lightY,lightZ,.119,.052,.066);
      egg(lamp,d*lightX,lightY,lightZ-.037,.105,.041,.046);
    }
    egg(fogLamp,d*(lightX-.127),lightY-.072,lightZ-.029,.046,.032,.039);
    if(kind)egg(brake,d*(retro?.211:old?.31:.44),retro?.48:.35,retro?1.961:old?1.935:2.182,.087,.023,.037)
  }
  finish(car);
  car.userData={wheels,brake,lamp,fogLamp};
  return car;
}
