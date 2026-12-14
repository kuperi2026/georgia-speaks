import csv,json,datetime
from pathlib import Path
data=[]
with open('partners.csv',encoding='utf-8-sig') as source:
 for row in csv.DictReader(source):
  if row['enabled'].strip().lower() not in ('yes','true','1'):continue
  row['lat']=float(row['lat']);row['lon']=float(row['lon'])
  if not (41.65<=row['lat']<=42.76 and 44.31<=row['lon']<=44.98):raise ValueError('Outside route bounds')
  if not row['name'].strip() or row['type'] not in ['hotel','food','shop','tour','other']:raise ValueError('Check name and type')
  if datetime.date.fromisoformat(row['from'])>datetime.date.fromisoformat(row['to']):raise ValueError('Check dates')
  row['enabled']=True;data.append(row)
Path('preview/partners.js').write_text('window.PARTNERS='+json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')+';\n')
