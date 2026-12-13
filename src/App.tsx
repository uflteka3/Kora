import { useMemo, useState } from "react";
import { Search, Home, Compass, Library, Heart, Plus, Play, Pause, SkipBack, SkipForward, Volume2, ListMusic, Clock3, Radio, Menu, X, Disc3, ArrowUpRight, Headphones, AudioLines, ChevronRight, Sparkles, MoreHorizontal, Shuffle, Repeat, Mic2 } from "lucide-react";

type Track = { id:string; title:string; artist:string; album:string; duration:string; cover:string };
const tracks:Track[] = [
 {id:"1",title:"Calm Down",artist:"Rema",album:"Rave & Roses",duration:"3:59",cover:"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500"},
 {id:"2",title:"Water",artist:"Tyla",album:"TYLA",duration:"3:20",cover:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=500"},
 {id:"3",title:"Last Last",artist:"Burna Boy",album:"Love, Damini",duration:"2:39",cover:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500"},
 {id:"4",title:"People",artist:"Libianca",album:"People",duration:"3:04",cover:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500"},
 {id:"5",title:"Soweto",artist:"Victony, Tempoe",album:"Outlaw",duration:"3:07",cover:"https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500"},
 {id:"6",title:"Peru",artist:"Fireboy DML",album:"Playboy",duration:"2:42",cover:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=500"}
];
const mixes=[
 {name:"Afro after hours",desc:"Les nuits ont leur propre langage.",tag:"AFROBEATS · 32 TITRES",img:"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900",color:"amber"},
 {name:"Soleil d'Afrique",desc:"Les sons qui font du bien.",tag:"AFRO POP · 28 TITRES",img:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900",color:"coral"},
 {name:"Nouvelle vague",desc:"Demain se joue maintenant.",tag:"FRESH · 24 TITRES",img:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900",color:"violet"}
];
export default function App(){
 const [page,setPage]=useState("Accueil"),[query,setQuery]=useState(""),[playing,setPlaying]=useState<Track|null>(tracks[0]),[isPlaying,setIsPlaying]=useState(false),[mobile,setMobile]=useState(false),[liked,setLiked]=useState<string[]>(()=>JSON.parse(localStorage.getItem("kora-liked")||"[]")),[notice,setNotice]=useState("");
 const filtered=useMemo(()=>tracks.filter(t=>(t.title+" "+t.artist+" "+t.album).toLowerCase().includes(query.toLowerCase())),[query]);
 const toggleLike=(t:Track)=>{const next=liked.includes(t.id)?liked.filter(x=>x!==t.id):[...liked,t.id];setLiked(next);localStorage.setItem("kora-liked",JSON.stringify(next))};
 const play=(t:Track)=>{setPlaying(t);setIsPlaying(true);setNotice("Aperçu de l’interface — le service de streaming sera connecté à une source audio autorisée.")};
 const nav=[{label:"Accueil",icon:Home},{label:"Explorer",icon:Compass},{label:"Ma bibliothèque",icon:Library}];
 const list=page==="Favoris"?tracks.filter(t=>liked.includes(t.id)):filtered;
 return <div className="kora-shell">
  <aside className={mobile?"sidebar sidebar-open":"sidebar"}>
   <div className="logo"><span className="logo-glyph">K<span>✳</span></span><span>KORA</span><button className="close-nav" onClick={()=>setMobile(false)}><X/></button></div>
   <div className="side-label">TON UNIVERS</div><nav>{nav.map(n=><button key={n.label} className={page===n.label?"nav-item active":"nav-item"} onClick={()=>{setPage(n.label);setMobile(false)}}><n.icon size={18}/>{n.label}{page===n.label&&<i/>}</button>)}</nav>
   <div className="side-label side-gap">TA MUSIQUE</div><nav><button className={page==="Favoris"?"nav-item active":"nav-item"} onClick={()=>setPage("Favoris")}><Heart size={18}/>Titres likés</button><button className="nav-item" onClick={()=>setNotice("Ton historique sera disponible avec ton compte KORA.")}><Clock3 size={18}/>Récemment écoutés</button></nav>
   <div className="sidebar-bottom"><div className="side-promo"><div className="promo-icon"><AudioLines/></div><span>UN CONTINENT.<br/><b>UNE INFINITÉ DE SONS.</b></span><Sparkles className="promo-star"/></div><div className="side-foot"><span>KORA AUDIO</span><span>BURKINA FASO · 2026</span></div></div>
  </aside>
  {mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}
  <main className="main-area">
   <header className="topbar"><button className="mobile-menu" onClick={()=>setMobile(true)}><Menu/></button><div className="breadcrumb">KORA <span>/</span> {page.toUpperCase()}</div><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un titre, un artiste…"/>{query&&<button onClick={()=>setQuery("")}><X size={15}/></button>}<kbd>⌘ K</kbd></div><button className="avatar" onClick={()=>setNotice("Les profils et comptes arrivent bientôt.")}>K</button></header>
   <div className="content">
    <div className="welcome-row"><div><div className="eyebrow"><span/> LE SON EST À TOI</div><h1>{page==="Accueil"?"Ton monde. Ton rythme.":page}</h1><p>Découvre les vibrations qui traversent le continent et le monde.</p></div><div className="welcome-meta"><span>ÉDITION N° 001</span><b>OUAGADOUGOU <i>✳</i></b></div></div>
    {page==="Accueil"&&<section className="hero">
      <img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1800" alt="Concert et foule" />
      <div className="hero-gradient"/>
      <div className="hero-meta"><span><i/> KORA SPOTLIGHT</span><span>01 — SÉLECTION ÉDITORIALE</span></div>
      <div className="hero-text"><div className="hero-kicker">AFRIQUE · NOUVELLE SCÈNE</div><h2>Le futur<br/>a le <em>rythme.</em></h2><p>Des voix singulières. Des rythmes sans frontières.<br/>La nouvelle scène africaine est en mouvement.</p><button onClick={()=>setPage("Explorer")}>Explorer la sélection <ArrowUpRight size={17}/></button></div>
      <div className="hero-orbit">SOUND<br/>WITHOUT<br/>BORDERS <span>✳</span></div><div className="hero-number">K / 001</div>
    </section>}
    <section className="mix-section"><div className="section-title"><div><div className="eyebrow">CURATION KORA</div><h2>Des ambiances à vivre.</h2></div><button className="text-link" onClick={()=>setPage("Explorer")}>Tout explorer <ArrowUpRight size={15}/></button></div>
     <div className="mix-grid">{mixes.map((m,i)=><button className={"mix-card "+m.color} key={m.name} onClick={()=>{setPage("Explorer");setNotice("Sélection « "+m.name+" » bientôt disponible.")}}><img src={m.img} alt=""/><span className="mix-overlay"/><span className="mix-tag">{m.tag}</span><span className="mix-copy"><b>{m.name}</b><small>{m.desc}</small></span><span className="mix-play"><Play size={17} fill="currentColor"/></span><span className="mix-index">0{i+1}</span></button>)}</div>
    </section>
    <section className="discover-band"><div className="discover-symbol">K.</div><div><span>UNE CULTURE EN MOUVEMENT</span><h3>Les racines dans le son. Le regard vers demain.</h3></div><div className="discover-stamp">LISTEN<br/>DIFFERENT <span>✳</span></div></section>
    <section className="tracks-section"><div className="section-title"><div><div className="eyebrow">{page==="Favoris"?"TA COLLECTION":"À ÉCOUTER MAINTENANT"}</div><h2>{page==="Favoris"?"Tes titres likés":"Les essentiels du moment."}</h2></div><button className="text-link" onClick={()=>setPage("Explorer")}>Voir le catalogue <ArrowUpRight size={15}/></button></div>
     <div className="track-list"><div className="track-head"><span>#</span><span>TITRE</span><span>ALBUM</span><span>DURÉE</span><span/></div>{list.length===0?<div className="empty"><Heart/><b>Pas encore de titres likés.</b><span>Appuie sur le cœur d’un titre pour le retrouver ici.</span></div>:list.map((t,i)=><div className="track-row" key={t.id}><span className="track-num">{String(i+1).padStart(2,"0")}</span><button className="track-main" onClick={()=>play(t)}><img src={t.cover} alt=""/><span><b>{t.title}</b><small>{t.artist}</small></span><span className="row-play"><Play size={13} fill="currentColor"/></span></button><span className="album-name">{t.album}</span><span className="duration">{t.duration}</span><div className="track-actions"><button className={liked.includes(t.id)?"liked":""} onClick={()=>toggleLike(t)}><Heart size={16} fill={liked.includes(t.id)?"currentColor":"none"}/></button><button onClick={()=>play(t)}><MoreHorizontal size={18}/></button></div></div>)}</div>
    </section>
    <footer className="footer"><span>© KORA AUDIO — 2026</span><span>MADE OF CULTURE <b>✳</b></span></footer>
   </div>
  </main>
  <div className="now-playing"><div className="np-track">{playing?<><img src={playing.cover} alt=""/><div><b>{playing.title}</b><small>{playing.artist}</small></div><button className={liked.includes(playing.id)?"liked":""} onClick={()=>toggleLike(playing)}><Heart size={17} fill={liked.includes(playing.id)?"currentColor":"none"}/></button></>:<div className="np-placeholder"><Headphones/></div>}</div><div className="np-center"><div className="np-controls"><button><Shuffle size={15}/></button><button><SkipBack size={18} fill="currentColor"/></button><button className="np-play" onClick={()=>{setIsPlaying(!isPlaying);if(!playing)setPlaying(tracks[0])}}>{isPlaying?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}</button><button><SkipForward size={18} fill="currentColor"/></button><button><Repeat size={15}/></button></div><div className="np-progress"><span/><i/></div><div className="np-time"><span>0:00</span><span>{playing?.duration||"0:00"}</span></div></div><div className="np-tools"><Volume2 size={17}/><div className="volume"><span/></div><ListMusic size={18}/></div></div>
  {notice&&<div className="toast" onClick={()=>setNotice("")}>{notice}<button><X size={14}/></button></div>}
 </div>;
}