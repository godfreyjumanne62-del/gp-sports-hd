import json
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from urllib.parse import quote
from urllib.request import Request, urlopen

FEEDS = [
 ("Tanzania Football","site:tff.or.tz/news Tanzania football Simba Yanga Azam Taifa Stars when:1d"),
 ("Tanzania Football","site:thecitizen.co.tz/tanzania/sports/football Tanzania football Simba Yanga Azam when:1d"),
 ("Tanzania Football","site:mwanaspoti.co.tz Simba Yanga Azam Tanzania football when:1d"),
 ("Tanzania Football","site:dailynews.co.tz sports football Tanzania Simba Yanga when:1d"),
 ("Tanzania Football","site:ippmedia.co.tz football Simba Yanga Azam Tanzania when:1d"),
 ("Tanzania Football","Mapinduzi Cup Zanzibar football Tanzania league Simba Yanga latest when:1d"),
 ("eFootball","site:konami.com/efootball eFootball news update campaign when:1d"),
 ("eFootball","eFootball mobile 2027 update events packs players latest when:1d"),
 ("eFootball","site:ef-labo.com eFootball pack update mobile when:1d"),
 ("eFootball","site:boooost.jp eFootball event pack when:1d"),
 ("eFootball","eFootball 2027 mobile latest news campaign event update KONAMI when:1d"),
 ("eFootball","site:efootballhub.net eFootball mobile 2027 player pack update when:1d"),
 ("eFootball","site:pesmaster.com eFootball 2027 mobile news players update when:1d"),
 ("Football Competitions","site:premierleague.com/news OR site:uefa.com/news football latest when:1d"),
 ("Football Competitions","site:laliga.com/news OR site:bundesliga.com/news OR site:legaseriea.it football when:1d"),
 ("Football Competitions","CAF football competitions latest when:1d"),
 ("Football Competitions","Premier League LaLiga Serie A Bundesliga Ligue 1 football latest results transfers when:1d"),
 ("Football Competitions","UEFA Champions League Europa League Conference League football latest when:1d"),
 ("Fantasy Football","site:premierleague.com/news/fantasy OR site:fantasy.premierleague.com FPL when:1d"),
 ("Fantasy Football","UEFA Champions League Fantasy official news tips when:1d"),
 ("Fantasy Football","Saudi Pro League fantasy football news RSL when:1d"),
 ("Fantasy Football","FPL Fantasy Premier League gameweek tips captain picks injuries transfers when:1d"),
 ("Fantasy Football","UEFA Champions League Fantasy football tips player picks when:1d"),
]

def clean(value):
 value=re.sub(r"<[^>]+>"," ",value or "")
 return re.sub(r"\s+"," ",unescape(value)).strip()

def image_from_markup(markup):
 if not markup: return ""
 patterns=[
  r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)',
  r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\'](?:og:image|twitter:image)',
  r'<img[^>]+src=["\']([^"\']+)'
 ]
 for pattern in patterns:
  match=re.search(pattern,markup,re.I)
  if match and match.group(1).startswith("https://"): return unescape(match.group(1))
 return ""

def fetch_article_image(link):
 try:
  req=Request(link,headers={"User-Agent":"Mozilla/5.0 (compatible; GP-Sports-HD-NewsBot/1.0)","Accept":"text/html"})
  with urlopen(req,timeout=8) as response:
   if "text/html" not in response.headers.get("Content-Type",""): return ""
   html=response.read(500000).decode("utf-8","ignore")
  return image_from_markup(html)
 except Exception as exc:
  print(f"Image lookup skipped: {exc}")
  return ""

def fetch_feed(category,query):
 url="https://news.google.com/rss/search?q="+quote(query)+"&hl=en-TZ&gl=TZ&ceid=TZ:en"
 req=Request(url,headers={"User-Agent":"GP-Sports-HD-NewsBot/1.0"})
 with urlopen(req,timeout=25) as response: root=ET.fromstring(response.read())
 items=[]; cutoff=datetime.now(timezone.utc)-timedelta(hours=24)
 for node in root.findall(".//item")[:30]:
  title=clean(node.findtext("title")); link=(node.findtext("link") or "").strip()
  raw_description=node.findtext("description") or ""
  description=clean(raw_description)[:1200]; pub=node.findtext("pubDate")
  source_node=node.find("source"); source=clean(source_node.text if source_node is not None else "Google News")
  try: published=parsedate_to_datetime(pub).astimezone(timezone.utc) if pub else None
  except Exception: published=None
  if not title or not link or not published or published<cutoff or published>datetime.now(timezone.utc)+timedelta(minutes=5): continue
  image_url=image_from_markup(raw_description)
  for element in node.iter():
   tag=element.tag.lower()
   if tag.endswith(("thumbnail","content","enclosure")):
    candidate=element.attrib.get("url",""); media_type=element.attrib.get("type","")
    if candidate.startswith("https://") and (not media_type or media_type.startswith("image/")):
     image_url=candidate; break
  items.append({"title":title,"description":description,"link":link,"source":source or "Google News","category":category,"published":published.isoformat(),"image":image_url,"fullText":description})
 return items

def main():
 found=[]; seen=set()
 for category,query in FEEDS:
  try:
   for item in fetch_feed(category,query):
    if item["link"] not in seen: seen.add(item["link"]); found.append(item)
  except Exception as exc: print(f"Feed warning [{category}]: {exc}")
  time.sleep(0.35)
 found.sort(key=lambda x:x["published"],reverse=True)
 image_lookups=0
 for item in found:
  if item["image"] or image_lookups>=36: continue
  image_lookups+=1
  item["image"]=fetch_article_image(item["link"])
  time.sleep(0.15)
 balanced=[]
 for category in ("Tanzania Football","eFootball","Football Competitions","Fantasy Football"):
  balanced.extend([x for x in found if x["category"]==category][:30])
 balanced.sort(key=lambda x:x["published"],reverse=True)
 payload={"updatedAt":datetime.now(timezone.utc).isoformat(),"count":len(balanced),"articles":balanced}
 with open("news.json","w",encoding="utf-8") as file:
  json.dump(payload,file,ensure_ascii=False,indent=2); file.write("\n")
 print(f"Saved {payload['count']} fresh headlines from the last 24 hours; checked {image_lookups} publisher images; up to 30 stories per category.")

if __name__=="__main__": main()
