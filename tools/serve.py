"""ONE REVOLUTION: tiny static server for the film page (web/ plus /assets/), with an optional sink for POSTed frames.
Run it directly to watch in a real browser:  python serve.py   (prints the address; ?play=1 plays, ?t=18.2 holds a time)"""
import http.server, os, threading, functools, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
ASSETS = os.path.join(ROOT, 'assets')
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.json': 'application/json', '.png': 'image/png',
         '.bin': 'application/octet-stream', '.css': 'text/css'}


class H(http.server.BaseHTTPRequestHandler):
    sink = None
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/':
            path = '/index.html'
        if path == '/favicon.ico':
            self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers(); return
        if path.startswith('/assets/'):
            base, rel = ASSETS, path[8:]
        else:
            base, rel = WEB, path[1:]
        full = os.path.normpath(os.path.join(base, rel))
        if not full.startswith(base) or not os.path.isfile(full):
            self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        with open(full, 'rb') as f:
            body = f.read()
        self.send_response(200)
        self.send_header('Content-Type', TYPES.get(os.path.splitext(full)[1], 'application/octet-stream'))
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        n = int(self.headers['Content-Length'])
        data = bytearray(n)
        view = memoryview(data); got = 0
        while got < n:
            r = self.rfile.readinto(view[got:])
            if not r:
                break
            got += r
        ok = got == n and self.sink is not None
        if ok:
            self.sink(self.path, data)
        self.send_response(200 if ok else 500); self.send_header('Content-Length', '0'); self.end_headers()


def start(sink=None, port=0):
    cls = type('Handler', (H,), {'sink': staticmethod(sink) if sink else None})
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), cls)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/' % s.server_address[1]


BROWSER_ARGS = ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist',
                '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-gpu-watchdog',
                '--force-color-profile=srgb']


def open_film(pw, url, w, spp, log=True, q=''):
    b = pw.chromium.launch(channel='msedge', headless=True, args=BROWSER_ARGS)
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    msgs = []

    def on_console(m):
        if m.type in ('error', 'warning') or log == 'all':
            msgs.append(m.text)
            if len(msgs) < 12:
                print('[page]', m.text[:2600])

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: print('[pageerror]', str(e)[:2000]))
    pg.goto(url + '?w=%d&spp=%d' % (w, spp) + (('&' + q) if q else ''))
    pg.wait_for_function('window.film || window.filmError', timeout=240000)
    err = pg.evaluate('window.filmError || null')
    if err:
        raise SystemExit('page failed: ' + err)
    return b, pg


if __name__ == '__main__':
    s, url = start(port=int(sys.argv[1]) if len(sys.argv) > 1 else 0)
    print(url)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        pass
