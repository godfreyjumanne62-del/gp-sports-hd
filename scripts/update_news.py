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
 ("eFootball","site:konami.com/efootball eFootball news update campaign when:1d"),
 ("Football Competitions","site:premierleague.com/news OR site:uefa.com/news football latest when:1d"),
 ("Football Competitions","site:laliga.com/news OR site:bundesliga.com/news OR site:legaseriea.it football when:1d"),
 ("Football Competitions","CAF football competitions latest when:1d"),
 ("Fantasy Football","site:premierleague.com/news/fantasy OR site:fantasy.premierleague.com FPL when:1d"),
 ("Fantasy Football","UEFA Champions League Fantasy official news tips when:1d"),
 ("Fantasy Football","Saudi Pro League fantasy football news RSL when:1d"),
]

def clean(value):
 value=re.sub(r"<[^>]+>"," ",value or "")
 return re.sub(r"\\s+"," ",unescape(value)).strip()

def fetch_feed(category,query):
 url="https://news.google.com/rss/search?q="+quote(query)+"&hl=en-TZ&gl=TZ&ceid=TZ:en"
 req=Request(url,headers={"User-Agent":"GP-Sports-HD-NewsBot/1.0"})
 with urlopen(req,timeout=25) as response: root=ET.fromstring(response.read())
 items=[]; cutoff=datetime.now(timezone.utc)-timedelta(hours=24)
 for node in root.findall(".//item")[:15]:
  title=clean(node.findtext("title")); link=(node.findtext("link") or "").strip()
  description=clean(node.findtext("description"))[:1200]; pub=node.findtext("pubDate")
  source_node=node.find("source"); source=clean(source_node.text if source_node is not None else "Google News")
  try: published=parsedate_to_datetime(pub).astimezone(timezone.utc) if pub else None
  except Exception: published=None
  if not title or not link or not published or published<cutoff or published>datetime.now(timezone.utc)+timedelta(minutes=5): continue
  image_url=""
  for element in node.iter():
   if element.tag.endswith(("}thumbnail","}content","}enclosure")):
    candidate=element.attrib.get("url",""); media_type=element.attrib.get("type","")
    if candidate.startswith("https://") and (not media_type or media_type.startswith("image/")):
     image_url=candidate; break
  items.append({"title":title,"description":description,"link":link,"source":source or "Google News","category":category,"published":published.isoformat(),"image":image_url})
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
 balanced=[]
 for category in ("Tanzania Football","eFootball","Football Competitions","Fantasy Football"):
  balanced.extend([x for x in found if x["category"]==category][:15])
 balanced.sort(key=lambda x:x["published"],reverse=True)
 payload={"updatedAt":datetime.now(timezone.utc).isoformat(),"count":len(balanced),"articles":balanced}
 with open("news.json","w",encoding="utf-8") as file:
  json.dump(payload,file,ensure_ascii=False,indent=2); file.write("\\n")
 print(f"Saved {payload['count']} fresh headlines from the last 24 hours.")

if __name__=="__main__": main()
