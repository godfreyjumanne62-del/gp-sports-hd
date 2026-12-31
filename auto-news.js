(() => {
const category=document.body.dataset.newsCategory||"all";
const titles={all:"Habari Mpya za Michezo",tanzania:"Habari za Tanzania Football",efootball:"Habari za eFootball",competitions:"Football Competitions Updates",fantasy:"Fantasy Football Updates"};
const main=document.querySelector("main");if(!main)return;
const section=document.createElement("section");section.className="gp-auto-news";
section.innerHTML='<div class="gp-auto-heading"><span>GP SPORTS HD • HABARI ZA SASA</span><h2></h2><p>Bonyeza SOMA HUMU kufungua habari ndani ya GP SPORTS HD.</p></div><div class="gp-auto-grid" aria-live="polite"><p>Inatafuta habari mpya za leo...</p></div><small class="gp-auto-updated"></small>';
section.querySelector("h2").textContent=titles[category]||titles.all;
const cover=main.querySelector(".cover, .fantasy-cover");if(cover)cover.insertAdjacentElement("afterend",section);else main.appendChild(section);
main.querySelectorAll(":scope > .story").forEach(n=>n.remove());
const css='.gp-auto-news{margin:26px 0;padding:20px;background:#eaf0f6;border-radius:14px}.gp-auto-heading>span{font-size:11px;font-weight:900;letter-spacing:1.5px;color:#e32636}.gp-auto-heading h2{margin:4px 0;color:#071a2f}.gp-auto-heading p{color:#657386;font-size:13px}.gp-auto-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:15px}.gp-auto-card{background:#fff;border:1px solid #dce4ed;border-radius:11px;overflow:hidden;display:flex;flex-direction:column}.gp-auto-card>img{width:100%;height:175px;object-fit:cover;background:#dce4ed}.gp-auto-body{padding:15px;display:flex;flex-direction:column;flex:1}.gp-auto-meta{font-size:11px;color:#e32636;font-weight:800}.gp-auto-card h3{font-size:16px;line-height:1.35;color:#071a2f}.gp-auto-card p{font-size:13px;color:#657386}.gp-auto-read{margin-top:auto;align-self:flex-start;border:0;border-radius:6px;padding:9px 13px;background:#071a2f;color:white;font-weight:900;cursor:pointer}.gp-auto-full{display:none;margin-top:12px;padding-top:12px;border-top:1px solid #e1e7ed;color:#34465a;font-size:14px;line-height:1.7}.gp-auto-full.open{display:block}.gp-auto-updated{display:block;margin-top:12px;color:#657386;font-size:12px}';
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
const grid=section.querySelector(".gp-auto-grid"),updated=section.querySelector(".gp-auto-updated");
const accepted={tanzania:["Tanzania Football"],efootball:["eFootball"],competitions:["Football Competitions","CAF Champions League","UEFA Champions League","Premier League","International Football","Serie A","La Liga","Ligue 1","Bundesliga","Transfer News"],fantasy:["Fantasy Football","FPL","LaLiga Fantasy","RSL Fantasy"]};
const feed=location.pathname.includes("/categories/")?"../news.json":"news.json";
fetch(feed+"?v="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Feed unavailable");return r.json()}).then(data=>{
const now=Date.now(),cutoff=now-86400000;
const articles=(data.articles||[]).filter(a=>{const t=Date.parse(a.published||"");return(category==="all"||(accepted[category]||[]).includes(a.category))&&a.title&&Number.isFinite(t)&&t>=cutoff&&t<=now+300000}).sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).slice(0,24);
grid.replaceChildren();
if(!articles.length){const p=document.createElement("p");p.textContent="Hakuna habari mpya zilizothibitishwa ndani ya saa 24 zilizopita kwenye category hii. Habari za zamani hazitaonyeshwa.";grid.appendChild(p)}
for(const a of articles){const card=document.createElement("article");card.className="gp-auto-card";
if(a.image){const img=document.createElement("img");img.src=a.image;img.alt=a.title;img.loading="lazy";img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();card.appendChild(img)}
const body=document.createElement("div");body.className="gp-auto-body";
const meta=document.createElement("div");meta.className="gp-auto-meta";meta.textContent=(a.category||"Sports News")+" • "+(a.source||"News source")+" • "+new Date(a.published).toLocaleString();
const h=document.createElement("h3");h.textContent=a.title;
const desc=document.createElement("p");desc.textContent=a.description||"Taarifa fupi ya habari hii.";
const full=document.createElement("div");full.className="gp-auto-full";full.textContent=a.fullText||a.description||"Chanzo hakijatoa maelezo zaidi yanayoweza kuonyeshwa hapa kwa sasa.";
const btn=document.createElement("button");btn.className="gp-auto-read";btn.type="button";btn.textContent="SOMA HUMU";btn.addEventListener("click",()=>{const open=full.classList.toggle("open");btn.textContent=open?"FUNGA HABARI":"SOMA HUMU"});
body.append(meta,h,desc,btn,full);card.appendChild(body);grid.appendChild(card)}
updated.textContent="Mara ya mwisho kuangaliwa: "+new Date(data.updatedAt).toLocaleString()+" • Mfumo hukagua habari kila dakika 30.";
}).catch(err=>{grid.textContent="Imeshindikana kupakia habari kwa sasa. Tafadhali jaribu tena baadaye.";console.error(err)});
})();