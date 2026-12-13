import { useMemo, useState } from "react";
import {
  Search, House, Compass, Library, Heart, Plus, Play, Pause, SkipBack,
  SkipForward, Volume2, ListMusic, Clock3, Radio, X, Menu, Disc3,
  ArrowUpRight, Headphones, AudioLines, ChevronRight, Sparkles
} from "lucide-react";

type Track = { id:string; title:string; artist:string; cover:string; album?:string; duration?:string; audioUrl?:string };
const tracks:Track[] = [
  {id:"1",title:"Tata",artist:"Aya Nakamura",album:"DNK",duration:"2:52",cover:"https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500"},
  {id:"2",title:"Calm Down",artist:"Rema",album:"Rave & Roses",duration:"3:59",cover:"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500"},
  {id:"3",title:"People",artist:"Libianca",album:"People",duration:"3:04",cover:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500"},
  {id:"4",title:"Peru",artist:"Fireboy DML",album:"Playboy",duration:"2:42",cover:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=500"},
  {id:"5",title:"Last Last",artist:"Burna Boy",album:"Love, Damini",duration:"2:39",cover:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500"},
  {id:"6",title:"Soweto",artist:"Victony, Tempoe",album:"Outlaw",duration:"3:07",cover:"https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500"},
  {id:"7",title:"Water",artist:"Tyla",album:"TYLA",duration:"3:20",cover:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=500"},
  {id:"8",title:"Aïcha",artist:"Magic System",album:"1er Gaou",duration:"3:35",cover:"https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=500"}
];
const collections = [
  {name:"Lagos after dark",tag:"ALTÉ · AFROBEATS",image:"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800",tone:"gold"},
  {name:"Nouveaux soleils",tag:"FRESH FINDS",image:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=800",tone:"blue"},
  {name:"Racines & futur",tag:"AFRO FUSION",image:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800",tone:"red"}
];
export default function App() {
  const [active,setActive]=useState("Découvrir");
  const [query,setQuery]=useState("");
  const [playing,setPlaying]=useState<Track|null>(null);
  const [isPlaying,setIsPlaying]=useState(false);
  const [favorites,setFavorites]=useState<string[]>(()=>JSON.parse(localStorage.getItem("kora-favorites")||"[]"));
  const [saved,setSaved]=useState<Track[]>(()=>JSON.parse(localStorage.getItem("kora-saved")||"[]"));
  const [results,setResults]=useState<Track[]|null>(null);
  const [loading,setLoading]=useState(false);
  const [notice,setNotice]=useState("");
  const [mobileOpen,setMobileOpen]=useState(false);
  const visible=useMemo(()=>{const q=query.toLowerCase().trim();return q?tracks.filter(t=>(t.title+" "+t.artist+" "+t.album).toLowerCase().includes(q)):tracks},[query]);
  const play=(t:Track)=>{setPlaying(t);setIsPlaying(true);setNotice("Mode aperçu : connecte un fournisseur musical autorisé pour activer l’écoute complète.")};
  const toggleFav=(t:Track)=>{const next=favorites.includes(t.id)?favorites.filter(x=>x!==t.id):[...favorites,t.id];setFavorites(next);localStorage.setItem("kora-favorites",JSON.stringify(next))};
  const saveTrack=(t:Track)=>{if(!saved.some(x=>x.id===t.id)){const next=[...saved,t];setSaved(next);localStorage.setItem("kora-saved",JSON.stringify(next));setNotice("Ajouté à ta collection.")}};
  const searchApi=async()=>{if(!query.trim())return;setLoading(true);try{const r=await fetch("/api/music/search?q="+encodeURIComponent(query));const d=await r.json();if(!r.ok)throw new Error(d.error||"Recherche indisponible");const arr=Array.isArray(d)?d:(d.tracks||d.data||d.results||[]);setResults(arr.map((x:any,i:number)=>({id:String(x.id||i),title:x.title||x.name||"Titre sans nom",artist:x.artist||x.artists?.[0]?.name||"Artiste inconnu",cover:x.cover||x.album?.cover_medium||x.thumbnail||tracks[i%tracks.length].cover,audioUrl:x.preview||x.url})));setNotice("Catalogue chargé.")}catch(e:any){setNotice(e.message||"Impossible de contacter le fournisseur.")}finally{setLoading(false)}};
  const nav=[{label:"Découvrir",icon:House},{label:"Explorer",icon:Compass},{label:"Ma collection",icon:Library}];
  const current=active==="Favoris"?tracks.filter(t=>favorites.includes(t.id)):active==="Ma collection"?saved:active==="Historique"?tracks.slice(0,3):results??visible;
  const title=active==="Favoris"?"Tes titres sauvegardés":active==="Ma collection"?"Ta collection":active==="Historique"?"Dernières écoutes":active==="Explorer"?"Explore le catalogue":"La sélection du jour";
  return <div className="kora-app">
    <aside className={mobileOpen?"rail rail-open":"rail"}>
      <div className="brand-lockup"><div className="brand-symbol">K<span>•</span></div><span className="brand-name">KORA</span><button className="rail-close" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <div className="rail-caption">TON ESPACE</div>
      <nav className="rail-nav">{nav.map(n=><button key={n.label} className={active===n.label?"rail-link selected":"rail-link"} onClick={()=>{setActive(n.label);setMobileOpen(false)}}><n.icon size={18}/><span>{n.label}</span>{active===n.label&&<i/>}</button>)}</nav>
      <div className="rail-caption collection-caption">TA MUSIQUE</div>
      <nav className="rail-nav"><button className={active==="Favoris"?"rail-link selected":"rail-link"} onClick={()=>setActive("Favoris")}><Heart size={18}/><span>Favoris</span></button><button className={active==="Historique"?"rail-link selected":"rail-link"} onClick={()=>setActive("Historique")}><Clock3 size={18}/><span>Récemment écoutés</span></button></nav>
      <div className="rail-bottom"><div className="rail-note"><AudioLines size={20}/><span>Une oreille sur le monde.<br/><b>Les racines dans le son.</b></span><span className="note-star">✳</span></div><div className="rail-footer"><span>KORA / 001</span><span>ÉDITION PERSONNELLE</span></div></div>
    </aside>
    {mobileOpen&&<div className="mobile-scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="stage">
      <header className="masthead"><button className="mobile-trigger" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="issue-mark">MUSIC CULTURE <span>—</span> VOL. 01</div><div className="search-field"><Search size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);setResults(null)}} onKeyDown={e=>e.key==="Enter"&&searchApi()} placeholder="Un titre, un artiste, une humeur…"/>{query&&<button onClick={()=>{setQuery("");setResults(null)}}><X size={15}/></button>}<kbd>↵</kbd></div><div className="profile-mark">K</div></header>
      <div className="page-content">
        <section className="intro-line"><div><div className="overline"><span className="overline-dot"/> LA MUSIQUE, SANS FRONTIÈRES</div><h1>{active==="Découvrir"?"Le son de maintenant.":active}</h1><p>Des scènes qui vibrent. Des artistes qui racontent. Des sons qui voyagent.</p></div><div className="edition-stamp"><span>ÉDITION</span><b>BF / 26</b><span>OUVERTE À TOUS LES SONS</span></div></section>
        {active==="Découvrir"&&<>
          <section className="feature-story">
            <img className="feature-photo" src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1800" alt="Concert en plein air"/>
            <div className="feature-overlay"/>
            <div className="feature-topline"><span><i/> À LA UNE</span><span>01 — 04 / KORA SELECTS</span></div>
            <div className="feature-copy"><div className="feature-kicker">LA NOUVELLE VAGUE AFRICAINE</div><h2>Le futur a<br/>déjà son <em>rythme.</em></h2><p>Une traversée sonore entre Lagos, Abidjan, Accra et Ouagadougou.</p><button className="feature-cta" onClick={()=>{setActive("Explorer");setQuery("")}}>Explorer la sélection <ArrowUpRight size={17}/></button></div>
            <div className="feature-side-note">SOUND<br/>OF THE<br/>CONTINENT <span>✳</span></div>
            <div className="feature-index">KORA ORIGINALS <b>№ 001</b></div>
          </section>
          <section className="curation-section"><div className="section-heading"><div><div className="overline">CHOISI AVEC INTENTION</div><h2>Des univers, pas des algorithmes.</h2></div><button className="quiet-link" onClick={()=>setActive("Explorer")}>Toute la sélection <ArrowUpRight size={15}/></button></div>
            <div className="collection-grid">{collections.map((c,i)=><button className={"collection-card "+c.tone} key={c.name} onClick={()=>{setActive("Explorer");setQuery(i===0?"afro":"");}}><img src={c.image} alt=""/><span className="collection-shade"/><span className="collection-count">0{i+1} / PLAYLIST</span><span className="collection-copy"><small>{c.tag}</small><b>{c.name}</b></span><span className="collection-arrow"><ArrowUpRight size={18}/></span></button>)}</div>
          </section>
          <section className="manifesto-strip"><span className="manifesto-mark">K.</span><p>Le monde écoute l’Afrique.<br/><b>L’Afrique donne le tempo.</b></p><span className="manifesto-right">CULTURE IN MOTION <Sparkles size={15}/></span></section>
        </>}
        <section className="tracks-section"><div className="section-heading track-heading"><div><div className="overline">{active==="Découvrir"?"EN ROTATION":"TA SÉLECTION"}</div><h2>{title}</h2></div>{active==="Découvrir"&&<button className="quiet-link" onClick={()=>setActive("Explorer")}>Voir le catalogue <ArrowUpRight size={15}/></button>}</div>
          {active==="Explorer"&&<div className="catalog-tools"><div><Radio size={17}/><span>Catalogue externe</span><small>Recherche par fournisseur connecté</small></div><button onClick={searchApi} disabled={loading}>{loading?"Recherche…":"Lancer la recherche"} <Search size={15}/></button></div>}
          <div className="song-table"><div className="song-table-head"><span>PISTE</span><span>TITRE / ARTISTE</span><span>PROJET</span><span>—</span><span/></div>
          {current.length===0?<div className="empty-library"><Disc3 size={28}/><b>La page est encore vierge.</b><span>Les titres que tu gardes apparaîtront ici.</span></div>:current.map((t,i)=><div className="song-row" key={t.id}><span className="song-index">{String(i+1).padStart(2,"0")}</span><button className="song-identity" onClick={()=>play(t)}><img src={t.cover} alt=""/><span><b>{t.title}</b><small>{t.artist}</small></span></button><span className="song-album">{t.album||"Single"}</span><span className="song-duration">{t.duration||"—"}</span><div className="song-actions"><button title="Favori" className={favorites.includes(t.id)?"is-liked":""} onClick={()=>toggleFav(t)}><Heart size={16} fill={favorites.includes(t.id)?"currentColor":"none"}/></button><button title="Ajouter à la collection" onClick={()=>saveTrack(t)}><Plus size={17}/></button><button title="Lire" onClick={()=>play(t)}><Play size={14} fill="currentColor"/></button></div></div>)}</div>
        </section>
        <footer className="page-footer"><span>© KORA MUSIC — 2026</span><span>FAIT DE CULTURE, FAIT POUR DURER <b>✳</b></span></footer>
      </div>
    </main>
    <div className="player-bar"><div className="player-track">{playing?<><img src={playing.cover} alt=""/><div><b>{playing.title}</b><small>{playing.artist}</small></div><button className={favorites.includes(playing.id)?"is-liked":""} onClick={()=>toggleFav(playing)}><Heart size={16} fill={favorites.includes(playing.id)?"currentColor":"none"}/></button></>:<><div className="player-art-placeholder"><Headphones size={19}/></div><div><b>Prêt pour la découverte ?</b><small>Sélectionne un titre</small></div></>}</div><div className="player-console"><div className="player-buttons"><button><SkipBack size={17}/></button><button className="main-play" onClick={()=>{setIsPlaying(!isPlaying);if(!playing)setPlaying(tracks[0])}}>{isPlaying?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button><button><SkipForward size={17}/></button></div><div className="player-progress"><span/><i/></div><div className="player-times"><span>0:00</span><span>{playing?.duration||"0:00"}</span></div></div><div className="player-extra"><Volume2 size={17}/><div className="volume-track"><span/></div><ListMusic size={18}/></div></div>
    {notice&&<div className="notice-toast" onClick={()=>setNotice("")}>{notice}<button><X size={14}/></button></div>}
  </div>;
}
