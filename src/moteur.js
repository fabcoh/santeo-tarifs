/* Moteur de tarification du comparateur Santéo.
 *
 * Même code pour la page et pour un serveur Node : le comparateur public et le CRM
 * WhatsApp doivent annoncer le même tarif au même prospect, or deux implémentations
 * finissent toujours par diverger.
 *
 * Le moteur est une fonction pure : il ne lit aucun champ, ne dessine rien et
 * n'appelle jamais le réseau. Les tarifs API SANTÉ, qui viennent d'un appel à
 * l'assureur, lui sont remis tout faits par l'appelant.
 *
 *   const {rows, warns} = Moteur.calculer({
 *     D,            // src/tarifs_all.json
 *     F,            // garanties par formule (garanties.json → gammes)
 *     sel,          // {MCCINOVA:false, …} — aucune coche = toutes les gammes
 *     age, cnjAge, hasCnj, kids,          // âges atteints dans l'année
 *     reg,          // SAL | TNS | RL | TNSRL
 *     dept, zone,   // Moteur.departement(cp) et Moteur.zones(D)[dept]
 *     apicil,       // {profil, etat:"ok|attente|erreur", tarifs, message, approche, cpExact}
 *     april,        // {etat:"ok|attente|erreur", produits:[{code, idx, nom, resp, niveaux:[{niv, prix}]}], famille}
 *   });
 *
 * Navigateur : window.Moteur.   Node : require("./moteur.js").
 */
