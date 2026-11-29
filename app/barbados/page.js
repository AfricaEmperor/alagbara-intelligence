'use client';

import { useMemo, useState } from 'react';
import styles from './barbados.module.css';

const markets = [
  { id:'adult-digital', name:'Adult Digital Market', icon:'◉', focus:'Digital platforms, audience segments, monetization, trust, privacy, regulation', scout:'Platforms, public entities, channels, visible digital infrastructure', flynn:'Market structure, models, economics, legal perimeter, competitive dynamics', pulse:'Adjacent lawful social discovery, entertainment, hospitality experiences', status:'Research queue', caution:'Sensitive market. Restrict to public/aggregate research; no facilitation of illegal services, exploitation, or targeting vulnerable people.' },
  { id:'hospitality', name:'Hospitality Market', icon:'⌂', focus:'Hotels, villas, restaurants, guest services, operators, distribution', scout:'Properties, operators, locations, amenities, assets and openings', flynn:'Positioning, rate signals, supply, demand, distribution and competitor set', pulse:'Guest experiences, itinerary discovery, partnerships and programming', status:'Research queue' },
  { id:'nightlife', name:'Nightlife Market', icon:'♫', focus:'Venues, promoters, DJs, parties, audiences, access and experiences', scout:'Venue clusters, events, promoters, artists and activity signals', flynn:'Audience demand, pricing, event competition, network and seasonality', pulse:'Discovery, participation, relationships, access and field activation', status:'Research queue' },
  { id:'construction', name:'Construction & Development', icon:'▧', focus:'Developers, projects, contractors, consultants, suppliers and capital', scout:'Project sites, assets, firms, public notices and project signals', flynn:'Pipeline, competitive landscape, procurement, project economics and risk', pulse:'Support hospitality/destination relationships and project-opening experiences', status:'Research queue' },
  { id:'tourism', name:'Tourism Market', icon:'⌖', focus:'Visitor segments, attractions, mobility, packages, destination services', scout:'Territories, attractions, services, visitor assets and routes', flynn:'Source markets, demand, seasonality, spending, channels and alternatives', pulse:'Destination experiences, cultural participation and itinerary activation', status:'Research queue' },
  { id:'festival-culture', name:'Festival & Cultural Economy', icon:'✺', focus:'Crop Over, cultural organizations, bands, artists, vendors, sponsorship', scout:'Festival ecosystem, calendar, participants, venues and assets', flynn:'Economic flows, competition, audience segments, sponsors and gaps', pulse:'Culture-led participation, cross-cultural exchange and event operations', status:'Research queue' },
  { id:'investment-commercial', name:'Investment & Commercial Ecosystem', icon:'⌁', focus:'Investors, institutions, businesses, opportunities, capital and trade', scout:'Companies, institutions, assets, projects, networks and signals', flynn:'Sector thesis, deal landscape, capital flows, barriers and opportunity', pulse:'Relationship-led introductions and experience-based commercial engagement', status:'Research queue' },
];

const chain = [
  ['WHO','Entities, actors, owners, operators, institutions'],
  ['PLATFORMS','Digital, physical, distribution and access infrastructure'],
  ['USERS','Segments, needs, behaviour, demand and friction'],
  ['NETWORKS','Relationships, clusters, bridges and dependencies'],
  ['MONEY','Revenue models, prices, flows, value capture'],
  ['TECHNOLOGY','Systems, tools, capabilities, dependencies'],
  ['REGULATION','Law, licensing, policies, enforcement, uncertainty'],
  ['COMPETITION','Direct, indirect, substitutes, positioning, signals'],
  ['GAPS','Unmet needs, underserved segments, bottlenecks'],
  ['OPPORTUNITY','Evidence-backed hypotheses, experiments, missions'],
];

const capability = [
  {name:'SCOUT', role:'Discover & explore', description:'Territory, entities, assets, platforms, spatial context, evidence leads and unknown branches.'},
  {name:'FLYNN', role:'Reconstruct & analyze', description:'Market model, competitive intelligence, economics, regulation, gaps, opportunity and decisions.'},
  {name:'PULSE', role:'Activate & operate', description:'Culture, nightlife, relationships, experiences, partnerships, participation and field operations.'},
];

