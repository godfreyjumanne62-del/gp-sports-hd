import json
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from urllib.parse import quote
from urllib.request import Request, urlopen

QUERIES = [
    ("Tanzania Football", "Yanga OR Simba OR Azam FC OR Taifa Stars Tanzania football"),
    ("English Premier League", "English Premier League football"),
    ("UEFA Champions League", "UEFA Champions League football"),
    ("European Leagues", "La Liga OR Bundesliga OR Serie A OR Ligue 1 football"),
    ("CAF Champions League", "CAF Champions League African football"),
    ("International Football", "international football national teams"),
    ("Transfer News", "football transfer news confirmed signings"),
    ("eFootball", "Konami eFootball game news"),
    ("Fantasy Football - FPL", "Fantasy Premier League FPL news"),
    ("Fantasy Football - UCL", "UEFA Champions League Fantasy news"),
    ("Fantasy Football - RSL", "Saudi Pro League fantasy football news"),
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
    for node in root.findall(".//item")[:8]:
        title = clean(node.findtext("title"))
        link = (node.findtext("link") or "").strip()
        description = clean(node.findtext("description"))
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
            "description": description[:360],
            "link": link,
            "source": source or "Google News",
            "category": category,
            "published": published
        })
    return items

def main():
    found = []
    seen = set()
    for category, query in QUERIES:
        try:
            for item in fetch_feed(category, query):
                key = item["link"]
                if key not in seen:
                    seen.add(key)
                    found.append(item)
        except Exception as exc:
            print(f"Feed warning [{category}]: {exc}")
        time.sleep(0.4)

    found.sort(key=lambda x: x["published"], reverse=True)
    payload = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "count": len(found[:80]),
        "articles": found[:80]
    }
    with open("news.json", "w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)
        file.write("\n")
    print(f"Saved {payload['count']} news items to news.json")

if __name__ == "__main__":
    main()