(function(exporter){
"use strict";

const eur=v=>v==null?"—":v.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";

// Codes des formules API Santé, dans l'ordre d'affichage de la gamme APICIL.
const CODES_APICIL=["siApiSanteEquilibre1","siApiSanteEquilibre2","siApiSanteEquilibre3","siApiSanteEquilibre4","siApiSanteEquilibre5","siApiSanteEquilibre6","siApiSanteSerenite1","siApiSanteSerenite2","siApiSanteSerenite3","siApiSanteSerenite4","siApiSanteSerenite5"];

function parseAge(s,YEAR){
  YEAR=YEAR||new Date().getFullYear();
  s=(s||"").trim(); if(!/^\d{1,4}$/.test(s)) return null;
  const n=+s;
  if(n>=1900&&n<=YEAR) return YEAR-n;
  if(n>=0&&n<=110) return n;
  return null;
}
function deptOf(s){
  s=(s||"").trim().toUpperCase();
  if(s==="2A"||s==="2B") return s;
  if(/^\d{4,5}$/.test(s)){ // tolère un code postal complet
    if(s.length===4) s="0"+s;
    if(s.startsWith("97")) return s.slice(0,3);
    if(s.startsWith("20")) return (+s<=20190?"2A":"2B");
    return s.slice(0,2);
  }
  if(/^97\d$/.test(s)) return s;
  if(/^\d{1,2}$/.test(s)){ s=s.padStart(2,"0"); return s==="20"?"2A":s; }
  return null;
}

// Tarifs 2027 (Fabrice, 25/11/2026 : case « Tarifs ☐ 2026 ☐ 2027 », « on peut cocher les 2 années pour avoir les 2 tarifs ») :
// e.annees = [2026] par défaut (rien ne change pour un appelant qui l'ignore), [2027] ou [2026, 2027].
// Avenir et la Mutuelle Verte ont une grille 2027 (D.AN2027 : CAPEVO, CAPNR, TALIS, LPSH, AVZ ; MV, MVZ). En 2027 seul, les autres gammes ne
// sont pas affichées (Fabrice : « tu ne les affiches pas ») ; API SANTÉ et APRIL, si l'appelant les a tarifés à un effet
// en 2027 (e.apicil2027 / e.april2027, même forme que apicil / april), le sont. Âges : âge atteint en 2027
// (e.age2027 / e.cnjAge2027, sinon âge + 1). Lignes 2027 : an = 2027, gamme + « 2027 », pastille « Tarif 2027 ».
// Parenthèse « tarif 2027 » (Fabrice, 25/11/2026 : « tant que tu es en 2026, tu mets une petite parenthèse avec le tarif 2027,
// systématiquement sur tous les documents ») : e.prix2027 = true avec [2026] seul → chaque ligne 2026 qui a un tarif 2027
// (Avenir par la grille, API SANTÉ / APRIL si e.apicil2027 / e.april2027 sont fournis) porte r.prix2027 (nombre). Les lignes
// et le tri ne changent pas.
const AVENIR=["CAPEVO","CAPNR","TALIS","LPSH"];
// Gammes à grille 2027 : Avenir, et la Mutuelle Verte dès que D.AN2027.MV existe (grille 2027 reçue le 08/12/2026, avec sa
// propre carte des zones D.AN2027.MVZ, qui remplace D.MVZ pour les lignes 2027 seulement).
function gammes2027(D){ return AVENIR.concat(D&&D.AN2027&&D.AN2027.MV?["MV"]:[]); }
function lignes2027(e,avenir,api,relais26){
  const sel=e.sel||{}, coche=Object.values(sel).some(v=>v), on=k=>coche?!!sel[k]:true;
  const age27=e.age2027!=null?e.age2027:(e.age!=null?e.age+1:null);
  const cnj27=e.cnjAge2027!=null?e.cnjAge2027:(e.cnjAge!=null?e.cnjAge+1:null);
  const out=[], G27=gammes2027(e.D);
  const s27={}; G27.forEach(k=>{ s27[k]=k==="TALIS"?!!sel.TALIS:on(k); });
  if(avenir&&G27.some(k=>s27[k]))
    out.push(calculerUn(Object.assign({},e,{D:Object.assign({},e.D,e.D.AN2027),sel:s27,age:age27,cnjAge:cnj27,apicil:{},april:{etat:"vide"}})));
  if(api&&(e.apicil2027||e.april2027)){
    const sA={APICIL:on("APICIL"),APRIL:!!sel.APRIL};
    if(sA.APICIL||sA.APRIL) out.push(calculerUn(Object.assign({},e,{sel:sA,age:age27,cnjAge:cnj27,apicil:e.apicil2027||{},april:e.april2027||{etat:"vide"}})));
  }
  // Gammes sans grille 2027 (Fabrice, 09/12/2026 : « pour le moment utilise les infos 2026 pour les tarifs 2027 ») : en 2027 seul,
  // elles gardent leur grille 2026 (âge atteint en 2027), pastille « Grille 2027 non reçue ». Pas les gammes fermées avant 2027.
  if(relais26){
    const sR={}; Object.keys(e.F||{}).forEach(k=>{
      const f=FERMETURES[k]; if(G27.includes(k)||k==="APICIL"||k==="APRIL"||k==="TALIS"||(f&&f.date<="2027-01-01")) return;
      if(on(k)) sR[k]=true; });
    if(Object.keys(sR).length){
      const r=calculerUn(Object.assign({},e,{sel:sR,age:age27,cnjAge:cnj27,apicil:{},april:{etat:"vide"}}));
      r.rows.forEach(x=>{ x.relais26=true; x.chips=x.chips.concat([["alerte","Grille 2027 non reçue : tarif 2026"]]); });
      out.push(r);
    }
  }
  return out;
}
function calculer(e){
  const an=(Array.isArray(e.annees)&&e.annees.length)?e.annees.map(Number):[2026];
  const a26=an.includes(2026), a27=an.includes(2027)&&!!(e.D&&e.D.AN2027);
  if(a26&&!a27){
    const r=calculerUn(e);
    if(e.prix2027&&e.D&&e.D.AN2027){
      const p={};
      lignes2027(e,true,true).forEach(x=>x.rows.forEach(y=>{ if(isFinite(y.total)) p[y.key+"|"+y.fi]=y.total; }));
      r.rows.forEach(x=>{ const v=p[x.key+"|"+x.fi]; if(v!=null) x.prix2027=v; });
    }
    return r;
  }
  let rows=[],warns=[];
  // Deux années cochées (Fabrice, 08/12/2026 : « si les 2 années sont cochées il faut afficher les tarifs et le commercial sélectionne
  // la formule ») : API SANTÉ et APRIL ont aussi leurs lignes 2027 quand l'appelant fournit e.apicil2027 / e.april2027.
  // 2027 seul : les gammes sans grille 2027 ne sont PLUS montrées (Fabrice, 17/12/2026 : « Je ne peux pas montrer les offres 2026.
  // 2027, c'est 2027 » — remplace la règle du 09/12 « utilise les infos 2026 »). e.relais26 === true les remet (essai seulement).
  const r27=lignes2027(e,true,true,!a26&&e.relais26===true), k27={};
  if(!a26&&e.relais26!==true){
    const sel=e.sel||{}, coche=Object.values(sel).some(v=>v), G27=gammes2027(e.D), sans=[];
    Object.keys(e.F||{}).forEach(k=>{ const f=FERMETURES[k];
      if(G27.includes(k)||k==="APICIL"||k==="APRIL"||k==="TALIS"||(f&&f.date<="2027-01-01")) return;
      if(coche?sel[k]:true) sans.push((e.F[k]&&e.F[k].label)||k); });
    if(sans.length) warns.push("Grille 2027 non reçue, non proposées en 2027 : "+sans.join(", "));
  }
  r27.forEach(r=>r.rows.forEach(x=>{ k27[x.key]=1; }));
  if(a26){
    const r=calculerUn(e);
    const G27=gammes2027(e.D);
    r.rows.forEach(x=>{ if(G27.includes(x.key)||k27[x.key]){ x.an=2026; x.gamme+=" 2026"; x.chips=x.chips.concat([["info","Tarif 2026"]]); } });
    rows=rows.concat(r.rows); warns=warns.concat(r.warns);
  }
  r27.forEach(r=>{
    r.rows.forEach(x=>{ x.an=2027; x.gamme+=" 2027"; if(!x.relais26) x.chips=x.chips.concat([["info","Tarif 2027"]]); });
    rows=rows.concat(r.rows); warns=warns.concat(r.warns.map(w=>"2027 — "+w));
  });
  rows.sort((x,y)=>(x.total||0)-(y.total||0));
  return {rows,warns};
}

// Département → zone MCCI, d'après les zones de src/tarifs_all.json.
function zones(D){
  const z={};
  for(const[n,s]of Object.entries(D.ZONES)) s.split(" ").forEach(d=>z[d]=+n);
  return z;
}

// Fermetures de commercialisation (Fabrice, 04/12/2026 : « fermeture temporaire de Révoluo et RF50 et RF100 au 31/12 », sans date
// de réouverture). Jusqu'à la veille : pastille rouge « alerte » sur chaque ligne ; à partir de la date : aucune ligne, un avertissement.
// Jour de référence = e.aujourdHui (« aaaa-mm-jj ») s'il est fourni, sinon la date du jour de la machine. Exporté : FERMETURES.
const FERMETURES={REV:{date:"2026-12-31",lib:"31/12/2026",temp:true},RF50:{date:"2026-12-31",lib:"31/12/2026",temp:true},
  RF100:{date:"2026-12-31",lib:"31/12/2026",temp:true}};
function jourRef(e){ if(e&&/^\d{4}-\d{2}-\d{2}$/.test(e.aujourdHui||"")) return e.aujourdHui;
  const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function fermeture(key,e){ const f=FERMETURES[key]; if(!f) return null; const j=jourRef(e);
  return j>=f.date?{ferme:true,txt:(f.temp?"fermé temporairement à la souscription depuis le ":"plus commercialisé depuis le ")+f.lib}
    :{ferme:false,chip:["alerte","⚠ "+(f.temp?"Fermeture temporaire":"Fermeture")+" le "+f.lib]}; }
function calculerUn(e){
  const D=e.D, F=e.F, sel=e.sel||{}, api=e.apicil||{}, apr=e.april||{};
  const age=e.age, cnjAge=e.cnjAge, hasCnj=!!e.hasCnj, kids=+e.kids||0;
  const reg=e.reg||"SAL", dept=e.dept||null, zone=e.zone||null;
  // aucune coche = toutes les gammes ; coche(s) = uniquement celles-là
  const on=k=>Object.values(sel).some(v=>v)?sel[k]:true;
  const rows=[],warns=[];
  if(age==null) return {rows,warns};
  const isRL=(reg==="RL"||reg==="TNSRL"), isTNS=(reg==="TNS"||reg==="TNSRL");
  const chMadelin=isTNS?[["info","Madelin à confirmer"]]:[];
  // Conjoint hors des âges de la gamme : la gamme n'est pas tarifée du tout. Un total sans le conjoint
  // passerait pour le prix du couple (Fabrice, 09/10/2026, exemple SOLENCIA).
  function cnjHors(nom,minA,maxA){
    if(!hasCnj||cnjAge==null||(cnjAge>=minA&&cnjAge<=maxA)) return false;
    warns.push(nom+" : conjoint non éligible à "+cnjAge+" ans ("+(maxA>=100?"à partir de "+minA+" ans":"grille "+minA+"–"+maxA+" ans")+") — gamme non tarifée.");
    return true;
  }

  function push(key,fi,suffix,chips,pA,pC,pK,kidNote,incomplete){
    const total=Math.round((pA+(pC||0)+(pK||0))*100)/100,f=F[key];
    rows.push({key,fi,ins:f.ins,resp:f.resp,gamme:f.label+(suffix||""),formule:f.names[fi],
      hospO:f.hospO[fi],hospN:f.hospN[fi],honoO:f.honoO[fi],honoN:f.honoN[fi],
      dent:f.dent[fi],opt:f.opt[fi],aud:f.aud[fi],ch:f.ch[fi],md:f.md[fi],
      chips,pA,pC,pK,kidNote,total,incomplete:!!incomplete});
  }
  function mcci(key,suffix,grid,chips,minA,maxA,childPrice,childLabel){
    if(isRL||!on(key))return;
    if(age<minA||age>maxA){warns.push(F[key].label+" : non éligible à "+age+" ans (grille "+minA+"–"+maxA+" ans).");return}
    if(cnjHors(F[key].label,minA,maxA)) return;
    for(let i=0;i<F[key].names.length;i++){
      const pA=grid[age][i];
      let pC=null,cW=false;
      if(hasCnj&&cnjAge!=null) pC=grid[cnjAge][i];
      let pK=null,kidNote="";
      if(kids>0){ if(childPrice){pK=Math.round(childPrice[i]*kids*100)/100;kidNote=kids+" × "+eur(childPrice[i])+(childLabel?" — "+childLabel:"");} else kidNote="pas de tarif enfant publié"; }
      push(key,i,suffix,chips.slice(),pA,hasCnj?(cW?undefined:pC):null,pK,kidNote,(hasCnj&&cW)||(kids>0&&pK==null));
    }
  }
  // MCCINOVA, contrat non responsable : ouverte à tous les régimes, mais jamais déductible en Madelin (notice MCCINOVA 2.1 ;
  // Fabrice, 19/11/2026). Un TNS y lisait « Madelin à confirmer ».
  mcci("MCCINOVA","",D.MCCINOVA,[["nr","Non responsable"]].concat(isTNS?[["info","Pas de Madelin"]]:[]),18,90,D.MCCINOVA["18"],"tarif 18 ans");
  if(zone){
    mcci("FLEXIA","",D.FLEXIA[zone],[["resp","Responsable"]].concat(chMadelin),18,84,D.FLEXIA[zone]["E"]);
    // SOLENCIA : réservée aux retraités (notice 2.1 « Bénéficier d'une pension de retraite ») ; l'âge seul ne le dit pas,
    // d'où l'avertissement en rouge sur chaque ligne (Fabrice, 19/11/2026).
    mcci("SOLENCIA","",D.SOLENCIA[zone],[["alerte","⚠ Retraités uniquement"],["resp","Responsable"]],62,99,D.SOLENCIA[zone]["E"]);
  } else if(!isRL) warns.push("Code postal manquant ou hors zonage : FLEXIA et SOLENCIA non calculées.");
  // CAP EVOLUTION — bloc par régime
  if(on("CAPEVO")&&age>=16&&!cnjHors("CAP EVOLUTION",16,100)){
    const g=D.CAPEVO[reg];
    const a=String(Math.min(Math.max(age,16),100));
    for(let i=0;i<4;i++){
      const pA=g[a][i*2];
      let pC=null;
      if(hasCnj&&cnjAge!=null&&cnjAge>=16)pC=g[String(Math.min(Math.max(cnjAge,16),100))][i*2+1];
      const kp=g["15"][i*2],kn=Math.min(kids,2);
      const pK=kids>0?kp*kn:null;
      push("CAPEVO",i,isTNS?" TNS":(isRL?" RL":""),[["resp","Responsable"]],pA,hasCnj?pC:null,pK,
        kids>0?(kn+" × "+eur(kp)+(kids>2?" (3ᵉ+ gratuit)":"")):"",false);
    }
  }
  // CAP NR — tarif unique salarié/TNS, colonne RL sinon zone AVENIR
  if(on("CAPNR")){
    const g=D.CAPNR;
    const c=isRL?0:(dept&&D.AVZ[dept]?D.AVZ[dept]:null);
    if(c===null){ if(!isRL) warns.push("CAP NR : code postal requis pour le zonage AVENIR."); }
    else if(age>=16&&age<=100&&!cnjHors("CAP NR",16,100)){
      const a=String(age);
      for(let f=0;f<7;f++){
        const pA=g[a][f*8+c*2];
        let pC=null;
        if(hasCnj&&cnjAge!=null&&cnjAge>=16)pC=g[String(Math.min(Math.max(cnjAge,16),100))][f*8+c*2+1];
        const kp=g["15"][f*8+c*2],kn=Math.min(kids,2);
        const pK=kids>0?kp*kn:null;
        push("CAPNR",f,"",[["nr","Non responsable"]].concat(isTNS?[["info","Tarif unique sal./TNS"]]:[]),
          pA,hasCnj?pC:null,pK,kids>0?(kn+" × "+eur(kp)+(kids>2?" (3ᵉ+ gratuit)":"")):"",false);
      }
    }
  }
  // REVOLUO — base salarié × zone × régime (Alsace ×0,65 sans zone). Première ligne de grille = 18 ans (âge atteint dans l'année) ;
  // les mineurs sont tarifés comme un 18 ans (2 payants max) ; un mineur ou un 18 ans saisi en adulte donne le même tarif.
  if(on("REV")||on("RF50")||on("RF100")){
    const RZC={1:1,2:0.95,3:0.90,4:0.85,5:0.80};
    const rz=dept?D.RVZ[dept]:null;
    const isDom=dept&&dept.length===3;
    const nAd=1+((hasCnj&&cnjAge!=null)?1:0), nPers=nAd+kids;
    const fam=(nAd===2||nPers>=3)?0.90:(nAd===1&&kids===1)?0.95:1;
    const r2=v=>Math.round(v*100)/100;
    // Alignement sur le tarificateur showcase (vérifié RF100 18 ans, 5 valeurs sur 5) : grille × 0,999 arrondie au centime
    const RVALIGN=0.999;
    const coef=isRL?0.65:(rz?RZC[rz]*(isTNS?0.90:1):null);
    if(isDom) warns.push("REVOLUO : pas de souscription DOM-TOM.");
    else if(coef===null) warns.push("REVOLUO : département requis pour le zonage.");
    else if(age>80) warns.push("REVOLUO : non éligible à "+age+" ans (grille 18–80 ans).");
    else if(cnjHors("REVOLUO",18,80)) {}
    else for(const key of ["REV","RF50","RF100"]){
      if(!on(key)) continue;
      const fz=fermeture(key,e);
      if(fz&&fz.ferme){ if(key==="REV"||!on("REV")) warns.push("REVOLUO"+(key==="REV"?"":" "+key)+" : "+fz.txt+"."); continue; }
      const g0=D.RVL[key];
      const g={}; for(const a in g0) g[a]=g0[a].map(v=>v==null?v:Math.round(v*RVALIGN*100)/100);
      const L18=g["19"];                                 // la ligne « 19 » de la grille source est le tarif 18 ans
      const rowOf=a=>(a<=18)?L18:g[String(a)];
      const row=rowOf(age);
      for(let f=0;f<F[key].names.length;f++){
        const bA=row&&row[f]; if(!bA) continue;
        const pA=r2(bA*coef);
        let pC=null;
        if(hasCnj&&cnjAge!=null){
          const rw=(cnjAge<=80)?rowOf(cnjAge):null;
          pC=(rw&&rw[f])?r2(rw[f]*coef):undefined;
        }
        let pK=null,kidNote="";
        if(kids>0){const kn=Math.min(2,kids),bk=r2(L18[f]*coef);pK=r2(bk*kn);kidNote=kn+" × "+eur(bk)+(kids>2?" (3ᵉ+ gratuit)":"")+" — tarif 18 ans";}
        const tot=r2((pA+((pC&&pC!==undefined)?pC:0)+(pK||0))*fam);
        rows.push({key,fi:f,ins:F[key].ins,resp:true,gamme:F[key].label,formule:F[key].names[f],
          hospO:F[key].hospO[f],hospN:F[key].hospN[f],honoO:F[key].honoO[f],honoN:F[key].honoN[f],
          dent:F[key].dent[f],opt:F[key].opt[f],ch:F[key].ch[f],md:F[key].md[f],
          chips:(fz&&fz.chip?[fz.chip]:[]).concat([["resp","Responsable"]]).concat(fam<1?[["info","Réduction famille −"+Math.round((1-fam)*100)+" %"]]:[]),
          pA,pC:hasCnj?pC:null,pK,kidNote,total:tot,incomplete:false,
          // sans le souscripteur parmi les assurés (enfants ± conjoint seuls) : même règle famille, un adulte de moins
          noSubTotal:r2(((pC||0)+(pK||0))*(((nAd-1)===2||(nPers-1)>=3)?0.90:((nAd-1)===1&&kids===1)?0.95:1))});
      }
    }
  }
  // MUTUELLE VERTE GCI — âge réel, ZT1-4 (régime général) ou grille Alsace-Moselle, 2 enfants payants
  if(on("MV")){
    const g=D.MV;
    const mz=isRL?"AL":(dept?(D.MVZ[dept]!==undefined?String(D.MVZ[dept]):null):null);
    const mvAge=a2=>String(Math.min(Math.max(a2,18),85));
    if(dept&&dept.length===3) warns.push("M. VERTE : grille DOM non fournie (gamme courtage).");
    else if(mz===null) warns.push("M. VERTE : zone inconnue pour ce département — non calculée.");
    else if(age<18) warns.push("M. VERTE : adhésion à partir de 18 ans.");
    else if(cnjHors("M. VERTE",18,200)) {}
    else {
      const gr=g[mz];
      if(kids>2) warns.push("M. VERTE : 2 enfants payants appliqués — la gratuité du 3ᵉ enfant et suivants est à confirmer auprès de la mutuelle.");
      for(let f=0;f<5;f++){
        const pA=gr[mvAge(age)][f];
        let pC=null;
        if(hasCnj&&cnjAge!=null) pC=(cnjAge>=18)?gr[mvAge(cnjAge)][f]:undefined;
        let pK=null,kidNote="";
        if(kids>0){const kn=Math.min(2,kids);pK=Math.round(gr["E"][f]*kn*100)/100;kidNote=kn+" enfants payants × "+eur(gr["E"][f])+(kids>2?" — gratuité du 3ᵉ à confirmer":"");}
        const total=Math.round((pA+((pC&&pC!==undefined)?pC:0)+(pK||0))*100)/100;
        const rsp=f<4;
        rows.push({key:"MV",fi:f,ins:"mverte",resp:rsp,gamme:"M. VERTE",formule:F.MV.names[f],
          hospO:F.MV.hospO[f],hospN:F.MV.hospN[f],honoO:F.MV.honoO[f],honoN:F.MV.honoN[f],
          dent:F.MV.dent[f],opt:F.MV.opt[f],ch:F.MV.ch[f],md:F.MV.md[f],
          chips:[rsp?["resp","Responsable"]:["nr","Non responsable"],["info","Âge réel"],["info","Délais de stage"]],
          pA,pC:hasCnj?pC:null,pK,kidNote,total,incomplete:false});
      }
    }
  }
  // LPS HOSPI — hospitalisation seule, zone AVENIR ou colonne RL, 16-100 ans, pas de tarif enfant
  if(on("LPSH")){
    const g=D.LPSH;
    const c=isRL?3:(dept&&D.AVZ[dept]?D.AVZ[dept]-1:null);
    if(c===null){ warns.push("LPS HOSPI : code postal requis pour le zonage AVENIR."); }
    else if(age>=16&&age<=100&&!cnjHors("LPS HOSPI",16,100)){
      const a=String(age);
      let pC=null;
      if(hasCnj&&cnjAge!=null&&cnjAge>=16)pC=g[String(Math.min(Math.max(cnjAge,16),100))][c*2+1];
      // Grille 2027 : un tarif enfant (ligne « 15 »), compté pour chaque enfant ; la grille 2026 n'en a pas.
      const kpL=g["15"]?g["15"][c*2]:null;
      push("LPSH",0,"",[["nr","Non responsable"],["info","Hospitalisation seule"],["info","IJ 20 €/jour"]],
        g[a][c*2],hasCnj?pC:null,(kids>0&&kpL)?Math.round(kpL*kids*100)/100:null,
        kids>0?(kpL?kids+" × "+eur(kpL):"mineurs : nous consulter"):"",false);
    }
  }
  // TALIS — surcomplémentaire : elle vient en plus d'une complémentaire, pas à la place.
  // La mêler au comparatif fausserait la lecture, son tarif ne couvrant qu'un complément :
  // elle n'apparaît donc que si le conseiller la demande.
  // Règles de Fabrice (25/11/2026) : TALIS est pour les adultes seulement, dès 18 ans ; une TALIS par personne, donc le
  // conjoint paie le tarif de l'assuré à son âge (colonne RESP) ; jamais d'enfant.
  if(sel.TALIS&&age!=null&&age<18) warns.push("TALIS : adultes seulement, dès 18 ans — non tarifée à "+age+" ans.");
  if(sel.TALIS&&age>=18&&!cnjHors("TALIS",18,100)){
    const g=D.TALIS;
    const a=String(Math.min(age,100));
    if(kids>0) warns.push("TALIS : adultes seulement — les enfants ne sont pas assurés (tarif sans les "+kids+" enfant"+(kids>1?"s":"")+").");
    for(let f=0;f<2;f++){
      const pA=g[a][f*2];
      const pC=(hasCnj&&cnjAge!=null)?g[String(Math.min(cnjAge,100))][f*2]:null;
      push("TALIS",f,"",[["info","Surcomplémentaire"],["nr","Non responsable"]],pA,hasCnj?pC:null,null,"",false);
    }
  }
  if(isRL) warns.push("Régime local Alsace-Moselle : grilles MCCI non applicables (taux spécifiques, consulter MCCI) — restent CAP EVOLUTION RL, CAP NR RL et TALIS.");
  if(kids>0&&on("LPSH")&&!(D.LPSH&&D.LPSH["15"])) warns.push("LPS HOSPI : pas de tarif enfant dans la grille 2026 — total affiché hors mineurs pour cette gamme.");
  if(kids>0&&on("MCCINOVA")&&!isRL) warns.push("MCCINOVA : les mineurs sont tarifés au tarif 18 ans, sans gratuité à partir du 3ᵉ enfant.");
  // API SANTÉ (APICIL) — tarif demandé à l'assureur, pas de grille locale à maintenir
  // API Santé est une complémentaire comme les autres : même règle de sélection.
  // Son tarif vient d'un appel en ligne, temporisé ici et plafonné côté relais.
  // API SANTÉ (APICIL) — tarif demandé à l'assureur, pas de grille locale à maintenir.
  // Le moteur n'appelle jamais le réseau : l'appelant (page ou serveur) lui remet le
  // résultat de l'interrogation, le moteur en fait des lignes comme pour les autres gammes.
  if(on("APICIL")){
    if(!api.profil) warns.push("API SANTÉ : code postal ou département requis.");
    else if(api.etat==="ok"&&api.tarifs){
      const chips=[["resp","Responsable"]].concat(chMadelin);
      if(hasCnj||kids>0) chips.push(["info","Tarif foyer"]);
      let n=0;
      CODES_APICIL.forEach((code,i)=>{
        const t=api.tarifs[code]; if(t==null)return;   // l'API ne renvoie que les formules éligibles
        n++;
        rows.push({key:"APICIL",fi:i,ins:"apicil",resp:true,gamme:F.APICIL.label,formule:F.APICIL.names[i],
          hospO:F.APICIL.hospO[i],hospN:F.APICIL.hospN[i],honoO:F.APICIL.honoO[i],honoN:F.APICIL.honoN[i],
          dent:F.APICIL.dent[i],opt:F.APICIL.opt[i],aud:F.APICIL.aud[i],ch:F.APICIL.ch[i],md:F.APICIL.md[i],
          chips:chips.slice(),pA:t,pC:null,pK:null,kidNote:"",total:t,incomplete:false,foyer:(hasCnj||kids>0)});
      });
      if(!n) warns.push("API SANTÉ : aucune formule éligible pour ce profil.");
      else{
        if(kids>0) warns.push("API SANTÉ : les mineurs sont transmis à 10 ans, le comparateur ne demandant pas leur âge — tarif à confirmer.");
        if(api.approche) warns.push("API SANTÉ : date de naissance ramenée au 1ᵉʳ janvier faute de date exacte — saisir la date complète dans la fiche pour un tarif certain.");
        if(!api.cpExact) warns.push("API SANTÉ : code postal complété en "+api.profil.codePostalAssure+" à partir du département — saisir les 5 chiffres pour un tarif exact.");
      }
    }
    else if(api.etat==="attente") warns.push("API SANTÉ : tarifs en cours d'interrogation…");
    else if(api.etat==="erreur")  warns.push("API SANTÉ : "+api.message+".");
  }
  // APRIL — tarifs demandés à l'assureur par le relais, une ligne par produit et par niveau (fi = rang du
  // produit dans la liste APRIL × 100 + niveau). Seulement si la case APRIL est cochée (son quota ne doit pas
  // servir à chaque saisie). Garanties lues dans F.APRIL ; un produit dont APRIL ne publie pas le résumé
  // reste en « n.c. » (non communiqué), jamais « — », qui voudrait dire « pas couvert ». Non responsable par défaut :
  // « Responsable » seulement si l'appelant l'affirme (p.resp === true).
  if(sel.APRIL&&apr.etat==="ok"&&Array.isArray(apr.produits)){
    const FA=F.APRIL||{}, NC="n.c.";
    const g=(champ,fi)=>(FA[champ]&&FA[champ][fi]!==undefined)?FA[champ][fi]:NC;
    apr.produits.forEach(p=>(p.niveaux||[]).forEach(x=>{
      const fi=p.idx*100+x.niv;
      const connu=["hospO","hospN","honoO","honoN","dent","opt","ch","md"].some(c=>g(c,fi)!==NC);
      const chips=(p.alerte?[["alerte",p.alerte]]:[]).concat([p.resp===true?["resp","Responsable"]:["nr","Non responsable"]]).concat(connu?[]:[["info","Garanties non vérifiées"]])
        .concat(apr.famille?[["info","Tarif famille à confirmer"]]:[]);
      rows.push({key:"APRIL",fi:fi,ins:"april",resp:p.resp===true,gamme:"APRIL "+p.nom,formule:"Niv. "+x.niv,april:p.code,
        hospO:g("hospO",fi),hospN:g("hospN",fi),honoO:g("honoO",fi),honoN:g("honoN",fi),dent:g("dent",fi),opt:g("opt",fi),
        aud:g("aud",fi),ch:g("ch",fi)===NC?"":g("ch",fi),md:g("md",fi),chips:chips,
        pA:x.prix,pC:null,pK:null,kidNote:"",total:x.prix,incomplete:false,foyer:(hasCnj||kids>0)});
    }));
  }
  rows.sort((x,y)=>x.total-y.total);
  return {rows,warns};
}

exporter.parseAge=parseAge;
exporter.departement=deptOf;
exporter.zones=zones;
exporter.calculer=calculer;
exporter.FERMETURES=FERMETURES;
exporter.fermeture=fermeture;
exporter.CODES_APICIL=CODES_APICIL;
exporter.eur=eur;

})(typeof module!=="undefined"&&module.exports ? module.exports
   : ((typeof self!=="undefined"?self:this).Moteur={}));