export default function BarbadosMarketConsole(){
  const [selected,setSelected]=useState(markets[0].id);
  const [search,setSearch]=useState('');
  const [view,setView]=useState('markets');
  const active=markets.find(m=>m.id===selected)||markets[0];
  const visible=useMemo(()=>markets.filter(m=>(m.name+' '+m.focus).toLowerCase().includes(search.toLowerCase())),[search]);
  return <main className={styles.shell}>
    <header className={styles.header}>
      <div className={styles.brandline}><span className={styles.brand}>ALAGBARA</span><span className={styles.tag}>SCOUT × FLYNN × PULSE</span></div>
      <p className={styles.kicker}>MARKET RECONSTRUCTION ENVIRONMENT · BARBADOS</p>
      <h1>Multi-market<br/><em>intelligence</em></h1>
      <p className={styles.lede}>One reconstruction methodology. Seven market branches. A shared intelligence graph. Discover reality before deciding what to build, enter, partner with or pursue.</p>
      <div className={styles.headerStats}><div><b>07</b><span>market branches</span></div><div><b>10</b><span>reconstruction layers</span></div><div><b>03</b><span>capability systems</span></div></div>
    </header>
    <nav className={styles.nav}><a href='/barbados/ingestion' style={{marginLeft:'auto',border:'1px solid #354652',borderRadius:9,padding:'10px 14px',color:'#a9c6b4',fontSize:12,textDecoration:'none'}}>Multi-media ingestion ↗</a>
      <button className={view==='markets'?styles.active:''} onClick={()=>setView('markets')}>Markets</button>
      <button className={view==='method'?styles.active:''} onClick={()=>setView('method')}>Methodology</button>
      <button className={view==='capabilities'?styles.active:''} onClick={()=>setView('capabilities')}>Capabilities</button>
    </nav>
    {view==='markets'&&<section className={styles.workspace}>
      <div className={styles.marketlist}>
        <label className={styles.search}>⌕ <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filter market branches"/></label>
        <div className={styles.listLabel}>BARBADOS · MARKET BRANCHES</div>
        {visible.map(m=><button key={m.id} className={selected===m.id?styles.marketActive:styles.market} onClick={()=>setSelected(m.id)}><span className={styles.marketIcon}>{m.icon}</span><span><b>{m.name}</b><small>{m.status}</small></span><span className={styles.chevron}>›</span></button>)}
        {visible.length===0&&<p className={styles.empty}>No market branch matches.</p>}
      </div>
      <article className={styles.detail}>
        <div className={styles.detailHead}><span className={styles.branch}>MARKET BRANCH / BB</span><span className={styles.status}>{active.status.toUpperCase()}</span></div>
        <div className={styles.marketTitle}><span>{active.icon}</span><div><h2>{active.name}</h2><p>{active.focus}</p></div></div>
        {active.caution&&<div className={styles.caution}><b>Research guardrail</b><p>{active.caution}</p></div>}
        <div className={styles.capGrid}>
          <div><label>SCOUT · DISCOVERY</label><p>{active.scout}</p></div>
          <div><label>FLYNN · RECONSTRUCTION</label><p>{active.flynn}</p></div>
          <div><label>PULSE · ACTIVATION</label><p>{active.pulse}</p></div>
        </div>
        <h3>Shared reconstruction layers</h3>
        <div className={styles.layerGrid}>{chain.map((item,i)=><div className={styles.layer} key={item[0]}><span>{String(i+1).padStart(2,'0')}</span><div><b>{item[0]}</b><small>{item[1]}</small></div></div>)}</div>
        <div className={styles.evidenceNote}><b>Evidence discipline</b><p>This market branch is a research specification, not a completed market report. Findings, claims, competitor identities, prices and opportunities must be added with source, date, confidence and verification status.</p></div>
      </article>
    </section>}
    {view==='method'&&<section className={styles.method}><div className={styles.methodIntro}><span className={styles.branch}>UNIVERSAL RECONSTRUCTION KERNEL</span><h2>Markets are discovered<br/>as connected systems.</h2><p>Use the same sequence for every branch. The investigation loops recursively when new entities, relationships or evidence reveal new paths.</p></div><div className={styles.methodGrid}>{chain.map((item,i)=><div className={styles.methodCard} key={item[0]}><span>{String(i+1).padStart(2,'0')}</span><h3>{item[0]}</h3><p>{item[1]}</p></div>)}</div><div className={styles.loop}>DISCOVERY → RECONSTRUCTION → OPPORTUNITY → MISSION → FIELD EVIDENCE ↻</div></section>}
    {view==='capabilities'&&<section className={styles.capabilities}><div className={styles.methodIntro}><span className={styles.branch}>CAPABILITY STACK</span><h2>Three systems.<br/>One intelligence loop.</h2></div>{capability.map(c=><article className={styles.capabilityCard} key={c.name}><span className={styles.capName}>{c.name}</span><h3>{c.role}</h3><p>{c.description}</p></article>)}<div className={styles.loop}>SCOUT DISCOVERS · FLYNN RECONSTRUCTS · PULSE ACTIVATES · EVIDENCE RETURNS</div></section>}
    <footer className={styles.footer}><span>FLYNN MARKET RECONSTRUCTION</span><span>BARBADOS / 001</span><span>PROTOTYPE · EVIDENCE NOT YET INGESTED</span></footer>
  </main>;
}
