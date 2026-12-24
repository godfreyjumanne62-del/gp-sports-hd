const fs = require("fs");

const feeds = [
  ["Tanzania Football", "Yanga OR Simba OR Azam FC OR Taifa Stars Tanzania football"],
  ["Premier League", "English Premier League football"],
  ["UEFA Champions League", "UEFA Champions League football"],
  ["La Liga", "La Liga football Spain"],
  ["Bundesliga", "Bundesliga football Germany"],
  ["Serie A", "Serie A football Italy"],
  ["Ligue 1", "Ligue 1 football France"],
  ["CAF Champions League", "CAF Champions League African football"],
  ["International Football", "international football national teams"],
  ["Transfer News", "football transfer news confirmed signings"],
  ["eFootball", "Konami eFootball game news"],
  ["Fantasy Football", "Fantasy Premier League OR UEFA Champions League Fantasy OR Saudi Pro League fantasy"]
];

function clean(value = "") {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, " ").trim();
}
function tag(xml, name) {
  const m = xml.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"));
  return m ? clean(m[1]) : "";
}
async function main() {
  const all = [];
  for (const [category, query] of feeds) {
    const url = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-US&gl=US&ceid=US:en";
    try {
      const response = await fetch(url, { headers: { "User-Agent": "GP-Sports-HD-NewsBot/1.0" } });
      if (!response.ok) throw new Error("RSS HTTP " + response.status);
      const xml = await response.text();
      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 8);
      for (const match of items) {
        const item = match[1];
        const title = tag(item, "title");
        const link = tag(item, "link");
        const published = tag(item, "pubDate");
        const description = tag(item, "description").slice(0, 260);
        const source = tag(item, "source") || "Google News";
        if (!title || !link) continue;
        all.push({ title, link, published, description, source, category });
      }
    } catch (error) {
      console.error("Feed failed:", category, error.message);
    }
  }
  const seen = new Set();
  const unique = all.filter(item => {
    const key = item.link || item.title;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => new Date(b.published) - new Date(a.published));
  fs.writeFileSync("news.json", JSON.stringify({
    updatedAt: new Date().toISOString(),
    count: unique.length,
    articles: unique
  }, null, 2) + "\n");
  console.log("Saved", unique.length, "news items.");
}
main().catch(error => { console.error(error); process.exit(1); });
