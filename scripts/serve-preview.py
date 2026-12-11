from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import os
root=Path(os.environ['OURS_PREVIEW_ROOT']).resolve()
class Preview(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(root),**kwargs)
 def do_GET(self):
  if self.path=='/': self.send_response(302);self.send_header('Location','/our-little-life/preview/');self.end_headers();return
  if not self.path.startswith('/our-little-life/'):
   self.send_error(404);return
  self.path=self.path.removeprefix('/our-little-life');super().do_GET()
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
ThreadingHTTPServer(('127.0.0.1',8767),Preview).serve_forever()
