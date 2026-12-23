"""Second serial port. Run with the same uid as the interactive shell."""
import sys,json,base64,subprocess,termios
from pathlib import Path
home = Path.cwd()
def path(name):
    p = home/name
    if not p.resolve().is_relative_to(home) or p.is_symlink() or p == home:
        raise ValueError("Use a regular file under home")
    return p

previous=None
def dispatch(action, data):
    global previous
    if action=='size':
        with open('/dev/ttyS0','wb') as tty:
            termios.tcsetwinsize(tty,data)
    if action in ('save','poll'):
        result={}
        size=0
        for p in home.rglob('*'):
            if p.is_symlink() or not p.is_file(): continue
            size+=p.stat().st_size
            if size>1024*1024: raise ValueError("Home exceeds 1 MiB. Remove large files to resume saving.")
            result[str(p.relative_to(home))]=[base64.b64encode(p.read_bytes()).decode(),p.stat().st_mode&511]
        if action=="poll" and previous==result: return None
        previous=result
        return result
    if action=='restore':
        for name,(content,mode) in data.items():
            p=path(name)
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_bytes(base64.b64decode(content))
            p.chmod(mode&511)
    if action=='write':
        p=path(data[0])
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(data[1])
    if action=='delete': path(data).unlink()
    if action=='test':
        proc=subprocess.run(['/bin/sh','-c',data],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=20)
        return [proc.returncode,proc.stdout[:1500].decode(errors='replace')]

print('READY')
for line in sys.stdin:
    try:
        key,action,data=json.loads(line)
        print(json.dumps([key,None,dispatch(action,data)],separators=(',',':')))
    except Exception as exc:
        print(json.dumps([locals().get('key',0),str(exc)]))
