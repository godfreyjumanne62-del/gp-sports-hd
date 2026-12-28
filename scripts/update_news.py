import json
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from urllib.parse import quote
from urllib.request import Request, urlopen

# Headlines and short excerpts only. Readers follow the source link for the full story.
FEEDS = [
    ("Tanzania Football", "site:tff.or.tz/news Tanzania football Simba Yanga Azam Taifa Stars"),
    ("Tanzania Football", "site:thecitizen.co.tz/tanzania/sports/football Tanzania football Simba Yanga Azam"),
    ("Tanzania Football", "site:mwanaspoti.co.tz Simba Yanga Azam Tanzania football"),
    ("eFootball", "site:konami.com/efootball eFootball news update campaign"),
    ("Football Competitions", "site:premierleague.com/news OR site:uefa.com/news football latest"),
    ("Football Competitions", "site:laliga.com/news OR site:bundesliga.com/news OR site:legaseriea.it football"),
    ("Football Competitions", "CAF football competitions latest news"),
    ("Fantasy Football", "site:premierleague.com/news/fantasy OR site:fantasy.premierleague.com FPL"),
    ("Fantasy Football", "UEFA Champions League Fantasy official news tips"),
    ("Fantasy Football", "Saudi Pro League fantasy football news RSL"),
]

def clean(value):
    value = re.sub(r"<[^>]+>", " ", value or "")
    return re.sub(r"\s+", " ", unescape(value)).strip()

def fetch_feed(category, query):
    url = "https://news.google.com/rss/search?q=" + quote(query) + "&hl=en-TZ&gl=TZ&ceid=TZ:en"
    req = Request(url, headers={"User-Agent": "GP-Sports-HD-NewsBot/1.0"})
    with urlopen(req, timeout=25) as response:
        root = ET.fromstring(response.read())
    items = []
    for node in root.findall(".//item")[:10]:
        title = clean(node.findtext("title"))
        link = (node.findtext("link") or "").strip()
        description = clean(node.findtext("description"))[:300]
        pub = node.findtext("pubDate")
        source_node = node.find("source")
        source = clean(source_node.text if source_node is not None else "Google News")
        if not title or not link:
            continue
        try:
            published = parsedate_to_datetime(pub).astimezone(timezone.utc).isoformat() if pub else ""
        except Exception:
            published = ""
        items.append({
            "title": title,
            "description": description,
            "link": link,
            "source": source or "Google News",
            "category": category,
            "published": published
        })
    return items

def main():
    found = []
    seen = set()
    for category, query in FEEDS:
        try:
            for item in fetch_feed(category, query):
                key = item["link"]
                if key not in seen:
                    seen.add(key)
                    found.append(item)
        except Exception as exc:
            print(f"Feed warning [{category}]: {exc}")
        time.sleep(0.35)

    found.sort(key=lambda x: x["published"], reverse=True)
    # Keep the feed balanced so one category cannot crowd out the others.
    balanced = []
    for category in ("Tanzania Football", "eFootball", "Football Competitions", "Fantasy Football"):
        balanced.extend([x for x in found if x["category"] == category][:15])
    balanced.sort(key=lambda x: x["published"], reverse=True)

    payload = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "count": len(balanced),
        "articles": balanced
    }
    with open("news.json", "w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)
        file.write("\n")
    print(f"Saved {payload['count']} categorized headlines to news.json")

if __name__ == "__main__":
    main()
