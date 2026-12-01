"""Freeze OSM-only Twin Branch comparison baseline; never reads supplied AEP structures.
Run with Python + pyproj after caching the documented Overpass query.
"""
import json,math,datetime
from pathlib import Path
from collections import defaultdict,deque
from pyproj import Transformer
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT.parent/'Data/OSM/twin-branch'
raw=json.loads((DATA/'regional-overpass.json').read_text())
if raw.get('remark'): raise RuntimeError(raw['remark'])
center=[-86.135286,41.6684727]; radius=4828.032
project=Transformer.from_crs(4326,'+proj=aeqd +lat_0=41.6684727 +lon_0=-86.135286 +datum=WGS84 +units=m',always_xy=True).transform
els={(e['type'],e['id']):e for e in raw['elements']}
ways={e['id']:e for e in raw['elements'] if e['type']=='way' and e.get('tags',{}).get('power') in ['line','cable'] and e.get('geometry')}
coords=lambda w:[[p['lon'],p['lat']] for p in w.get('geometry',[]) if p and 'lon' in p]
def segdist(p,a,b):
 dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))) if dx*dx+dy*dy else 0
 return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
def intersects(w):
 pts=[project(*p) for p in coords(w)]
 return any(segdist((0,0),a,b)<=radius for a,b in zip(pts,pts[1:]))
seeds={i for i,w in ways.items() if intersects(w)}
stations=[e for e in raw['elements'] if e.get('tags',{}).get('power')=='substation']
def inside(p,ring):
 yes=False
 for a,b in zip(ring,ring[1:]+ring[:1]):
  if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]:yes=not yes
 return yes
station_nodes={n:[] for w in ways.values() for n in [w['nodes'][0],w['nodes'][-1]]}
for station in stations:
 geom=coords(station)
 if len(geom)<3:continue
 for w in ways.values():
  for n,p in [(w['nodes'][0],coords(w)[0]),(w['nodes'][-1],coords(w)[-1])]:
   if inside(p,geom):station_nodes[n].append((station['type'],station['id']))
nodeways=defaultdict(set)
for i,w in ways.items():
 for node in [w['nodes'][0],w['nodes'][-1]]:nodeways[node].add(i)
relations=[e for e in raw['elements'] if e['type']=='relation' and (e.get('tags',{}).get('power') in ['circuit','line_section'] or e.get('tags',{}).get('route')=='power')]
chosen=set(seeds); route_ids=set();relation_way_ids=set()
for relation in relations:
 members={m['ref'] for m in relation.get('members',[]) if m['type']=='way'}
 if seeds&members:chosen|=members&ways.keys();route_ids.add(relation['id']);relation_way_ids|=members
front=deque(chosen);stops=[]
while front:
 i=front.popleft();w=ways[i]
 for node in [w['nodes'][0],w['nodes'][-1]]:
  adjacent=nodeways[node]-{i}
  if station_nodes.get(node):continue
  if len(adjacent)!=1:
   stops.append({'node':node,'reason':'branch ambiguity' if adjacent else 'mapped open endpoint or regional limit','way':i});continue
  other=next(iter(adjacent));v=ways[other]
  # Shared OSM node means geometric connectivity, not proven electrical continuity.
  a=w.get('tags',{}).get('voltage');b=v.get('tags',{}).get('voltage')
  if a and b and a!=b:stops.append({'node':node,'reason':'different voltage tags','way':i});continue
  if other not in chosen:chosen.add(other);front.append(other)
station_ids={s for i in chosen for n in [ways[i]['nodes'][0],ways[i]['nodes'][-1]] for s in station_nodes.get(n,[])}
for r in relations:
 if r['id'] in route_ids:
  station_ids|={(m['type'],m['ref']) for m in r.get('members',[]) if m.get('role') in ['substation','endpoint'] and els.get((m['type'],m['ref']),{}).get('tags',{}).get('power')=='substation'}
features=[]
base={'source':'OpenStreetMap','license':'ODbL-1.0','attribution':'© OpenStreetMap contributors','baseline':'OSM-only before supplied AEP structure comparison','height_reference':'unknown; ground footprint only'}
def feature(e,geometry,extra):return {'type':'Feature','id':f"osm/{e['type']}/{e['id']}",'properties':{**base,'osm_type':e['type'],'osm_id':e['id'],'osm_url':f"https://www.openstreetmap.org/{e['type']}/{e['id']}",'tags':e.get('tags',{}),**extra},'geometry':geometry}
for i in sorted(chosen):
 w=ways[i];features.append(feature(w,{'type':'LineString','coordinates':coords(w)},{'assetType':'MappedTransmissionWay','intersects_buffer':i in seeds,'continuation_basis':'mapped relation member' if i in relation_way_ids else 'seed geometry' if i in seeds else 'unique shared endpoint; voltage compatible or unknown','electrical_connectivity_verified':False}))
for key in sorted(station_ids):
 e=els[key];points=coords(e)
 if e['type']=='node':geometry={'type':'Point','coordinates':[e['lon'],e['lat']]}
 elif len(points)>=3:geometry={'type':'Polygon','coordinates':[points+[points[0]] if points[-1]!=points[0] else points]}
 else:continue
 features.append(feature(e,geometry,{'assetType':'MappedStation','connection_basis':'way endpoint inside station footprint or explicit relation member; electrical connection unverified'}))
selected_nodes={n for i in chosen for n in ways[i]['nodes']}
for e in raw['elements']:
 if e['type']=='node' and e['id'] in selected_nodes and e.get('tags',{}).get('power') in ['tower','pole','portal','terminal','connection']:
  features.append(feature(e,{'type':'Point','coordinates':[e['lon'],e['lat']]},{'assetType':'MappedSupport','within_buffer':math.hypot(*project(e['lon'],e['lat']))<=radius,'height_known':bool(e.get('tags',{}).get('height'))}))
report={'center':center,'radius_m':radius,'retrieved':datetime.datetime.now(datetime.timezone.utc).isoformat(),'osm_timestamp':raw.get('osm3s',{}).get('timestamp_osm_base'),'seed_way_count':len(seeds),'selected_way_count':len(chosen),'mapped_circuit_relations':[{k:r.get(k) for k in ['id','tags','members']} for r in relations if r['id'] in route_ids],'stations':[{'id':f'{k[0]}/{k[1]}','tags':els[k].get('tags',{})} for k in sorted(station_ids)],'unresolved_endpoints':list({(s['node'],s['reason']):s for s in stops}.values()),'limitations':'Physical mapped ways are not one-to-one electrical circuits. Continuations stop at station footprints, branches, voltage changes or data limits. 80 km seed search plus unbounded mapped relation members; unresolved endpoints are not complete circuits. No inferred tower spacing/heights in this baseline.'}
out=ROOT/'public/gis/twin-branch';out.mkdir(parents=True,exist_ok=True)
(out/'osm-network.geojson').write_text(json.dumps({'type':'FeatureCollection','metadata':report,'features':features},separators=(',',':')))
(DATA/'baseline-report.json').write_text(json.dumps(report,indent=2))
print(json.dumps({k:report[k] for k in ['seed_way_count','selected_way_count','osm_timestamp']}));print('relations',len(route_ids),'stations',len(station_ids),'supports',sum(f['properties']['assetType']=='MappedSupport' for f in features),'unresolved',len(report['unresolved_endpoints']))
