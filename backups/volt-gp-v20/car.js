// Street IDs are separate from "selectable", the immutable championship field.
// class, paint, contrast, speed, acceleration, grip, credits, length/2, width/2,
// beltline, roof, axle, rear roof edge, engine pitch, cockpit, boost, launch.
const streetSpecs=[
 ['Mazda 3','Седан','#b81733','#171c29',212,8.4,.96,1500,2.29,.91,.93,1.44,1.34,.81,.76,'I4',3.3,.86],
 ['GR Corolla','Хэтчбек','#e8eef4','#1d2534',234,10.6,1.04,2700,2.19,.94,.96,1.49,1.325,1.27,.99,'I3',3.8,.93],
 ['MX-5','Родстер','#ec3232','#302331',222,9.3,1.11,3750,1.986,.876,.797,1.23,1.19,.46,1.14,'I4',4.4,1.02],
 ['Bronco','Внедорожник','#d89a39','#1c252d',192,8.1,.94,5250,2.39,1.015,1.21,1.894,1.44,1.91,.65,'V6',5.3,.98],
 ['F-150 Raptor','Пикап','#2975ca','#162230',208,9.53,.968,6300,2.88,1.106,1.22,1.93,1.785,.76,.58,'V8',5.4,1.04],
 ['GR Supra','Спорткар','#ffae14','#1d2027',268,12.4,1.13,8250,2.19,.94,.844,1.29,1.235,.58,1.01,'I6',4.9,1.08],
 ['BMW M4','Купе','#34a482','#132522',291,13.21,1.17,9750,2.394,.95,.933,1.43,1.425,.78,.89,'I6',5,1.15],
 ['GT-R','Спорткар','#858e9f','#181926',315,14.61,1.21,12000,2.35,.965,.949,1.37,1.393,.714,.82,'V6',5.6,1.22],
 ['911','Спорткар','#56bbe9','#11192a',331,15.2,1.26,15000,2.255,.932,.84,1.303,1.234,.52,1.12,'F6',5.9,1.27],
 ['Aventador','Суперкар','#ec620b','#161923',353,16.3,1.27,22500,2.39,1.024,.742,1.145,1.35,.36,1.28,'V12',6.3,1.33]
];
const streetIds=streetSpecs.map((s,i)=>{
 const id=20+i;
 const title=globalThis.portEdition?['Riva','Corsa','Brezza','Alto','Terra','Vela','Forma','Tuono','Luna','Fiamma'][i]:s[0];
 cars[id]=[title,s[2],s[3],id,s[4],s[5],s[6],s[7],'street',s[15]];
 drives[id]=[s[16],6.1+i*.7,s[17]];return id
});
// Uploaded graphics stay in the local profile. The raster can also be
// decoded synchronously inside the offscreen preview worker.
function drawVinyl(ctx,tune,x,y,w,h){
 const txt=tune.letter||'';
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#0b1019';ctx.fillRect(0,0,w,h);
 ctx.fillStyle=tune.trim||'#ff334e';
 for(const d of [0,1])for(let i=0;i<2;i++){
   const k=d?w-w*.085:0;
   ctx.beginPath();ctx.moveTo(k+i*.045*w,h);ctx.lineTo(k+(i*.045+.033)*w,0);
   ctx.lineTo(k+(i*.045+.055)*w,0);ctx.lineTo(k+(i*.045+.022)*w,h);ctx.fill()
 }
 const image=tune.image;
 if(image&&image.length===98304){
   const tile=document.createElement('canvas');tile.width=256;tile.height=72;
   const tc=tile.getContext('2d'),im=tc.createImageData(256,72),data=atob(image);
   for(let i=0;i<data.length;i++)im.data[i]=data.charCodeAt(i);
   tc.putImageData(im,0,0);
   const area=txt?.33:.79;
   ctx.drawImage(tile,txt?w*.085:(w-w*area)/2,h*.025,w*area,h*.95)
 }
 if(txt){
   ctx.font='italic 900 '+Math.round(h*.74)+'px Arial,sans-serif';
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(txt,w*(image?.66:.5),h*.545,w*(image?.46:.78))
 }
 ctx.restore()
}
const finishes=['solid','rainbow','uv','aurora'];
const filmClock={value:0};
// Both renderers use a view-dependent interference palette. The matte vinyl,
// tyres, glass, lamps and all the sponsor marks stay outside the paint pass.
function coatPalette(part,phase,base){
 const a=phase+part.offset;
 if(part.kind==='rainbow'){
   const channel=t=>.035+.965*(.5+.5*Math.cos(t))**1.62;
   return [.79*channel(a)+.21*base.r,.79*channel(a-2.0944)+.21*base.g,.79*channel(a+2.0944)+.21*base.b]
 }
 const k=.5+.5*Math.sin(a),l=.5+.5*Math.cos(a+.68);
 const rgb=part.kind==='uv'?[.22+.73*k,.032+.23*l,.89+.105*l]:[.06+.45*l,.33+.63*k,.62+.35*l];
 return rgb.map((v,i)=>.79*v+.21*[base.r,base.g,base.b][i])
}
function interference(m,kind,offset){
 const prev=m.onBeforeCompile;
 m.userData.film={kind,offset};
 m.customProgramCacheKey=()=>prev.toString()+':film16';
 m.onBeforeCompile=function(shader,gl){
   prev.call(this,shader,gl);
   shader.uniforms.uFilmTime=filmClock;
   shader.uniforms.uFilmOffset={value:offset};
   shader.uniforms.uFilmKind={value:finishes.indexOf(kind)};
   const varying='varying vec3 filmP,filmN;\n';
   shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nfilmP=position; filmN=normalMatrix*normal;');
   shader.fragmentShader=varying+'uniform float uFilmTime,uFilmKind,uFilmOffset;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 filmNormal=normalize(filmN);
      float ph=filmP.z*1.41+filmP.x*.43+(1.-abs(dot(filmNormal,normalize(vViewPosition))))*2.85
              +filmNormal.x*.81+uFilmOffset+1.5*sin(uFilmTime*.83);
      float k=.5+.5*sin(ph),l=.5+.5*cos(ph+.68);
      vec3 pigment=.035+.965*pow(max(vec3(0.),.5+.5*cos(ph+vec3(0.,-2.0944,2.0944))),vec3(1.62));
      if(uFilmKind>1.5)pigment=vec3(.22+.73*k,.032+.23*l,.89+.105*l);
      if(uFilmKind>2.5)pigment=vec3(.06+.45*l,.33+.63*k,.62+.35*l);
      diffuseColor.rgb=mix(diffuseColor.rgb,pow(pigment,vec3(2.2)),.80);
   `)
 }
}
const glowColors=['#00e6ff','#ff2566','#9b55ff','#8dff27','#ff9d16'];
const trimLight=p=>glowColors[p.hue]||glowColors[0];
const visualKey=(id,p={})=>[id,p.paint,p.trim,p.letter,p.imageId,p.rims,p.led,p.hue,p.halos,p.tips,p.wing,p.finish,p.splitter,p.skirts,p.diffuser,p.tailbar,p.whitewall,p.tyres].join('|');
// One metre per world unit. All rigid parts sharing a finish are batched.
function makeCar(paint,accent,num,variant=0,lod=false,id=-1,density=4,tune={},circuit=false){
  const street=streetSpecs[id-20],precision=!lod&&density>=8;
  const personal=!!(tune.image||tune.letter);
  const T=THREE, car=new T.Group(), wheels=[], tau=Math.PI*2;
  const kind=cars[id]?.[8]||'',word=cars[id]?.[9]||'VOLT',retro=kind==='classic',hyper=kind==='hyper',old=kind==='lotus';
  const mat=(color,metalness=.1,roughness=.45,props={})=>
    new T.MeshStandardMaterial({color,metalness,roughness,...props});
  const coat=(color,factor)=>{
    if(lod)return mat(color,.28,.22);
    const m=new T.MeshPhysicalMaterial({color,metalness:kind==='silver'?.68:.33,
      roughness:factor,clearcoat:retro?.71:.95,clearcoatRoughness:.113,envMapIntensity:1.08});
    if(circuit&&!precision)return m;
    m.userData.coated=true;
    m.sheen=.028;m.sheenColor.set(0xe4efff);m.sheenRoughness=.36;
    m.clearcoatRoughness=.079;
    return m
  };
  const body=coat(paint,old?.24:.205), trim=coat(accent,.235),
    cf=mat(0x161b22,.46,.39), tyre=mat(0x18181b,.06,.65),
    metal=lod?cf:mat(0x657185,.81,.24), gold=mat(0xffcb25,.25,.35),
    glass=lod?cf:mat(0x152744,.7,.1), white=lod?trim:mat(0xfafdfd,.18,.23),
    brake=mat(0xff1837,.15,.3,{emissive:0xff0011,emissiveIntensity:.5});
  const glowTrim=tune.led||tune.halos?mat(trimLight(tune),.09,.27,{emissive:trimLight(tune),emissiveIntensity:2.15,toneMapped:false}):null;
  if(glowTrim)glowTrim.userData.neon=true;
  const rings=mat(tune.rims?0xffbe38:({classic:0x262427,lotus:0xf9eacf,will:0xffffff,silver:0x05dbcf,env:0x79ff1c,audi:0xff3516,spark:0xeaeaea,gravity:0x77c8fc,hyper:0x262739})[kind]||0xffcb25,.25,.4);
  if(!lod){
    for(const m of [cf,...(hyper?[trim]:[])]){
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 weave;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weave=position;');
        shader.fragmentShader='varying vec3 weave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec2 coords=vec2(weave.x+weave.z,weave.y+.41*weave.z)*280.;
          float threads=sin(coords.x-coords.y)*cos(coords.x+coords.y);
          diffuseColor.rgb*=1.+threads*.39*(1.-smoothstep(.85,3.,length(fwidth(coords))));
        `)
      }
    }
  }
  if(!lod){
    glass.envMapIntensity=1.48;
    tyre.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 rubberPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rubberPos=position;');
      shader.fragmentShader='varying vec3 rubberPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float bands = sin(rubberPos.x*870.0+sin(rubberPos.y*112.0)*.43);
        float contact = 1.0-smoothstep(.83,2.1,fwidth(rubberPos.x)*670.);
        diffuseColor.rgb *= 1.0+.087*bands*contact;
      `)
    }
  }
  if(finishes.indexOf(tune.finish)>0){
    interference(body,tune.finish,0);interference(trim,tune.finish,1.19)
  }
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
    add(new T.SphereGeometry(1,lod?10:Math.max(w,h,d)>.095?(precision?64:40):18,lod?6:Math.max(w,h,d)>.095?(precision?36:24):11).scale(w,h,d),m,x,y,z);
  }
  function rod(m,a,b,r,r2=r){
    let u=V(...a),v=V(...b),dir=v.clone().sub(u);
    const g=new T.CylinderGeometry(r2,r,dir.length(),lod?6:precision?24:14);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
    add(g,m,...u.lerp(v,.5).toArray());
  }
  // Bodywork lofts, each station = [longitudinal position, half-width, floor, crest, x offset].
  const lofts=[];
  function shell(m,stations,power=.7){
    const count=lod?24:precision?144:88, pos=[],idx=[],f=a=>Math.sign(a)*Math.abs(a)**power;
    if(!lod&&stations.length>=4){
      const samples=[];
      for(let i=0;i<stations.length-1;i++){
        const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(i+2,stations.length-1)];
        for(const t of (precision?[0,.125,.25,.375,.5,.625,.75,.875]:[0,.25,.5,.75]))samples.push(b.map((v,k)=>{
          const u=c[k],p=(u-a[k])*.5,q=(d[k]-v)*.5;
          return k===0?mix(v,u,t):mix(v,u,t*t*(3-2*t))+t*(1-t)*((1-t)*p-t*q)
        }))
      }
      samples.push(stations[stations.length-1]);stations=samples
    }
    lofts.push({stations,power});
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
  // Artwork is packed by chassis. The wheels and body share one atlas, even
  // when the car has more than twenty separate sponsor placements.
  const team=street?[cars[id][0],cars[id][9],'VOLT']:globalThis.portEdition?['VOLT GP','VENTO','GRIP','RACE LAB','VECTOR','ALTO','ENERGIA','V-TECH','PORTO','MOTION','TRACK','01','VENTO CORSE']:{
    spark:['Julius Bär','Qualcomm','MICHELIN','ABB','Allianz','DHL','BOSS','Enel','SPARK','HUGO BOSS','ABB','Qualcomm'],
    gravity:['ABB','Saudia','MICHELIN','ABB','SPARK','Saudia','ABB','SPARK','ABB FORMULA E'],
    env:['Envision','Envision','HANKOOK','ABB FORMULA E','HANKOOK','paloalto','NewScientist','R A C E   A G A I N S T   C L I M A T E   C H A N G E','NET ZERO TECH PARTNER','FIA'],
    silver:['PETRONAS','PETRONAS','PIRELLI','PETRONAS','IWC','EPSON','Qualcomm','AMG','SYNTIUM','CROWDSTRIKE','Syntium'],
    will:['ATLASSIAN','KOMATSU','PIRELLI','MYPROTEIN','FANATICS','ATLASSIAN','kraken','Stephens','KEEPER','Gulf','Shell','MYPROTEIN','WILLIAMS RACING'],
    audi:['Audi','Audi','PIRELLI','Audi','Audi Sport','Audi','Attitude','Audi Sport','Audi'],
    papaya:['OKX','VELO','PIRELLI','McLaren','ARROW','Chrome','cisco','DP WORLD','workday','Dropbox','DEWALT','Google','Mastercard'],
    classic:['JCB','JCB','','JCB'],
    lotus:['John Player Special','John Player Special','GOODYEAR','JPS','TEXACO','Firestone','Emerson Fittipaldi','John Player Special','JPS'],
    hyper:['W 16.4','BOLIDE','MICHELIN','BUGATTI','CARBON']
  }[kind];
  // 8192 × 3072 at full density. Keep the wide wing, number panel, tyre
  // and twenty sponsor fields in one atlas to minimise material changes.
  const canvas=document.createElement('canvas'),s=lod?1:density,H=street?576:personal?456:384;
  // Small marks in unreadable areas are original, team-specific designs.
  const badges=globalThis.portEdition?['VOLT GP','PORTO','RACING','V-17']:{
    classic:['Corsa Milano','Scuderia 19','OFFICINA','Italia'],
    lotus:['Team Lotus','FORD','GOLD LEAF','CHAPMAN'],
    spark:['E-TECH','RACING POWER','eMotion','SPARK RACING'],
    gravity:['BLUE VECTOR','SPEED LAB','E-MOBILITY','Saudia'],
    env:['HANKOOK','GREEN MOTION','E-DRIVE','EV POWER'],
    will:['WILLIAMS RACING','Grove','Duracell','W  55'],
    silver:['AMG','HYBRID','EQ POWER+','SILVER 77'],
    audi:['QUATTRO','e-tron','RS PERFORMANCE','Audi Sport'],
    papaya:['McLaren','RACING','PAPAYA','MCL  4'],
    hyper:['BUGATTI','BOLIDE','MOLSHEIM','W16 • 8.0']
  }[kind];
  canvas.width=1024*s;canvas.height=H*s;
  const c=canvas.getContext('2d'); c.scale(s,s);c.textAlign='center';c.textBaseline='middle';
  const ink=old?'#f8db95':'#fff',tyreInk=kind==='papaya'?'#ffde20':kind==='audi'?'#ff3e1a':old?'#e4ceaa':'#f9f9ff';
  function wordmark(t,x,y,w,h,fg=ink,bg=''){
    c.save();c.translate(x,y);
    if(bg){c.fillStyle=bg;c.fillRect(-w/2,-h/2,w,h)}
    const text=(v,X,Y,W,F,col=fg)=>{c.fillStyle=col;c.font=F;c.fillText(v,X,Y,W)};
    const circle=(X,Y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(X,Y,r,0,tau);c.fill()};
    if(t==='Italia'||t==='MOLSHEIM'||t==='Grove'||t==='SILVER 77'){
      const flag=t==='Italia'?['#00895a','#fff','#e12b21']:t==='SILVER 77'?['#242527','#eb3035','#ffce21']:['#174aa5','#fff','#e42a25'];
      for(let j=0;j<3;j++){c.fillStyle=flag[j];c.fillRect(-w*.48+j*w*.32,h*.27,w*.32,h*.13)}
      text(t.toUpperCase(),0,-h*.13,w*.91,'bold '+h*.62+'px Arial')
    }else if(t==='BUGATTI'){
      c.save();c.scale(w*.46,h*.466);c.fillStyle='#fff';c.beginPath();c.arc(0,0,1,0,tau);c.fill();
      c.fillStyle='#bd0d1e';c.beginPath();c.arc(0,0,.91,0,tau);c.fill();c.restore();
      text('B U G A T T I',0,0,w*.71,'900 '+h*.44+'px Arial')
    }else if(t==='Team Lotus'){
      circle(0,0,h*.49,'#edc24e');circle(0,0,h*.429,'#0c4033');
      text('ACBC',0,-.116*h,h*.516,'italic bold '+h*.22+'px Georgia','#ffd84d');
      text('LOTUS',0,.128*h,h*.756,'bold '+h*.22+'px Arial','#ffd84d')
    }else if(t==='PIRELLI'){
      c.fillStyle=fg;c.fillRect(-w*.435,-h*.36,w*.86,h*.115);
      text('PIRELLI',0,h*.093,w*.9,'900 '+h*.79+'px Arial')
    }else if(t==='HANKOOK'||t==='Audi Sport'||t==='paloalto'){
      const col=t==='Audi Sport'?fg:'#ff6422';
      c.fillStyle=col;c.transform(1,0,-.3,1,0,0);
      for(let i=0;i<3;i++)c.fillRect(-.46*w+i*w*.046,-h*(.29-i*.066),w*.035,h*(.58-i*.032));
      text(t,w*.09,0,w*.775,'900 '+h*.82+'px Arial')
    }else if(t==='AMG'||t==='WILLIAMS RACING'||t==='BOLIDE'||t==='E-TECH'){
      c.transform(1,0,-.28,1,0,0);c.fillStyle=fg;
      for(let i=0;i<4;i++)c.fillRect(-w*.48+w*.043*i,-.32*h,w*(.034-i*.006),.64*h);
      text(t,w*.093,0,w*.738,'900 '+h*.875+'px Arial')
    }else if(t==='ATLASSIAN'){
      for(const d of [-1,1]){
        c.fillStyle=fg;c.beginPath();c.moveTo(-w*.413,h*-.41);
        c.lineTo(-w*.415+d*w*.091,h*.338);c.lineTo(-w*.415+d*w*.03,h*.338);c.fill()
      }
      text(t,w*.088,0,w*.754,'italic 900 '+h*.8+'px Arial')
    }else if(t==='workday'){
      c.strokeStyle='#ff8426';c.lineWidth=h*.065;c.beginPath();c.arc(0,.14*h,h*.55,-2.62,-.52);c.stroke();
      text(t,0,.16*h,w*.81,'bold '+h*.72+'px Arial')
    }else if(t==='Audi'){
      c.strokeStyle=fg;c.lineWidth=h*.071;
      for(let j=0;j<4;j++){c.beginPath();c.arc((j-1.5)*h*.59,0,h*.415,0,tau);c.stroke()}
    }else if(t==='IWC'){
      text('IWC',0,-h*.13,w*.81,'bold '+h*.88+'px Georgia,serif');
      text('S C H A F F H A U S E N',0,h*.36,w*.93,'bold '+h*.215+'px Georgia,serif')
    }else if(t==='ABB FORMULA E'){
      text(t,0,-h*.11,w*.98,'italic bold '+h*.75+'px Arial');
      text('FIA WORLD CHAMPIONSHIP',0,h*.34,w*.94,'bold '+h*.244+'px Arial')
    }else if(t==='JCB'){
      c.transform(1,0,-.12,1,0,0);c.fillStyle='#fff';c.fillRect(-w*.45,-h*.46,w*.9,h*.92);
      text('JCB',0,1,w*.82,'900 '+h*.96+'px Arial','#111721')
    }else if(t==='Gulf'){
      circle(0,0,h*.49,'#fff');circle(0,0,h*.45,'#ff7623');c.fillStyle='#e7f2ff';c.fillRect(-h*.53,-h*.19,1.06*h,h*.38);
      text(t,0,0,h*.87,'bold '+h*.39+'px Arial','#143772')
    }else if(t==='Mastercard'||t==='Chrome'||t==='Google'){
      if(t==='Mastercard'){circle(-h*.24,0,h*.46,'#ff263a');circle(h*.24,0,h*.46,'#ffa410')}
      else{
        const cx=t==='Google'?0:w*.03;
        for(let i=0;i<3;i++){c.beginPath();c.moveTo(cx,0);c.arc(cx,0,h*.47,-2.61+i*tau/3,-2.59+(i+1)*tau/3);c.fillStyle=['#ed3c29','#ffca08','#20bc6b'][i];c.fill()}
        circle(cx,0,h*.244,'#fff');circle(cx,0,h*.194,'#0480ed');
        if(t==='Chrome'){text('Chr',-w*.273,0,w*.41,'bold '+h*.74+'px Arial');text('me',w*.306,0,w*.35,'bold '+h*.74+'px Arial')}
      }
    }else if(t==='OKX'){
      for(let j=0;j<3;j++)for(let i=0;i<11;i++)if(['11101010101','10100100010','11101010101'][j][i]==='1'){
        c.fillStyle=fg;c.fillRect((i-5.48)*h*.31,(j-1.48)*h*.31,h*.302,h*.302)
      }
    }else if(t==='JPS'){
      text('J',-h*.21,0,h*.7,'italic bold '+h*1.12+'px serif');text('P',0,0,h*.7,'italic bold '+h*1.19+'px serif');text('S',h*.25,1,h*.7,'italic bold '+h*.93+'px serif')
    }else if(t==='Shell'){
      circle(0,0,h*.46,'#ff2813');circle(0,-1,h*.39,'#ffcf00');
      for(let i=-2;i<=2;i++){c.save();c.translate(0,h*.34);c.rotate(i*.27);c.fillStyle='#ed3214';c.fillRect(-.65,-h*.66,1.3,h*.61);c.restore()}
    }else if(t==='Envision'){
      c.strokeStyle=fg;c.lineWidth=h*.094;
      for(let j=-1;j<2;j++){c.beginPath();c.arc(-w*.388,j*h*.175,h*.27,-.32,Math.PI+.3);c.stroke()}
      text(t,w*.105,0,w*.75,'italic bold '+h*.88+'px Arial')
    }else{
      const serif=old||['IWC','BOSS','Stephens','Julius Bär'].includes(t);
      const italic=serif?'':/PETRONAS|WILLIAMS|ATLASSIAN|HANKOOK|SPARK|MICHELIN|SYNTIUM|DHL|Syntium|Audi Sport|McLaren/.test(t)?'italic ':'';
      text(t,0,0,w*.97,italic+'900 '+h*.91+'px '+(serif?'Georgia,serif':'Arial,sans-serif'))
    }
    c.restore()
  }
  const main=team?.[0]||'V O L T';
  c.fillStyle=kind==='audi'?'#ed210e':kind==='silver'?'#01bcaf':kind==='papaya'?'#ff9220':'#11161f';
  c.fillRect(0,0,1024,128);
  const gleam=c.createLinearGradient(0,0,0,128);
  gleam.addColorStop(0,'#ffffff3c');gleam.addColorStop(.24,'#ffffff01');gleam.addColorStop(1,'#00000039');
  c.fillStyle=gleam;c.fillRect(0,0,1024,128);
  if(!kind){
    c.fillStyle=accent;
    for(let x of [36,94,838,896]){c.beginPath();c.moveTo(x,128);c.lineTo(x+66,0);c.lineTo(x+103,0);c.lineTo(x+37,128);c.fill()}
  }
  wordmark(main,512,66,kind?900:607,110,kind==='papaya'?'#141417':ink);
  c.save();c.translate(0,128);c.scale(.7,.7);c.translate(0,-128);
  if(old){c.beginPath();c.arc(124,254,116,0,tau);c.fillStyle=ink;c.fill();c.strokeStyle='#35312a';c.lineWidth=5;c.stroke()}
  wordmark(String(num).padStart(old?1:2,'0'),124,256,207,213,old||kind==='silver'||kind==='papaya'?'#111820':'#fff');
  wordmark(team?.[1]||word,633,252,705,190,kind==='silver'||kind==='papaya'?'#101924':ink);
  c.restore();
  const tiles=[];
  const tileBox=i=>i<16?[2+i%8*128,301+Math.floor(i/8)*42,124,39]:[862,131+(i-16)*42,158,39];
  const printTile=(i,v,fg,bg)=>{
    const [x,y,w,h]=tiles[i]=tileBox(i);
    c.save();c.translate(x,y);c.scale(w/194,h/58);
    wordmark(v,97,29,189,54,fg,bg);c.restore()
  };
  if(team){
    team.forEach((v,i)=>{

      let fg=ink,bg='';
      if(kind==='papaya'&&[1,9,10,7].includes(i))fg='#161820';
      if(kind==='silver'&&[0,1,3,6,7,8,10].includes(i))fg='#101821';
      if(old&&[4,5].includes(i)){fg='#110f10';bg=ink}
      if(v==='MICHELIN')bg='#1a3281';
      printTile(i,v,fg,bg)
    });
    if(badges&&!lod)badges.forEach((v,i)=>printTile(16+i,v,ink,i===2?'#0c111a':''));
    const tyreText=team[2];
    if(tyreText&&!lod){
      c.save();c.translate(780,213);c.scale(.69,.69);
      c.fillStyle=tyreInk;c.font='bold 6px Arial';
      for(const flip of [0,Math.PI]){
        c.save();c.rotate(flip+1.04);c.fillText(flip?'OUTSIDE':'RACING',0,-91,29);c.restore()
      }
      for(const [j,t] of [tyreText,tyreText==='PIRELLI'?'P ZERO':tyreText].entries()){
        const step=Math.min(.211,1.67/t.length);
        for(let i=0;i<t.length;i++){c.save();c.rotate(j*Math.PI+step*(i-(t.length-1)*.5));
          c.font='italic 900 14px Arial';c.fillStyle=tyreInk;c.fillText(t[i],0,-102,16);c.restore()}
        c.beginPath();c.arc(0,0,103,j*Math.PI-.61,j*Math.PI+.61);c.strokeStyle=tyreInk;c.lineWidth=4;c.stroke()
      }
      c.restore()
    }
  }
  if(personal){
    tiles[20]=[0,388,312,66];drawVinyl(c,tune,...tiles[20]);
    drawVinyl(c,tune,0,0,1024,128)
  }
  let map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;map.anisotropy=16;
  const label=mat(0xffffff,.07,.45,{map,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function decal(x,y,z,w,h,rx,ry,rect){
    if(rect[1]===132)rect=[rect[0]*.7,130.8,rect[2]*.7,rect[3]*.7];
    if(rect[1]===398)rect=[780-112*.69,213-112*.69,224*.69,224*.69];
    const g=new T.PlaneGeometry(w,h).rotateX(rx).rotateY(ry),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+uv.getX(i)*rect[2])/1024,1-(rect[1]+(1-uv.getY(i))*rect[3])/H);
    add(g,label,x,y,z);
  }

  // Slick tyres with smoothly rounded shoulders, wheel nuts and recessed rims.
  for(const z of (street?[-street[12],street[12]]:retro?[-1.27,1.32]:old?[-1.48,1.56]:[-1.57,1.68])){
    const rear=z>0,w=street?(street[10]>1?.155:.131):retro?.115:old&&rear?.254:rear?.203:.166,x=street?street[9]-.124:retro?.763:old&&rear?.833:rear?.86:.865,rad=street?(street[10]>1?.444:.354):rear?.364:.356;
    for(const side of [-1,1]){
      const group=new T.Group();
      const profile=[[.214,-w],[rad-.045,-w],[rad-.016,-w+.011],[rad-.004,-w+.03],[rad,-w+.065],[rad,w-.065],[rad-.004,w-.03],[rad-.016,w-.011],[rad-.045,w],[.214,w],[.214,-w]];
      add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),lod?32:112).rotateZ(-Math.PI/2),tyre);
      const edge=side*(w+.002);
      function rim(m,r,d,at=edge){
        add(new T.TorusGeometry(r,d,lod?3:6,lod?24:precision?144:88).rotateY(Math.PI/2),m,at,0,0);
      }
      rim(rings,.293,tune.rims?.016:kind?.009:.007);
      if(tune.whitewall)rim(white,.265,.022,edge+side*.014);
      if(tune.tyres){
        const tyreBand=mat([0,0xfffcf4,0xffcf18,0xff2648][tune.tyres]||0xffffff);
        rim(tyreBand,.34,.007,edge+side*.001)
      }
      if(tune.halos){
        rim(glowTrim,.326,.011,edge+side*.007);
        rim(glowTrim,.224,.009,edge+side*.033)
      }
      if(tune.rims){
        rim(rings,.23,.012,edge+side*.014);
        for(let i=0;i<8;i++){
          const a=tau*i/8;
          box(rings,edge+side*.055,.135*Math.cos(a),.135*Math.sin(a),.009,.159,.017,a)
        }
      }
      rod(lod?tyre:cf,[-w+.01,0,0],[w-.01,0,0],.221);
      if(!lod){
        // Bead line, tyre grooves and brushed steel brake rotor.
        if(!hyper&&kind!=='papaya'&&kind!=='audi'){
          rim(metal,.149,.018,edge-side*.001);
          for(let j=0;j<18;j++){
            const a=tau*j/18+.105,Y=.152*Math.cos(a),Z=.152*Math.sin(a);
            rod(cf,[edge+.013*side,Y,Z],[edge+.018*side,Y,Z],.006)
          }
        }
        if(retro||['env','spark','gravity'].includes(kind)){
          for(const j of [-1,0,1])rim(cf,rad-.001,.0035,w*.411*j);
        }
        rim(metal,.21,.008);rim(tyre,.315,.003);rim(tyre,.245,.004);
        for(let i=0;i<(retro?24:10);i++){
          const a=tau*i/(retro?24:10);
          box(cf,edge+side*.006,.123*Math.cos(a),.123*Math.sin(a),.02,.18,.022,a);
          box(metal,edge+side*.011,.125*Math.cos(a),.125*Math.sin(a),.002,.145,.004,a);
        }
        rod(metal,[edge,0,0],[edge+side*.027,0,0],.07,.052);
        rod(gold,[edge+side*.024,0,0],[edge+side*.034,0,0],.031);
        // Polished wheel locks, floating brake disc and segmented rim tape.
        for(let i=0;i<6;i++){
          const a=tau*i/6,Y=.043*Math.cos(a),Z=.043*Math.sin(a);
          rod(metal,[edge+.022*side,Y,Z],[edge+.036*side,Y,Z],.006)
        }
        if(!hyper&&!retro)for(let k=0;k<2;k++)
          add(new T.TorusGeometry(.279,.004,5,21,1.35).rotateZ(.97+k*Math.PI).rotateY(Math.PI/2),rings,edge+.004*side,0,0);
        if(hyper){
          rim(body,.206,.006,edge+.038*side);rim(cf,.116,.008,edge+.033*side);
          for(let n=0;n<18;n++)box(metal,edge+.036*side,.181*Math.cos(n*tau/18),.181*Math.sin(n*tau/18),.002,.016,.004,n*tau/18+.56)
        }
        if(!team)for(let k=0;k<2;k++){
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
      if(team?.[2]&&!lod){
        decal(edge+side*.014,0,0,.65,.65,0,side*Math.PI/2,[793,398,224,224])
      }
      if(precision||street&&!lod){
        for(const t of [-1,0,1])rim(cf,rad-.001,.0035,t*w*.39);
        const disc=mat(0x929497,.79,.38);
        rod(disc,[edge-side*.025,0,0],[edge-side*.003,0,0],.18);
        for(let j=0;j<20;j++){
          const a=tau*j/20;
          rod(cf,[edge-side*.005,.16*Math.cos(a),.16*Math.sin(a)],[edge,.16*Math.cos(a),.16*Math.sin(a)],.006)
        }
        if(precision)for(let j=0;j<64;j++){
          const a=tau*j/64;
          for(const d of [-1,1])box(cf,d*w*.556,rad*Math.cos(a),rad*Math.sin(a),w*.55,.002,.003,a,0,d*.28)
        }
      }
      finish(group);group.userData.radius=rad;group.position.set(side*x,rad,z);
      wheels.push(group);car.add(group);
    }
  }

  // Distinct body families share a chassis coordinate system and wheel pivots.
  const teal=mat(0x55ebfd,.45,.2),warm=mat(0xffcd6c,.5,.32);
  const lamp=mat(0xcedce8,.45,.16,{emissive:0xd9f4ff,emissiveIntensity:0});
  const fogLamp=mat(0xffc46a,.35,.3,{emissive:0xffb741,emissiveIntensity:0});
  const lightX=retro?.422:hyper?.738:.82,lightY=retro?.52:hyper?.56:.206,lightZ=retro?-2.209:hyper?-2.02:-2.518;
  if(street){
    const [,,,,,,,,L,W,B,H,A,E]=street,off=id===23||id===24,pick=id===24,open=id===22,
      exotic=id===29,round=id===28,hatch=id===21,sharp=exotic||id===27;
    const lip=off?.305:exotic?.103:.154,rad=off?.444:.354,axle=W-.124;
    const front=-L,rear=L,nose=B*(off?.97:exotic?.591:round?.74:.815);
    // Outer sill stations follow the arches, keeping the wheel openings clear.
    const S=[[-L,.78*W,lip+.094,nose*.89],[-L+.112,.925*W,lip,nose],[-A-rad-.079,.977*W,lip,B*.91]];
    for(const z of [-A,A]){
      if(z>0)S.push([.06,W*.979,lip,B],[A-rad-.08,W*.993,lip,B]);
      for(let j=0;j<=12;j++){
        const a=j*Math.PI/12;
        S.push([z-(rad+.052)*Math.cos(a),W*(.986+.018*Math.sin(a)),lip+(rad*2+.051-lip)*Math.pow(Math.sin(a),.58),Math.max(B*(z<0?.96:1.04),2*rad+.1)+.038*Math.sin(a)])
      }
      if(z<0)S.push([z+rad+.075,W*.992,lip,B*.99])
    }
    S.push([L-.14,W*.978,lip,B*1.03],[L,W*.87,lip+.082,B*.935]);
    shell(body,S,sharp?.33:off?.32:.46);
    shell(body,[[-L+.018,W*.72,lip+.028,nose*.96],[-A,W*.78,lip,B*.93],[-.65,W*.87,lip,B],[.7,W*.853,lip,B],[A,W*.766,lip,B*1.039],[L-.025,W*.809,lip+.059,B*.97]],.46);
    const rW=W*(off?.887:exotic?.727:.785),base=W*.907;
    const f0=exotic?-1.585:open?-.78:off?-1.071:-1.17,rt=off?-.744:exotic?-.381:open?-.194:-.325;
    const back=pick?1.005:off?L-.156:hatch?L-.253:exotic?1.493:round?L-.13:open?.68:1.76;
    const cabin=[[f0,base*.868,B*.909,B*.996],[f0+.18,base*.975,B*.91,mix(B,H,.23)],[rt,rW*1.023,B*.94,H-.045],[rt+.21,rW,B*.94,H],[E,rW*.976,B*.93,H-.041],[back-.11,base*.98,B*.91,B+.127],[back,base*.93,B*.92,B*1.022]];
    if(!open){
      shell(glass,cabin,.46);
      shell(off||id===27||hatch?trim:body,[[rt-.028,rW*.839,H-.077,H-.014],[rt+.155,rW*.943,H-.045,H+.023],[E-.15,rW*.951,H-.062,H+.012],[E+.059,rW*.922,H-.104,H-.024]],.44)
    }else{
      shell(glass,cabin.slice(0,3),.4);
      box(cf,0,B,.213,1.454,.082,.756);
      for(const d of [-1,1]){
        egg(cf,.385*d,B+.108,.359,.244,.21,.128);
        rod(trim,[.381*d,B+.227,.376],[.381*d,B+.309,.39],.105)
      }
      rod(cf,[-rW,H-.034,rt],[rW,H-.034,rt],.033)
    }
    const black=mat(0x080e17,.41,.38),rimSilver=mat(0xa6b2ba,.89,.21);
    for(const d of [-1,1]){
      const stem=(m,a,b,w)=>rod(m,[d*a[0],...a.slice(1)],[d*b[0],...b.slice(1)],w);
      stem(body,[base*.961,B*.99,f0+.13],[rW*.934,H-.052,rt],.043);
      if(!open){
        stem(body,[rW*.945,H-.061,E],[base*.988,B,back-.08],off?.089:.073);
        stem(body,[rW*.94,H-.042,rt],[rW*.94,H-.056,E],.036);
        if(hatch||id===20||off)stem(cf,[base*.972,B,.287],[rW*1.021,H-.059,.187],.051)
      }
      stem(rimSilver,[W*.91,B,f0],[W*.916,B,back],.014);
      stem(trim,[base*.91,B+.05,-.671],[W+.051,B+.108,-.63],.021);
      egg(off?trim:body,d*(W+.071),B+.126,-.62,.121,.055,.092);
      box(metal,d*(W+.071),B+.125,-.54,.169,.073,.018,0,.117*d);
      const mid=A-rad-.05;
      box(cf,d*W,lip+.056,0,.085,.133,mid*2);
      box(tune.led?glowTrim:trim,d*(W+.042),lip+.048,0,.022,.035,mid*2);
      if(tune.skirts)box(body,d*W,lip,.02,.218,.074,2*mid+.05);
      if(!lod){
        for(const z of [0,...(off||hatch||id===20?[.811]:[])]){
          box(trim,d*(W*.991),B-.131,z,.035,.035,.157);
          stem(cf,[W*.989,B-.13,z+.13],[W*.989,lip+.144,z+.132],.006)
        }
        for(const z of [-A,A]){
          const R=rad+.048;
          for(let j=0;j<20;j++){
            const arc=i=>[W+.004,rad+R*Math.sin(i*Math.PI/20),z+R*Math.cos(i*Math.PI/20)];
            stem(off?cf:body,arc(j),arc(j+1),off?.04:.02)
          }
        }
        if(personal)decal(d*(W+.023),B*.65,0,.916,.193,0,d*Math.PI/2,tiles[20])
      }
      // Individual DRLs, grilles and tail signatures.
      const line=(m,x,y,X,Y,r=.014,z=front-.013)=>rod(m,[d*x,y,z],[d*X,Y,z],r);
      const y=nose*.807;
      if(round||id===23){
        const R=round?.138:.103;
        egg(black,d*.661,nose*.923,front+.015,R+.031,R+.028,.08);
        add(new T.TorusGeometry(R,.016,8,36),lamp,d*.661,nose*.923,front-.053);
        for(const a of [-1,1])for(const b of [-1,1])egg(lamp,d*.661+a*.044,nose*.923+b*.044,front-.059,.021,.023,.013)
      }else{
        box(black,.608*d,y,front+.017,.471,off?.226:.129,.085,0,0,d*(sharp?.18:.09));
        const forms=[[[.39,0],[.57,-.031],[.797,.027]],[[.44,.02],[.633,-.036],[.83,.04]],[[.414,-.02],[.743,.048],[.807,0]],[],[[.431,.09],[.781,.09],[.781,-.1],[.43,-.1]],[[.399,-.04],[.518,.005],[.692,0],[.81,.06]],[[.427,.029],[.507,-.035],[.606,.015],[.69,-.028],[.801,.049]],[[.437,-.044],[.712,.016],[.783,.093]],[],[[.404,-.06],[.637,.01],[.789,.087]]][id-20];
        forms.slice(1).forEach(([x,h],i)=>line(lamp,forms[i][0],y+forms[i][1],x,y+h,.016,front-.031));
        if(exotic)line(lamp,.636,y+.012,.808,y-.019,.015,front-.033);
        if(!lod)for(let j=0;j<3;j++)egg(lamp,d*(.521+j*.086),y+.013,front-.03,.026,.02,.013)
      }
      box(black,d*.618,lip+.157,front+.018,.349,.165,.074,0,0,d*.11);
      line(fogLamp,.547,lip+.16,.724,lip+.169,.014,front-.027);
      const yR=B*.78;
      box(trim,d*.617,yR,rear-.014,.504,.183,.076);
      if(id===27||id===20||open){
        for(const X of [.501,.708])add(new T.TorusGeometry(id===27?.077:.056,.017,7,32),brake,d*X,yR,rear+.033)
      }else if(off)box(brake,d*.79,yR-.044,rear+.03,.101,.329,.037);
      else{
        line(brake,round||exotic?0:.363,yR,.809,yR+.025,.02,rear+.035);
        line(brake,.801,yR+.026,.684,yR-.053,.016,rear+.037);
        if(exotic)line(brake,.69,yR+.006,.814,yR-.039,.016,rear+.038)
      }
      if(id===26)box(black,d*.184,nose*.532,front-.01,.327,.432,.066,0,0,d*.08);
      if(exotic||id===25)box(trim,d*(W*.989),B*.611,.524,.043,.249,.404,-.47);
      if(off)box(trim,d*.706,H+.061,-.027,.058,.053,1.49);
      if(id===25||exotic)stem(trim,[.217,nose*.986,front+.09],[.468,B*.989,-1.15],.018)
    }
    box(cf,0,lip+.132,rear-.033,W*1.684,.181,.14);
    box(cf,0,lip,front+.052,1.74,.073,.184);
    box(black,0,lip+.18,front,.831,.306,.064);
    if(!lod)for(let j=-7;j<=7;j++)box(metal,j*.051,lip+.179,front-.036,.008,.25,.016);
    if(pick){
      box(cf,0,B+.025,1.853,1.77,.035,1.59);
      for(const d of [-1,1])box(trim,d*.983,B+.036,1.921,.091,.065,1.631);
      box(body,0,B-.14,L,1.79,.335,.072)
    }
    if(id===23){
      rod(tyre,[0,.991,L],[0,.991,L+.235],.399);
      rod(metal,[0,.991,L+.225],[0,.991,L+.248],.228);
      rod(cf,[0,.991,L+.247],[0,.991,L+.26],.159)
    }
    if(tune.splitter)box(trim,0,lip-.046,front-.085,W*1.94,.035,.24);
    if(tune.wing||id===27||hatch){
      const high=hatch?H+.032:B+(tune.wing?.277:.144),z=rear-(hatch?.551:.248);
      for(const d of [-1,1])box(trim,d*.57,high-.09,z,.039,.184,.146);
      box(trim,0,high,z,W*1.73,.049,.251,-.11)
    }
    if(tune.diffuser)for(let j=-4;j<=4;j++)box(trim,.156*j,lip-.041,rear-.094,.027,.161,.342,-.14);
    if(tune.tailbar)box(brake,0,B*.789,rear+.043,W*1.642,.042,.022);
    if(tune.led)box(glowTrim,0,lip+.025,L+.041,W*1.62,.028,.023);
    const outlets=[];
    for(const d of [-1,1]){
      const p=[d*.562,lip+.075,L+.125];outlets.push(p);
      rod(tune.tips?teal:metal,[d*.562,p[1],L-.107],p,tune.tips?.082:.064);
      rod(black,p,[p[0],p[1],p[2]+.004],tune.tips?.071:.052)
    }
    if(!lod){
      c.fillStyle='#e7e8d8';c.fillRect(221,461,536,110);c.fillStyle='#101524';c.font='bold 88px Arial';c.fillText('PV   '+(326+id*13),489,518);
      c.fillStyle='#1133b2';c.fillRect(221,461,39,110);map.needsUpdate=true;
      decal(0,lip+.302,L+.057,.488,.103,0,0,[221,461,536,110]);
      if(pick||id===23)decal(0,nose*.73,front-.084,.676,.084,0,Math.PI,[0,0,1024,128]);
      else decal(0,B*.87,L+.05,.274,.035,0,0,[0,0,1024,128])
    }
    finish(car);
    car.userData={outlets,wheels,brake,lamp,fogLamp,lightX:.64,paintWidth:canvas.width};
    return car
  }
  function helmet(h,z,open){
    if(lod)return;
    for(const d of [-1,1]){
      rod(metal,[.148*d,h,z],[.173*d,h,z],.027);
      rod(cf,[.172*d,h,z],[.178*d,h,z],.016);
      if(!open){
        for(let j=0;j<3;j++)rod(j===1?white:body,[d*.14,h+.075+j*.019,z-.098],[d*.148,h+.054+j*.019,z+.049],.009)
      }
    }
    if(!open){
      const band=new T.TorusGeometry(.166,.014,5,40).rotateX(Math.PI/2);
      add(band,body,0,h-.031,z)
    }
  }
  function driver(height,open=false){
    helmet(height+.055,-.05,open);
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
      decal(0,.793,1.31,.307,.324,-1.67,0,[0,132,251,242]);egg(metal,0,.935,.58,.083,.045,.086);
      driver(.938,true);
      for(let d of [-1,1]){
        if(!lod){
          for(let j=0;j<15;j++)egg(metal,d*(.556-.0062*j),.632,.02+j*.072,.01,.01,.01);
          for(let j=0;j<10;j++)rod(trim,[d*.452,.69,-1.41+j*.077],[d*.517,.563,-1.375+j*.077],.008)
        }
        link(d,-1.27);link(d,1.32);
        rod(metal,[d*.22,.848,-.47],[d*.43,.932,-.447],.013);
        egg(body,d*.444,.934,-.448,.08,.048,.067);
        rod(metal,[d*.44,.214,.5],[d*.51,.25,1.9],.055,.046);
        for(let j=0;j<7;j++)box(metal,d*.32,.8,-1.22+j*.074,.092,.012,.018,0,0,-.55*d);
        decal(.568*d,.463,.012,.456,.416,0,d*Math.PI/2,[0,132,251,242])
      }
      decal(0,.875,-1.51,.376,.266,-1.38,Math.PI,[0,132,251,242]);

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
      decal(0,1.085,2.123,1.29,.326,-1.7,Math.PI,[264,132,744,240]);
      decal(0,1.027,2.416,1.52,.111,-.1,0,[0,2,1024,124]);
      return
    }
    if(hyper){
      // Bolide X. Blue spine, floating front arches, horseshoe grille and X optics.
      const carbon=trim,black=mat(0x080c13,.24,.31),blade=mat(0x0d293a,.65,.195);
      const optic=mat(0xfafcff,.04,.16,{emissive:0xc2ecff,emissiveIntensity:1.55});
      optic.side=blade.side=lamp.side=T.DoubleSide;
      const dl=mat(0x05080d,.05,.68);
      shell(carbon,[[-2.413,.218,.14,.425],[-2.151,.69,.107,.491],[-1.535,.836,.094,.547],[-.83,.871,.108,.598],[-.19,.864,.111,.665],[.886,.908,.119,.736],[1.725,.91,.118,.681],[2.217,.785,.132,.583]],.54);
      // Central blue nose with a narrow ridge and two deep cooling ducts.
      shell(body,[[-2.49,.182,.276,.494],[-2.371,.443,.387,.52],[-2.193,.626,.419,.547],[-1.881,.706,.432,.565],[-1.345,.635,.469,.638],[-.949,.512,.52,.672],[.45,.579,.482,.617],[1.835,.477,.351,.583]],.68);
      shell(cf,[[-2.445,.019,.473,.505],[-2.092,.014,.541,.565],[-1.314,.018,.591,.633],[-1.038,.009,.632,.654]]);
      // Curved cockpit, carbon roof with functional-looking inlet and dorsal fin.
      shell(glass,[[-1.255,.29,.573,.66],[-1.076,.465,.585,.766],[-.721,.548,.597,.935],[-.31,.551,.612,1.06],[.148,.541,.603,1.096],[.501,.524,.614,1.077],[.981,.461,.577,.953],[1.489,.354,.534,.773]],.81);
      shell(carbon,[[-.496,.071,.994,1.018],[-.178,.345,1.026,1.101],[.32,.42,1.021,1.126],[.735,.409,.958,1.054],[1.24,.418,.69,.919],[1.857,.408,.573,.791],[2.169,.237,.504,.706]],.65);
      shell(body,[[-.326,.181,1.075,1.192],[-.238,.207,1.062,1.224],[.135,.19,1.061,1.203],[.78,.081,1.005,1.063]],.58);
      shell(dl,[[-.342,.163,1.103,1.179],[-.314,.164,1.097,1.188]],.53);
      shell(carbon,[[.476,.023,1.033,1.089],[.92,.025,.942,1.064],[1.689,.027,.709,1.054],[2.125,.023,.562,1.083]],.38);
      rod(body,[0,1.092,.763],[0,1.099,2.117],.011);
      // Grille. A flattened base, arch, mesh, red oval and chamfered lip.
      shell(dl,[[-2.554,.209,.125,.451],[-2.489,.21,.114,.449]],.58);
      for(let d of [-1,1]){
        let prev=[.196*d,.119,-2.548];
        for(let i=0;i<17;i++){
          const a=Math.PI*.5*i/16,pt=[d*.207*Math.cos(a),.288+.18*Math.sin(a),-2.552+.017*Math.sin(a)];
          rod(carbon,prev,pt,.035);rod(metal,[prev[0],prev[1],prev[2]-.033],[pt[0],pt[1],pt[2]-.033],.005);prev=pt
        }
      }
      if(!lod)for(let j=-7;j<=7;j++){
        const x=j*.026;
        rod(cf,[x,.14,-2.56],[x,.29+.155*Math.sqrt(1-(x/.206)**2),-2.56],.003);
        if(j>=-5&&j<5)box(cf,0,.277+.024*j,-2.562,.366,.003,.003)
      }
      egg(metal,0,.411,-2.589,.069,.036,.012);egg(brake,0,.411,-2.598,.06,.029,.009);

      box(carbon,0,1.054,2.014,2.026,.061,.356,-.103);
      box(body,0,1.063,2.148,2.058,.064,.076,-.103);
      decal(0,1.103,2.02,1.62,.231,-1.685,0,[0,2,1024,124]);
      decal(0,.619,2.242,.479,.077,0,0,[264,132,744,240]);
      for(let d of [-1,1]){
        // Wheel pods leave the matte black aero discs and tyre shoulders exposed.
        const arches=[[-2.281,.161,.389,.494,.749*d],[-2.202,.254,.412,.596,.747*d],[-2.015,.267,.519,.719,.765*d],[-1.752,.279,.569,.8,.783*d],[-1.511,.261,.58,.817,.79*d],[-1.23,.237,.495,.763,.795*d],[-.942,.192,.409,.663,.823*d],[-.664,.091,.337,.573,.831*d]];
        shell(body,arches,.573);
        shell(carbon,[[.72,.114,.268,.654,.747*d],[1.193,.201,.311,.788,.818*d],[1.63,.233,.445,.833,.835*d],[1.963,.24,.323,.798,.818*d],[2.274,.183,.245,.643,.795*d]],.51);
        shell(dl,[[-2.078,.022,.547,.565,.416*d],[-2.019,.093,.533,.583,.445*d],[-1.711,.108,.54,.619,.451*d],[-1.334,.061,.55,.646,.426*d],[-1.151,.022,.575,.667,.389*d]],.75);
        rod(body,[.294*d,.54,-2.182],[.342*d,.645,-1.304],.019,.029);
        shell(dl,[[-2.393,.04,.282,.374,.337*d],[-2.334,.224,.198,.421,.502*d],[-2.217,.343,.165,.438,.599*d],[-2.024,.317,.183,.471,.647*d],[-1.794,.166,.208,.502,.624*d]],.38);
        rod(cf,[d*.186,.418,-2.492],[d*.942,.457,-2.233],.044,.034);
        // Fit a recessed strip and two crossing blades directly to the fender
        // profile. The surface and the light guides use the same stations.
        function wrapLight(material,from,to,width,depth){
          const pos=[],ix=[],dy=to[1]-from[1],dx=to[0]-from[0],len=Math.hypot(dx,dy);
          const steps=lod?12:32;
          for(let j=0;j<=steps;j++){
            const t=j/steps;
            for(const sign of [-1,1]){
              const shift=sign*width*(.69+.31*Math.sin(t*Math.PI));
              const x=mix(from[0],to[0],t)-shift*dy/len,z=mix(from[1],to[1],t)+shift*dx/len;
              const k=z<arches[1][0]?0:1;
              const a=arches[Math.max(0,k-1)],b=arches[k],c=arches[k+1],e=arches[k+2];
              const h=clamp((z-b[0])/(c[0]-b[0]),0,1);
              const at=m=>lod?mix(b[m],c[m],h):mix(b[m],c[m],h*h*(3-2*h))+h*(1-h)*((1-h)*(c[m]-a[m])-h*(e[m]-b[m]))*.5;
              const fraction=Math.min(.99,Math.abs((x-Math.abs(at(4)))/at(1)));
              const y=(at(2)+at(3)+(at(3)-at(2))*Math.pow(1-Math.pow(fraction,2/.573),.573/2))*.5;
              pos.push(d*x,y+depth,z-depth*.55)
            }
            if(j){
              const o=j*2;
              if(d===-1)ix.push(o-2,o,o-1,o-1,o,o+1);
              else ix.push(o-2,o-1,o,o-1,o+1,o)
            }
          }
          const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
          g.setIndex(ix);g.computeVertexNormals();add(g,material)
        }
        for(const [a,b,width] of [[[.576,-2.253],[.964,-2.036],.0145],[[.793,-2.257],[.728,-2.028],.0115]]){
          wrapLight(blade,a,b,width+.005,.0045);
          wrapLight(lamp,a,b,width,.008);
          wrapLight(optic,a,b,width*.61,.011)
        }
        for(let j=0;j<4;j++){
          const x=d*(.656+j*.056),z=-2.299+j*.014;
          box(dl,x,.424,z,.055,.036,.027,.02,d*.24);
          box(lamp,x,.425,z-.014,.036,.014,.006,0,d*.24)
        }
        rod(fogLamp,[d*.56,.184,-2.355],[d*.648,.181,-2.328],.008);
        shell(body,[[-2.377,.036,.18,.27,d*.344],[-2.322,.145,.161,.234,d*.544],[-2.225,.17,.15,.209,d*.785],[-2.139,.083,.167,.254,d*.908]],.76);
        for(let j=0;j<5;j++)box(cf,d*.815,.797-j*j*.005,-1.447+j*.067,.216,.013,.028,.12);
        // Swept carbon doors, arching blue intake frames, lip and skirt.
        shell(carbon,[[-1.08,.104,.21,.466,.823*d],[-.856,.164,.155,.558,.833*d],[-.44,.191,.179,.603,.816*d],[.239,.169,.207,.665,.8*d],[.818,.178,.133,.749,.845*d],[1.269,.142,.159,.721,.87*d]],.43);
        shell(body,[[-.81,.063,.583,.618,.643*d],[.14,.135,.62,.667,.683*d],[.613,.163,.637,.81,.706*d],[.991,.111,.711,.868,.792*d],[1.281,.055,.768,.803,.823*d]],.47);
        shell(body,[[-.886,.012,.167,.227,d*.922],[-.568,.023,.163,.185,d*.972],[.037,.017,.19,.218,d*.938],[.88,.022,.132,.158,d*.967],[1.127,.009,.155,.191,d*.962]],.73);
        shell(black,[[.364,.026,.635,.675,.982*d],[.693,.079,.53,.694,.984*d],[.927,.073,.464,.743,.992*d],[1.029,.025,.413,.752,.99*d]],.42);
        for(let j=0;j<6;j++)box(cf,1.065*d,.598,.711+j*.048,.01,.124+.024*j,.012,.16);
        rod(cf,[d*.51,.793,-.678],[d*.874,.783,-.867],.014,.021);egg(carbon,d*.919,.784,-.882,.099,.043,.076);
        for(let j=0;j<3;j++)box(black,d*1.004,.378,-.727+.101*j,.037,.353,.047,.234);
        rod(carbon,[.748*d,.703,1.681],[.781*d,1.04,2.017],.039,.061);
        box(carbon,d*1.011,1.026,2.015,.025,.246,.45,-.099);
        box(body,d*1.023,1.134,2.014,.012,.029,.452,-.099);
        // Deep rear vent, four central pipes and X rear lamps.
        box(black,d*.573,.418,2.268,.702,.407,.066,0,d*.043);
        for(let v of [-1,1]){
          rod(brake,[.285*d,.489+v*.143,2.333],[.935*d,.475-v*.152,2.332],.021,.019);
          rod(metal,[.107*d,.421+.079*v,2.165],[.107*d,.421+.079*v,2.376],.077,.08);
          rod(dl,[.107*d,.421+.079*v,2.37],[.107*d,.421+.079*v,2.381],.066)
        }
        for(let j=0;j<5;j++)box(cf,d*(.168+.159*j),.203,2.15,.023,.129,.406,-.092);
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
      if(!personal)decal(d*.926,.362,.151,1.05,.181,0,d*Math.PI/2,[264,132,744,240]);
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
  decal(0,.516,-1.25,.25,.267,-1.39,Math.PI,[0,132,251,242]);
  egg(cf,0,.554,-.123,.266,.088,.47);
  shell(body,[[.115,.11,.524,.776],[.22,.162,.52,1.054],[.348,.179,.488,1.078],[.52,.179,.441,1.036],[.83,.158,.345,.926],[1.33,.102,.287,.709],[1.76,.054,.285,.551],[1.99,.023,.303,.44]],.84);
  egg(cf,0,.917,.212,.118,.099,.053);
  box(cf,0,1.087,.342,.038,.077,.054);
  box(gold,0,1.132,.342,.214,.029,.054);
  shell(trim,[[.48,.016,.978,1.055],[.75,.017,.899,1.002],[1.62,.014,.556,.747],[1.68,.012,.563,.659]]);
  helmet(.754,-.105,false);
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
    if(spec===1&&kind!=='will'){
      shell(trim,[[-.395,.018,.553,.606,.544*x],[-.27,.086,.596,.643,.54*x],[.04,.082,.625,.654,.51*x],[.43,.052,.56,.61,.471*x],[.77,.013,.501,.54,.39*x]]);
      box(trim,.983*x,.287,-2.324,.08,.019,.485,-.069);
    }
    if(spec===2){
      shell(cf,[[-.465,.025,.544,.596,.562*x],[-.27,.142,.578,.674,.538*x],[.04,.14,.609,.684,.53*x],[.43,.113,.566,.626,.487*x],[.77,.065,.491,.553,.414*x],[1.08,.015,.43,.472,.345*x]]);
      box(trim,.78*x,.212,-2.28,.071,.019,.424,-.295);
    }
    shell(trim,[[-.483,.01,.46,.51,.832*x],[-.27,.016,.476,.539,.85*x],[.04,.015,.496,.55,.853*x],[.43,.019,.443,.493,.825*x],[.77,.026,.338,.41,.725*x],[1.22,.013,.21,.233,.509*x]]);
    if(!personal&&kind!=='audi'&&lod)decal(.876*x,.392,-.073,.559,.138,0,x*Math.PI/2,[264,132,744,240]);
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
    if(!lod){
      for(let j=0;j<5;j++)box(trim,x*(.509+j*.102),.097,1.271,.016,.076,.383,-.079,x*.148);
      rod(trim,[x*.87,.137,-.488],[x*.87,.169,1.162],.009);
      for(let j=0;j<5;j++)box(cf,x*.569,.667+j*.041,2.227,.012,.014,.263,-.18);
      for(let j=0;j<4;j++)box(metal,x*(.201+j*.218),.072,-2.563,.017,.041,.134,-.085);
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
          if(!personal)box(metal,d*.874,.39,-.278+j*.134,.012,.342,.071,.452);
          add(new T.TorusGeometry(.077,.008,5,20).rotateY(Math.PI/2),white,.885*d,.392,.264+j*.108)
        }
        box(trim,0,.958,2.437,1.011,.036,.05)
      }
      if(kind==='papaya')shell(cf,[[.208,.058,.33,.567,.771*d],[.338,.123,.261,.573,.733*d],[.661,.121,.254,.501,.665*d],[.91,.039,.316,.455,.56*d]],.61);
      if(kind==='silver')rod(trim,[d*.822,.562,-.36],[d*.845,.516,.477],.026);
      if(kind==='papaya')box(body,d*.609,.224,-2.151,.741,.028,.132,-.13)
    }
  }
  }
  for(const d of [-1,1]){
    if(!hyper){
      const x=d*lightX,y=lightY,z=lightZ-.051;
      const round=retro||old,sz=retro?.076:.058;
      if(round){
        egg(cf,x,y,z+.046,sz*1.14,sz*1.14,.087);
        add(new T.TorusGeometry(sz,.009,8,36),old?trim:metal,x,y,z);
        egg(lamp,x,y,z,sz,sz,.037);
        if(!lod)for(let i=-2;i<=2;i++)box(white,x+i*.02,y,z-.033,.003,sz*1.37,.006)
      }else{
        const shape={
          spark:[[.68,.17],[.9,.18],[.948,.257]],
          gravity:[[.695,.262],[.929,.274],[.96,.141]],
          env:[[.97,.119],[.907,.26],[.641,.235]],
          will:[[.685,.189],[.814,.218],[.958,.221]],
          silver:[[.632,.14],[.721,.145],[.838,.233],[.946,.259]],
          audi:[[.677,.206],[.78,.206],[.844,.164],[.946,.215]],
          papaya:[[.728,.166],[.948,.226],[.843,.261]]
        }[kind]||[[.697,.195],[.921,.22]];
        for(let j=1;j<shape.length;j++){
          const edge=(q,dz)=>[q[0]*d,q[1],z+dz];
          for(const [m,w,at] of [[cf,.034,.01],[metal,.022,-.007],[lamp,.012,-.021]])rod(m,edge(shape[j-1],at),edge(shape[j],at),w)
        }
        for(const a of shape)egg(lamp,a[0]*d,a[1],z-.02,.014,.014,.012);
        rod(cf,[.843*d,.179,z+.016],[.82*d,.117,-2.36],.021);
        if(precision)for(let j=0;j<4;j++)egg(lamp,(.754+j*.037)*d,.166,z-.011,.012,.014,.016)
      }
    }
    if(!hyper)egg(fogLamp,d*(lightX-.127),lightY-.072,lightZ-.029,.046,.032,.039);
    if(kind&&!hyper)egg(brake,d*(retro?.211:old?.31:.44),retro?.48:.35,retro?1.961:old?1.935:2.182,.087,.023,.037)
  }
  if(team){
    // Project the artwork onto the same superellipse as the intake/sidepod.
    function wrapSide(i,start,side,z,y,width,height,offset=.003){
      const shape=lofts.find(o=>o.stations[0][0]===start&&(!o.stations[0][4]||Math.sign(o.stations[0][4])===side));
      if(!shape)return;
      const {stations:S,power:k}=shape,n=lod?4:18,g=new T.PlaneGeometry(1,1,n,4);
      const {uv,position:p}=g.attributes,[tx,ty,tw,th]=tiles[i];
      for(let j=0;j<p.count;j++){
        const a=uv.getX(j),b=uv.getY(j),Z=z-side*(a-.5)*width,Y=y+(b-.5)*height;
        let t=1;while(t<S.length-1&&S[t][0]<Z)t++;
        const A=S[t-1],B=S[t],f=clamp((Z-A[0])/(B[0]-A[0]),0,1);
        const q=m=>mix(A[m]||0,B[m]||0,f);
        const fraction=clamp(Math.abs((2*Y-q(3)-q(2))/(q(3)-q(2))),0,.99);
        const X=q(4)+side*(q(1)*(1-fraction**(2/k))**(k/2)+offset);
        p.setXYZ(j,X,Y,Z);uv.setXY(j,(tx+a*tw)/1024,1-(ty+(1-b)*th)/H)
      }
      g.computeVertexNormals();add(g,label)
    }
    const tag=(i,x,y,z,w,h,rx,ry)=>decal(x,y,z,w,h,rx,ry,tiles[i]);
    const both=(i,x,y,z,w,h)=>{for(const d of [-1,1])tag(i,d*x,y,z,w,h,0,d*Math.PI/2)};
    const top=(i,x,y,z,w,h,pitch=0)=>tag(i,x,y,z,w,h,-Math.PI/2+pitch,Math.PI);
    // Conform the small top-side artwork to the changing width and crown
    // of the loft instead of hovering a flat label above the body.
    function skin(i,start,side,z,x,w,h){
      const shape=lofts.find(o=>o.stations[0][0]===start&&(!o.stations[0][4]||Math.sign(o.stations[0][4])===side));
      if(!shape)return;
      const {stations:S,power:k}=shape,g=new T.PlaneGeometry(1,1,16,10);
      const {uv,position:p}=g.attributes,[tx,ty,tw,th]=tiles[i];
      for(let j=0;j<p.count;j++){
        const a=uv.getX(j),b=uv.getY(j),Z=z+(b-.5)*h,X=x-(a-.5)*w;
        let t=1;while(t<S.length-1&&S[t][0]<Z)t++;
        const A=S[t-1],B=S[t],f=clamp((Z-A[0])/(B[0]-A[0]),0,1);
        const q=m=>mix(A[m]||0,B[m]||0,f);
        const extent=clamp(Math.abs((X-q(4))/q(1)),0,.998);
        const Y=(q(3)+q(2)+(q(3)-q(2))*(1-extent**(2/k))**(k/2))*.5;
        p.setXYZ(j,X,Y+.003,Z);uv.setXY(j,(tx+a*tw)/1024,1-(ty+(1-b)*th)/H)
      }
      g.computeVertexNormals();add(g,label)
    }
    if(personal){
      const start=retro?-1.88:old?-2.38:hyper?-1.08:id<=12?-.935:-.56;
      for(const d of [-1,1])wrapSide(20,start,d,retro?-.631:old?-.48:id===15?-.163:-.04,retro?.374:old?.305:.38,retro?.636:old?.67:id===15?.61:id<=12?.95:.76,retro?.167:old?.138:.166,.014);
      if(retro){
        // The vintage car has a rounded tail in place of a rear wing.
        skin(20,-1.88,1,1.692,0,.427,.126)
      }else if(!old&&!hyper&&id<=12){
        for(const d of [-1,1])skin(20,-.935,d,.42,d*.546,.462,.153)
      }
    }
    if(!lod)for(const d of [-1,1]){
      if(retro){
        wrapSide(16,-1.88,d,-.518,.508,.334,.058);
        wrapSide(19,-1.88,d,.426,.515,.164,.051);
        skin(17,-1.88,d,-.705,d*.296,.194,.069);
        wrapSide(18,-1.88,d,1.091,.504,.235,.047);
        for(let j=0;j<7;j++){
          const z=-1.24+j*.075;
          rod(cf,[.247*d,.844,z],[.357*d,.8,z+.013],.009);
          rod(body,[.246*d,.853,z+.011],[.357*d,.81,z+.025],.012)
        }
        rod(metal,[d*.324,.617,.718],[d*.476,.427,.784],.009);
      }else if(old){
        top(16,d*.635,.579,.515,.186,.155);
        if(!personal)wrapSide(19,-2.38,d,-.457,.308,.32,.052);
        if(d===-1)both(17,.854,.353,.676,.177,.062);
        top(18,d*.725,.173,-2.194,.232,.057,-.126);
        for(let j=0;j<5;j++){
          const z=.89+j*.134;
          rod(cf,[.39*d,.65,z],[.402*d,.661,z],.05);
          rod(metal,[.318*d,.337,z],[.392*d,.212,z+.132],.024);
          rod(metal,[.392*d,.212,z+.132],[.27*d,.27,1.851],.023)
        }
      }else if(hyper){
        if(!personal)wrapSide(17,-1.08,d,-.104,.458,.512,.076);
        if(!personal)wrapSide(18,-1.08,d,-.113,.391,.274,.041);
        wrapSide(19,-1.08,d,.296,.285,.318,.053);
        skin(16,-2.49,d,-1.745,.244*d,.153,.045);
        for(let j=0;j<5;j++){
          const z=-.575+j*.099;
          rod(metal,[d*.955,.194,z],[d*.958,.203,z+.021],.005)
        }
      }else if(['spark','gravity','env'].includes(kind)){
        wrapSide(16,-.935,d,-.504,.254,.252,.057);
        wrapSide(17,-.935,d,.812,.268,.298,.05);
        wrapSide(18,.237,d,.418,.693,.221,.042);
        skin(19,-.724,d,.397,d*.571,.422,.079);
        if(kind==='spark'){
          skin(0,-.724,d,-.063,d*.515,.514,.139);
          for(let j=0;j<6;j++)for(let n=0;n<5;n++){
            const t=(j-2.5)*.164;
            const g=new T.CircleGeometry(.015+j*.001,3).rotateX(-Math.PI/2+t);
            add(g,trim,d*(.765+.058*n),.36+.44*Math.cos(t),-1.57+.44*Math.sin(t))
          }
        }
        if(kind==='gravity')skin(8,-.724,d,-.021,d*.525,.548,.086);
        if(kind==='env')skin(3,-.724,d,.072,d*.535,.504,.108);
        for(let j=0;j<8;j++)box(cf,d*.905,.314+j*.031,.967,.079,.011,.147,.12)
      }else{
        const blue=kind==='will',pap=kind==='papaya',red=kind==='audi';
        if(!red&&!personal)wrapSide(1,-.56,d,-.062,.375,.503,.133,.006);
        if(red){
          // Separate the four rings from both captions.
          wrapSide(16,.115,d,.93,.579,.31,.06);
          wrapSide(17,.115,d,.91,.506,.227,.044);
        }else if(pap){
          wrapSide(16,.208,d,.479,.302,.25,.051,.009);
          tag(17,.891*d,.145,.186,.424,.044,0,d*Math.PI/2)
        }else{
          wrapSide(16,-.56,d,.467,.371,.305,.068);
          wrapSide(17,-.56,d,.431,.304,.248,.041)
        }
        wrapSide(18,-2.63,d,-.643,.285,.255,.051);
        wrapSide(19,.115,d,kind==='silver'?.414:.609,.672,.251,.049);
        if(blue){
          skin(11,-.56,d,-.178,d*.519,.425,.091);
          skin(0,-.56,d,.03,d*.514,.49,.136);
        }
        if(red){
          skin(3,-.56,d,-.115,d*.552,.39,.188);
          for(let j=0;j<3;j++)box(trim,d*.61,.128+j*.063,-2.467+j*.157,.772,.023,.174,-.265-j*.06,.047*d);
        }
        if(pap){
          wrapSide(6,.115,d,.387,.677,.138,.097);
          skin(7,-.56,d,-.198,d*.534,.437,.116);
        }
        if(kind==='silver')skin(3,-.56,d,-.043,d*.527,.476,.092);
        // Pitot pair, wing adjusters and louver fins.
        rod(metal,[.125*d,.498,-1.1],[.118*d,.603,-1.115],.004,.002);
        for(let j=0;j<3;j++){
          rod(metal,[d*.925,.139,-2.482+j*.135],[d*.925,.218,-2.411+j*.135],.005);
          box(cf,d*.86,.209+j*.031,.547,.011,.014,.254,.07)
        }
      }
    }
    if(retro){
      top(3,0,.745,-2.106,.198,.087,.29);
      for(let d of [-1,1]){egg(warm,.39*d,.759,-.713,.04,.019,.046);egg(body,.39*d,.769,-.713,.026,.015,.031)}
    }else if(old){
      top(3,0,.376,-1.47,.281,.245,.21);top(4,0,.475,-1.007,.197,.082,.21);
      for(const d of [-1,1]){wrapSide(1,-2.38,d,-.395,.422,.68,.097);wrapSide(6,-2.38,d,-.112,.516,.19,.038)}
      both(4,.857,1.013,1.963,.2,.08);both(5,.857,.948,2.139,.301,.083);
      for(let d of [-1,1]){top(8,d*.654,.583,.354,.267,.218);top(4,d*.773,.178,-2.277,.305,.066,-.13)}
    }else if(hyper){
      tag(3,0,.411,-2.611,.099,.022,0,Math.PI);both(2,1.023,.298,-.47,.36,.065);
      both(0,1.032,1.069,2.01,.36,.088);both(4,.937,.22,-.125,.32,.045);
      top(0,0,1.239,-.088,.266,.091,-.08);
    }else if(['spark','gravity','env'].includes(kind)){
      const env=kind==='env',spa=kind==='spark';
      both(4,1.038,.228,-2.214,.38,.096);both(3,1.016,.86,2.163,.321,.117);
      for(const d of [-1,1])wrapSide(3,.237,d,.707,.783,.32,.067);top(3,0,.339,-2.138,.19,.077,.15);
      if(spa)both(3,1.038,.403,-2.208,.327,.134);
      for(let d of [-1,1]){
        top(0,d*.531,.189,-2.315,.608,.095,.115);
        if(spa){
          if(lod)top(0,d*.493,.66,-.039,.48,.127,.065);
          wrapSide(6,.237,d,.823,.563,.361,.087);wrapSide(9,.237,d,.823,.507,.249,.031);
          top(3,d*.855,.799,-1.56,.337,.12);

          for(let n=0;n<12;n++)for(let j=0;j<3;j++){
            const z=-.43+n*.045;
            const g=new T.CircleGeometry(.019-n*.00082,3).rotateY(d*Math.PI/2);add(g,trim,d*.904,.516+j*.038-n*.006,z)
          }
        }
        if(env){if(lod)top(3,d*.519,.665,.159,.58,.122);top(9,d*.55,.189,-2.238,.146,.069,.11)}
      }
      if(spa){for(const d of [-1,1]){wrapSide(5,.237,d,.518,.956,.194,.073);wrapSide(7,.237,d,.702,.67,.324,.066)}top(8,0,.423,-1.746,.21,.057,.16);top(11,0,.383,-1.938,.204,.059,.19)}
      if(env){for(const d of [-1,1])wrapSide(5,.237,d,.542,.943,.253,.061);both(8,.928,.253,.167,.772,.046);both(6,.928,.182,.44,.302,.048);both(7,.914,.127,.069,1.326,.044)}
      if(kind==='gravity'&&!lod){
        for(const d of [-1,1])for(let n=0;n<11;n++){
          const a=(n-5)*.242;
          const yy=.36+.434*Math.cos(a),zz=-1.57+.434*Math.sin(a);
          rod(trim,[.69*d,yy,zz],[1.044*d,yy-.013,zz+.058*(n%2?1:-1)],.004)
        }
      }
      if(kind==='gravity'){both(4,.925,.475,-.23,.29,.069);top(8,0,.382,-1.911,.21,.062,.17)}
    }else{
      const pap=kind==='papaya',blue=kind==='will',ag=kind==='silver',red=kind==='audi';
      both(4,1.024,.16,-2.38,pap?.294:.398,.081);
      for(const d of [-1,1])wrapSide(5,.115,d,.544,.822,.505,.13);
      for(const d of [-1,1])wrapSide(6,-2.63,d,.293,.46,.248,.076);
      if(red)both(7,.891,.146,.094,.711,.069);
      for(const d of [-1,1]){
        top(3,d*.597,.153,-2.451,.714,.108,.257);
        if(blue)top(0,d*.597,.274,-2.141,.713,.114,.38);
        if(!red)top(ag?8:blue?11:12,d*.593,.218,-2.289,.659,.099,.311);
        if(blue){
          if(lod){top(5,d*.539,.688,.102,.47,.095,-.063);top(11,d*.566,.699,-.26,.439,.092,-.041)}
          wrapSide(7,-2.63,d,-.847,.453,.32,.074);
          tag(8,d*.889,.218,-.285,.353,.068,0,d*Math.PI/2);
          wrapSide(9,-.56,d,.218,.36,.117,.117,.008);
          tag(10,d*.298,.573,-.07,.103,.097,0,d*Math.PI/2)
        }
        if(pap){
          wrapSide(0,.208,d,.468,.402,.285,.106,.007);
          if(lod)top(7,d*.507,.699,-.22,.381,.097);
          tag(8,1.035*d,.246,-2.211,.175,.057,0,d*Math.PI/2);
          tag(9,.565*d,.942,2.214,.375,.066,0,d*Math.PI/2)
        }
        if(ag){
          wrapSide(7,-2.63,d,.23,.39,.178,.057);
          if(!lod)for(let row=0;row<5;row++)for(let j=0;j<9-row;j++){
            const z=.789+j*.053+.025*(row%2),y=.58+.054*row;
            if(y>.992-.37*(z-.65))continue;
            const x=d*(.177-(z-.69)*.105);
            for(let a=0;a<3;a++)rod(white,[x,y,z],[x,y+.016*Math.cos(a*tau/3),z+.016*Math.sin(a*tau/3)],.0026)
          }
          tag(9,.568*d,.75,2.194,.367,.059,0,d*Math.PI/2);if(lod)top(3,d*.532,.683,-.131,.538,.113);tag(5,d*.568,.973,2.218,.352,.081,0,d*Math.PI/2)}
      }
      if(blue){top(9,0,.423,-1.941,.145,.129,.18);top(5,0,.371,-2.172,.202,.06,.174);top(12,0,.358,-2.243,.211,.041,.17)}
      if(pap){top(11,0,.33,-2.439,.145,.116,.14);top(10,0,.407,-1.964,.212,.064,.175)}
      if(ag){
        const badge=new T.TorusGeometry(.046,.004,5,28).rotateX(-1.399);add(badge,metal,0,.36,-2.221);
        for(let i=0;i<3;i++){const a=i*tau/3;rod(metal,[0,.36,-2.221],[.045*Math.sin(a),.36+.008*Math.cos(a),-2.221+.045*Math.cos(a)],.004)}
        top(3,0,.435,-1.819,.228,.065,.17);top(10,0,.421,-1.913,.182,.054,.17)}
      if(red){top(3,0,.351,-2.379,.197,.064,.17)}
    }
  }
  // Mouth coordinates are shared by the visible tubes and both smoke renderers.
  const outlets=[],electric=id>=10&&id<=12;
  const port=retro?[.51,.25,1.99,.062]:old?[.34,.46,2.18,.073]:hyper?[.107,.421,2.39,.075]:electric?[.29,.271,2.28,.074]:[.136,.46,2.278,.065];
  const titanium=tune.tips?mat(0x298fe6,.7,.21):metal;
  const darkBore=mat(0x080b12,.08,.64);
  for(const d of [-1,1]){
    for(const delta of hyper?[-.079,.079]:[0]){
      const x=port[0]*d,y=port[1]+delta,z=port[2]+(tune.tips?.113:0),r=port[3]*(tune.tips?1.27:1);
      const axis=k=>[x,y,z+k];
      rod(cf,axis(-.29),axis(-.13),r*.78,r);
      rod(titanium,axis(-.145),axis(-.016),r*.95,r*1.08);
      if(tune.tips)rod(gold,axis(-.105),axis(-.084),r*1.028);
      rod(metal,axis(-.017),axis(-.003),r*1.095);
      rod(darkBore,axis(-.006),axis(.001),r*.85);
      add(new T.TorusGeometry(r*.956,.008,5,24),titanium,x,y,z);
      outlets.push([x,y,z+.014])
    }
  }
  if(tune.wing){
    const y=retro?1.006:hyper?1.337:old?1.249:electric?1.134:1.203;
    const z=retro?1.742:hyper?2.104:old?2.19:electric?2.13:2.332;
    const span=retro?.764:hyper||electric?1.029:old?.885:.704;
    for(const d of [-1,1]){
      const x=d*(retro?.265:hyper?.74:old?.60:electric?.78:.49);
      box(cf,x,y-(retro?.213:.128),z-.066,.046,retro?.48:.29,.122,.18);
      box(trim,d*span,y-.023,z,.034,.222,.414,-.153);
      box(cf,d*(span+.021),y,z,.014,.124,.34,-.16)
    }
    box(cf,0,y,z,span*2,.056,.365,-.16);
    box(body,0,y+.045,z+.11,2*span,.046,.138,-.27);
    box(trim,0,y+.06,z+.182,2*span,.033,.019)
  }
  if(tune.splitter){
    const nose=retro?2.287:old?2.53:hyper?2.689:2.705,width=retro?.602:hyper?1.061:1.027;
    box(cf,0,.082,-nose+.147,width*2,.056,.354);
    box(trim,0,.093,-nose-.037,width*2,.039,.037);
    for(const d of [-1,1]){
      box(body,d*width,.145,-nose+.092,.042,.177,.333,-.14);
      rod(metal,[d*width*.756,.104,-nose],[d*width*.395,.289,-nose+.45],.014)
    }
  }
  if(tune.skirts)for(const d of [-1,1]){
    const x=retro?.609:old?.898:.994;
    box(cf,x*d,.156,.013,.141,.129,1.773);
    box(trim,d*(x+.077),.146,.035,.021,.055,1.753);
    for(let i=0;i<3;i++)box(body,d*(x+.068),.209,.55+.127*i,.065,.201,.068,-.47)
  }
  if(tune.diffuser){
    const z=retro?1.896:old?2.176:hyper?2.408:2.389,w=retro?.59:hyper?.944:.59;
    box(cf,0,.115,z-.142,w*2,.044,.535,-.117);
    for(let j=-4;j<=4;j++){
      box(cf,w*j*.247,.132,z-.064,.045,.18,.437,-.18);
      box(trim,w*j*.247,.171,z+.151,.039,.152,.021,-.18)
    }
  }
  if(tune.tailbar){
    const y=retro?.548:old?.608:hyper?.69:electric?.426:.57;
    const z=retro?2.124:old?2.103:hyper?2.362:electric?2.189:2.426,w=retro?.44:old?.524:hyper?.95:.536;
    box(cf,0,y,z,w*2,.108,.073);
    for(const d of [-1,1]){
      for(let j=0;j<10;j++)box(brake,d*w*(.045+.1*j),y,z+.045,.082*w,.055,.022);
      rod(cf,[d*w*.33,y,z],[d*.091,y-.174,z-.392],.022)
    }
  }
  if(tune.led){
    const x=retro?.564:old?.807:hyper?.976:electric?.941:.886;
    const y=retro?.225:old?.134:hyper?.112:.126;
    const z=retro?1.974:old?2.061:hyper?2.36:electric?2.187:2.37;
    const span=retro?.412:old?.51:hyper?.88:electric?.482:.51;
    for(const d of [-1,1]){
      // Rails sit outside the curved hull, with exposed end caps below the tail.
      rod(glowTrim,[x*d,y,-.827],[x*d,y,.858],.026);
      rod(glowTrim,[x*d,y,.858],[x*d*.66,y+.035,1.016],.027);
      rod(glowTrim,[x*d,y,-.827],[x*d*.65,y+.051,-1.012],.026);
      rod(glowTrim,[d*.09,retro?.378:.175,z],[span*d,retro?.408:.185,z-.038],.024);
      if(retro)rod(glowTrim,[d*.385,.384,-2.253],[d*.328,.251,-2.239],.015)
    }
    if(tune.wing)box(glowTrim,0,(retro?1.006:hyper?1.337:old?1.249:electric?1.134:1.203)+.062,(retro?1.742:hyper?2.104:old?2.19:electric?2.13:2.332)+.201,retro?1.476:1.37,.024,.021);
  }
  finish(car);
  car.userData={outlets,wheels,brake,lamp,fogLamp,lightX,paintWidth:canvas.width};
  return car;
}
