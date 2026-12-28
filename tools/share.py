"""Build one self-contained game file and optionally share it on the private LAN."""
import base64, ipaddress, json, mimetypes, os, re, secrets, socket, subprocess, sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT=Path(__file__).resolve().parent.parent
web=ROOT/'web'
bundle=ROOT/'night-shift.html'
def build():
    def data(name):
        kind=mimetypes.guess_type(name)[0] or 'image/webp'
        return 'data:'+kind+';base64,'+base64.b64encode((web/name).read_bytes()).decode()
    html=(web/'index.html').read_text('utf-8')
    html=re.sub(r'(?<=")([a-z]+\.(?:webp|png|jpg))(?=")',lambda m:data(m[1]),html)
    scripts=['encounter.js','witches.js','shift.js','game.js']
    js='\n'.join((web/file).read_text('utf-8') for file in scripts)
    for file in scripts[:-1]:
        html=html.replace(f'<script src="{file}"></script>','')
    table={f.name:data(f.name) for f in web.iterdir() if f.suffix in ['.webp','.png','.jpg'] and "'"+f.name+"'" in js}
    js=js.replace('im.src=src','im.src=assets[src]')
    css=(web/'style.css').read_text('utf-8')
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    html=html.replace('<script src="game.js"></script>','<script>const assets='+json.dumps(table)+';\n'+js+'</script>')
    bundle.write_text(html,encoding='utf-8')
    print(bundle,bundle.stat().st_size,flush=True)

def qr(url, filename='phone.png'):
    from PIL import Image,ImageDraw
    mod=Path(os.environ['ProgramFiles'])/'nodejs/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'
    code="let Q=require(process.argv[1]);let q=new Q(-1,0);q.addData(process.argv[2]);q.make();console.log(JSON.stringify(q.modules))"
    rows=json.loads(subprocess.check_output(['node','-e',code,str(mod),url]))
    im=Image.new('RGB',((len(rows)+8)*12,)*2,'white')
    draw=ImageDraw.Draw(im)
    for y,row in enumerate(rows,4):
        for x,on in enumerate(row,4):
            if on: draw.rectangle([12*x,12*y,12*x+11,12*y+11],fill='#071526')
    im.save(ROOT/filename)

def serve():
    # Routing lookup only. No data is sent.
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as sock:
        sock.connect(('192.0.2.1',9))
        ip=sock.getsockname()[0]
    if not ipaddress.ip_address(ip).is_private or ip.startswith('127.'):
        raise RuntimeError('Connect to a private network first')
    network=ipaddress.ip_network(ip+'/24',strict=False)
    path='/'+secrets.token_urlsafe(12)
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if ipaddress.ip_address(self.client_address[0]) not in network or self.path!=path:
                self.send_error(404)
                return
            body=bundle.read_bytes()
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        def log_message(self,*args): pass
    server=ThreadingHTTPServer((ip,8787),Handler)
    url='http://'+ip+':8787'+path
    qr(url)
    (ROOT/'check').mkdir(exist_ok=True)
    (ROOT/'check'/'phone.txt').write_text(url,encoding='ascii')
    print(url,flush=True)
    if '--show' in sys.argv: os.startfile(ROOT/'phone.png')
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()

if __name__=='__main__':
    build()
    if '--serve' in sys.argv: serve()
