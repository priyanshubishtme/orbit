"""One private, non-networked X display for the student."""
import re, os, time, zlib, base64, subprocess as sp
from pathlib import Path

screen = Path('/tmp/orbit-x')
apps = {'xcalc': ['-geometry','340x390+1+1'],
        'xclock': ['-geometry','386x386+1+1','-update','1'],
        'xterm': ['-geometry','90x28+1+1','-fa','DejaVu Sans Mono','-fs','10']}
env = dict(os.environ, DISPLAY=':1')
server = client = last = None

def tool(*args):
    return sp.run(['xdotool', *args], env=env, capture_output=True, timeout=3)

def handle(event):
    global client, server, last
    kind, *args = event
    if kind in ('open','close'):
        if client and client.poll() is None:
            client.terminate()
            try: client.wait(1)
            except sp.TimeoutExpired: client.kill()
        client = last = None
        if kind == 'close': return
        name, = args
        terminal=name.startswith("xterm:")
        if terminal: name=name[6:]
        if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,99}',name) or not (Path('/usr/bin')/name).is_file(): raise ValueError('Unknown X application')
        screen.mkdir(mode=0o700,exist_ok=True)
        with (screen/'log').open('w') as log:
            opts = dict(stdin=sp.DEVNULL,stdout=log,stderr=log,env=env)
            if not server or server.poll() is not None:
                server = sp.Popen(['Xvfb',':1','-screen','0','680x420x24','-nolisten','tcp','-noreset','-fbdir',str(screen)],**opts)
                for _ in range(80):
                    if server.poll() is not None: raise ValueError((screen/'log').read_text()[-500:])
                    if (screen/'Xvfb_screen0').exists() and tool('getdisplaygeometry').returncode==0: break
                    time.sleep(.1)
            argv=['/usr/bin/'+name,*apps.get(name,[])]
            if terminal:
                argv=['/usr/bin/xterm',*apps['xterm'],'-hold','-e',*argv]
                name='xterm'
            client = sp.Popen(argv,**opts)
            for _ in range(30):
                ids=tool("search","--onlyvisible","--class","^"+name+"$").stdout.splitlines()
                if ids:
                    tool("windowfocus",ids[-1].decode())
                    break
                if client.poll() is not None: break
                time.sleep(.1)
        return {'typing': True}
    if not client or client.poll() is not None:
        raise ValueError('Window exited. '+(screen/'log').read_text()[-400:])
    if kind == 'click':
        x,y,button=args
        if 0<=x<680 and 0<=y<420 and button in (1,2,3,4,5):
            tool('mousemove',str(int(x)),str(int(y)),'click',str(button))
    elif kind == 'type':
        text, = args
        if not re.fullmatch(r'[ -~]{1,256}',text):
            raise ValueError('Use up to 256 printable ASCII characters')
        tool('type','--delay','1','--',text)
    elif kind == 'key':
        key,=args
        if len(key)==1: tool('type','--',key)
        elif key in ('Return','BackSpace','Escape','Tab','Left','Right','Up','Down','Home','End','Prior','Next','Delete') or re.fullmatch(r'ctrl\+[a-z]|F(?:[1-9]|1[0-2])',key):
            tool('key',key)
    elif kind == 'frame':
        # Xvfb's XWD ends with tightly packed BGRX rows on x86-64.
        with (screen/'Xvfb_screen0').open('rb') as f:
            f.seek(-680*420*4,2)
            frame=f.read()
        if frame==last: return
        last=frame
        return base64.b64encode(zlib.compress(frame,2)).decode()
