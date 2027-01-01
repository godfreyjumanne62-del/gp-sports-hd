(() => {
const category=document.body.dataset.newsCategory||"all";
const titles={all:"Habari Mpya za Michezo",tanzania:"Habari za Tanzania Football",efootball:"Habari za eFootball",competitions:"Football Competitions Updates",fantasy:"Fantasy Football Updates"};
const main=document.querySelector("main");if(!main)return;
const accepted={tanzania:["tanzania football"],efootball:["efootball"],competitions:["football competitions"],fantasy:["fantasy football"]};
const section=document.createElement("section");section.className="gp-auto-news";
section.innerHTML='<div class="gp-news-hero" aria-live="polite"><img class="gp-news-hero-img" alt="" /><div class="gp-news-hero-copy"><span class="gp-news-hero-meta">GP SPORTS HD • AUTO SPORTS NEWS</span><h2></h2><p></p><button type="button" class="gp-news-hero-btn">SOMA HUMU</button></div></div><div class="gp-auto-heading"><span>GP SPORTS HD • HABARI ZA SASA</span><h2></h2><p>Habari mpya za category hii, zinazokusanywa na kusasishwa kiotomatiki.</p></div><div class="gp-auto-grid" aria-live="polite"><p>Inatafuta habari mpya...</p></div><small class="gp-auto-updated"></small>';
section.querySelector(".gp-auto-heading h2").textContent=titles[category]||titles.all;
const cover=main.querySelector(".cover, .fantasy-cover");
if(cover){cover.insertAdjacentElement("afterend",section);if(cover.classList.contains("cover"))cover.style.display="none"}else main.appendChild(section);
main.querySelectorAll(":scope > .story").forEach(n=>n.remove());
const css='.gp-auto-news{margin:26px 0}.gp-news-hero{position:relative;min-height:300px;border-radius:14px;overflow:hidden;background:linear-gradient(120deg,#071a2f,#17466b);margin-bottom:25px;color:#fff}.gp-news-hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.65;display:none}.gp-news-hero.has-image .gp-news-hero-img{display:block}.gp-news-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#071a2fdd,#071a2f55);pointer-events:none}.gp-news-hero-copy{position:relative;z-index:1;padding:30px;max-width:760px;min-height:300px;box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;justify-content:center}.gp-news-hero-meta{font-size:11px;font-weight:900;letter-spacing:1.5px;color:#ff6875}.gp-news-hero h2{font-size:clamp(23px,4vw,36px);line-height:1.2;color:#fff;margin:12px 0}.gp-news-hero p{color:#e5edf5;max-width:650px}.gp-news-hero-btn{border:0;border-radius:6px;padding:11px 16px;background:#e32636;color:white;font-weight:900;cursor:pointer}.gp-auto-heading{padding:18px 0}.gp-auto-heading>span{font-size:11px;font-weight:900;letter-spacing:1.5px;color:#e32636}.gp-auto-heading h2{margin:4px 0;color:#071a2f}.gp-auto-heading p{color:#657386;font-size:13px}.gp-auto-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:15px}.gp-auto-card{background:#fff;border:1px solid #dce4ed;border-radius:11px;overflow:hidden;display:flex;flex-direction:column}.gp-auto-card>img{width:100%;height:175px;object-fit:cover;background:#dce4ed}.gp-auto-body{padding:15px;display:flex;flex-direction:column;flex:1}.gp-auto-meta{font-size:11px;color:#e32636;font-weight:800}.gp-auto-card h3{font-size:16px;line-height:1.35;color:#071a2f}.gp-auto-card p{font-size:13px;color:#657386}.gp-auto-read{margin-top:auto;align-self:flex-start;border:0;border-radius:6px;padding:9px 13px;background:#071a2f;color:white;font-weight:900;cursor:pointer}.gp-auto-full{display:none;margin-top:12px;padding-top:12px;border-top:1px solid #e1e7ed;color:#34465a;font-size:14px;line-height:1.7}.gp-auto-full.open{display:block}.gp-auto-updated{display:block;margin-top:12px;color:#657386;font-size:12px}@media(max-width:600px){.gp-news-hero,.gp-news-hero-copy{min-height:245px}.gp-news-hero-copy{padding:22px}}';
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
const grid=section.querySelector(".gp-auto-grid"),updated=section.querySelector(".gp-auto-updated"),hero=section.querySelector(".gp-news-hero"),heroImg=section.querySelector(".gp-news-hero-img"),heroTitle=section.querySelector(".gp-news-hero h2"),heroText=section.querySelector(".gp-news-hero p"),heroMeta=section.querySelector(".gp-news-hero-meta"),heroBtn=section.querySelector(".gp-news-hero-btn");
let slides=[],slideIndex=0,slideTimer=null;
const feed=location.pathname.includes("/categories/")?"../news.json":"news.json";
function showSlide(index){
 if(!slides.length)return;
 slideIndex=(index+slides.length)%slides.length;
 const a=slides[slideIndex];
 heroTitle.textContent=a.title;heroText.textContent=a.description||"Habari mpya kutoka "+(a.source||"chanzo cha habari")+".";
 heroMeta.textContent=(a.category||"SPORTS NEWS").toUpperCase()+" • "+(a.source||"GP SPORTS HD");
 if(a.image){heroImg.src=a.image;hero.classList.add("has-image")}else{heroImg.removeAttribute("src");hero.classList.remove("has-image")}
 hero.querySelector(".gp-news-hero-detail")?.remove();heroBtn.textContent="SOMA HUMU";
 heroBtn.onclick=()=>{const detail=document.createElement("p");detail.className="gp-news-hero-detail";detail.textContent=a.fullText||a.description||"Chanzo hakijatoa maelezo zaidi kwa sasa.";detail.style.cssText="background:#071a2fbb;padding:12px;border-radius:8px;color:white";hero.querySelector(".gp-news-hero-copy").appendChild(detail);heroBtn.textContent="FUNGA HABARI";heroBtn.onclick=()=>{detail.remove();heroBtn.textContent="SOMA HUMU";showSlide(slideIndex)}};
}
async function loadNews(){
 try{
 const response=await fetch(feed+"?v="+Date.now(),{cache:"no-store"});if(!response.ok)throw Error("Feed unavailable");
 const data=await response.json(),now=Date.now(),cutoff=now-86400000;
 const articles=(data.articles||[]).filter(a=>{const t=Date.parse(a.published||"");const cat=String(a.category||"").toLowerCase();return(category==="all"||(accepted[category]||[]).includes(cat))&&a.title&&Number.isFinite(t)&&t>=cutoff&&t<=now+300000}).sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).slice(0,24);
 slides=articles.slice(0,8);slideIndex=0;showSlide(0);
 if(slideTimer)clearInterval(slideTimer);if(slides.length>1)slideTimer=setInterval(()=>showSlide(slideIndex+1),8000);
 grid.replaceChildren();
 if(!articles.length){const p=document.createElement("p");p.textContent="Hakuna habari mpya zilizothibitishwa ndani ya saa 24 zilizopita kwenye category hii. Habari za zamani hazitaonyeshwa.";grid.appendChild(p)}
 for(const a of articles){
 const card=document.createElement("article");card.className="gp-auto-card";
 if(a.image){const img=document.createElement("img");img.src=a.image;img.alt=a.title;img.loading="lazy";img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();card.appendChild(img)}
 const body=document.createElement("div");body.className="gp-auto-body";
 const meta=document.createElement("div");meta.className="gp-auto-meta";meta.textContent=(a.category||"Sports News")+" • "+(a.source||"News source")+" • "+new Date(a.published).toLocaleString();
 const h=document.createElement("h3");h.textContent=a.title;
 const desc=document.createElement("p");desc.textContent=a.description||"Taarifa fupi ya habari hii.";
 const full=document.createElement("div");full.className="gp-auto-full";full.textContent=a.fullText||a.description||"Chanzo hakijatoa maelezo zaidi yanayoweza kuonyeshwa hapa kwa sasa.";
 const btn=document.createElement("button");btn.className="gp-auto-read";btn.type="button";btn.textContent="SOMA HUMU";btn.addEventListener("click",()=>{const open=full.classList.toggle("open");btn.textContent=open?"FUNGA HABARI":"SOMA HUMU"});
 body.append(meta,h,desc,btn,full);card.appendChild(body);grid.appendChild(card);
 }
 updated.textContent="Mara ya mwisho kuangaliwa: "+(data.updatedAt?new Date(data.updatedAt).toLocaleString():"haijulikani")+" • Habari huangaliwa kila dakika 30; ukurasa hukagua tena kila dakika 5.";
 }catch(err){grid.textContent="Imeshindikana kupakia habari kwa sasa. Tafadhali jaribu tena baadaye.";console.error(err)}
}
loadNews();setInterval(loadNews,5*60*1000);
})();