(() => {
  const category = document.body.dataset.newsCategory || "all";
  const titles = {all:"Habari Mpya za Michezo",tanzania:"Habari za Tanzania Football",efootball:"Habari za eFootball",competitions:"Football Competitions Updates",fantasy:"Fantasy Football Updates"};
  const main = document.querySelector("main");
  if (!main) return;
  const section = document.createElement("section");
  section.className = "gp-auto-news";
  section.innerHTML = '<div class="gp-auto-heading"><span>GP SPORTS HD • AUTO NEWS</span><h2></h2><p>Habari mpya zinajipakia zenyewe kutoka kwenye vyanzo vya michezo. Chagua habari kusoma taarifa kamili kwenye chanzo chake.</p></div><div class="gp-auto-grid" aria-live="polite"><p class="gp-auto-status">Inatafuta habari mpya...</p></div><small class="gp-auto-updated"></small>';
  section.querySelector("h2").textContent = titles[category] || titles.all;
  const homeGrid = document.querySelector("#latest .latest");
  const cover = main.querySelector(".cover, .fantasy-cover");
  if (homeGrid) {
    homeGrid.replaceWith(section.querySelector(".gp-auto-grid"));
    const heading = document.querySelector("#latest .section-title");
    if (heading) heading.insertAdjacentElement("afterend", section);
  } else if (cover) {
    cover.insertAdjacentElement("afterend", section);
  } else {
    const firstStory = main.querySelector(".story");
    if (firstStory) firstStory.insertAdjacentElement("beforebegin", section);
    else main.appendChild(section);
    main.querySelectorAll(":scope > .story").forEach(node => node.remove());
  }
  const style = document.createElement("style");
  style.textContent = '.gp-auto-news{margin:26px 0;padding:20px;background:#eaf0f6;border-radius:14px}.gp-auto-heading>span{font-size:11px;font-weight:900;letter-spacing:1.5px;color:#e32636}.gp-auto-heading h2{margin:4px 0;color:#071a2f}.gp-auto-heading p{margin:4px 0 16px;color:#657386;font-size:13px}.gp-auto-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:13px}.gp-auto-card{background:#fff;border:1px solid #dce4ed;border-radius:11px;padding:15px;display:flex;flex-direction:column;min-height:175px}.gp-auto-meta{font-size:11px;color:#e32636;font-weight:800;text-transform:uppercase;letter-spacing:.4px}.gp-auto-card h3{font-size:16px;line-height:1.35;color:#071a2f;margin:8px 0}.gp-auto-card p{font-size:13px;color:#657386;margin:0 0 12px}.gp-auto-card a{margin-top:auto;color:#e32636;font-weight:900;font-size:12px;text-decoration:none}.gp-auto-status,.gp-auto-updated{color:#657386;font-size:12px}.gp-auto-updated{display:block;margin-top:12px}';
  document.head.appendChild(style);
  const grid = section.querySelector(".gp-auto-grid") || document.querySelector("#latest .gp-auto-grid");
  const updated = section.querySelector(".gp-auto-updated");
  const accepted = {tanzania:["Tanzania Football"],efootball:["eFootball"],competitions:["Football Competitions","CAF Champions League","UEFA Champions League","Premier League","International Football","Serie A","La Liga","Ligue 1","Bundesliga","Transfer News"],fantasy:["Fantasy Football","FPL","LaLiga Fantasy","RSL Fantasy"]};
  const rootFeed = location.pathname.includes("/categories/") ? "../news.json" : "news.json";
  fetch(rootFeed+"?cache="+Date.now(),{cache:"no-store"}).then(response=>{if(!response.ok)throw new Error("Feed HTTP "+response.status);return response.json();}).then(data=>{
    const articles=(data.articles||[]).filter(item=>(category==="all" || (accepted[category]||[]).includes(item.category))&&item.title&&item.link).sort((a,b)=>new Date(b.published||0)-new Date(a.published||0)).slice(0,18);
    grid.replaceChildren();
    if(!articles.length){const empty=document.createElement("p");empty.className="gp-auto-status";empty.textContent="Bado hakuna habari mpya kwenye category hii. Mfumo utaangalia tena kwenye mzunguko ujao.";grid.appendChild(empty);}
    for(const item of articles){let url;try{url=new URL(item.link);}catch{continue;}if(!["https:","http:"].includes(url.protocol))continue;
      const card=document.createElement("article");card.className="gp-auto-card";
      const meta=document.createElement("div");meta.className="gp-auto-meta";const date=item.published?new Date(item.published):null;meta.textContent=(item.category||"Sports News")+" • "+(item.source||"News source")+(date&&!isNaN(date)?" • "+date.toLocaleDateString():"");
      const heading=document.createElement("h3");heading.textContent=item.title;
      const desc=document.createElement("p");desc.textContent=(item.description||"").slice(0,240);
      const link=document.createElement("a");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.textContent="SOMA HABARI KAMILI →";
      card.append(meta,heading,desc,link);grid.appendChild(card);
    }
    if(updated)updated.textContent="Feed ilisasishwa: "+(data.updatedAt?new Date(data.updatedAt).toLocaleString():"muda haujulikani");
  }).catch(error=>{grid.replaceChildren();const msg=document.createElement("p");msg.className="gp-auto-status";msg.textContent="Imeshindikana kupakia habari kwa sasa. Tafadhali jaribu tena baadaye.";grid.appendChild(msg);console.error("GP SPORTS HD news feed:",error);});
})();