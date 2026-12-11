from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
class Preview(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(root),**kwargs)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path.rstrip('/') in ['/our-little-life/rabbit-village','/rabbit-village']:
   page=(root/'rabbit-village/index.html').read_text().split('---',2)[2]
   page=page.replace('data-service="{{ site.data.editor.auth_url | escape }}"','data-service="https://ours-editor-auth.blairgeng.workers.dev" data-preview="true"')
   page=re.sub(r"{{ '([^']+)' \| relative_url }}",lambda m:'/our-little-life'+m.group(1),page)
   page=re.sub(r"{{ site.time \| date: '%s' }}",'preview',page)
   page='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>谈情说菜 · 本地预览</title>'+''.join('<link rel="stylesheet" href="/our-little-life/assets/'+f+'">' for f in ['style.css','workshop.css','letter.css','rabbit-village/game.css'])+'<body class="public-site village-site">'+page+'</body></html>'
   page=page.replace('rabbit-village/game.css','rabbit-village/game-forest-v1.css')
   imports={"/our-little-life/assets/rabbit-village/"+name+".mjs":"/our-little-life/assets/rabbit-village/"+name+"-forest-v1.mjs" for name in ['render','interior']}
   page=page.replace('<body class=', '<script type="importmap">'+json.dumps({'imports':imports})+'</script><body class=',1)
   data=page.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
  else:
   self.path=self.path.replace('/our-little-life/','/',1);super().do_GET()
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8766),Preview).serve_forever()
