"""Second serial port. Run with the same uid as the interactive shell."""
import os,shutil,sys,json,base64,subprocess,termios,re
from pathlib import Path
home = Path.cwd()
def path(name):
    p = home/name
    if not p.resolve().is_relative_to(home) or p.is_symlink() or p == home:
        raise ValueError("Use a regular file under home")
    return p

previous={}
transfer=None
chunks=None
limit=4*1048576
def dispatch(action, data):
    global previous,limit,transfer,chunks
    if action=='monitor':
        mem={row.split(':')[0]:int(row.split()[1])//1024 for row in Path('/proc/meminfo').read_text().splitlines()}
        disk=shutil.disk_usage('/mnt/drive') if os.path.ismount('/mnt/drive') else None
        return dict(total=mem['MemTotal'],free=mem['MemAvailable'],load=os.getloadavg()[0],
                    kernel=os.uname().release,uptime=int(float(Path('/proc/uptime').read_text().split()[0])),
                    processes=sum(p.name.isdigit() for p in Path('/proc').iterdir()),
                    disk=[disk.used,disk.total] if disk else None)
    if action=='drive':
        root=Path('/mnt/drive')
        if not os.path.ismount(root): raise ValueError('No mounted drive. Check Settings and reboot.')
        op,name=data
        if not isinstance(name,str) or name.startswith('/') or '..' in Path(name).parts:
            raise ValueError('Choose a path on this drive')
        target=root/name
        if not target.resolve().is_relative_to(root) or target.is_symlink():
            raise ValueError('Choose a regular path')
        if op=='list':
            return [[p.name,p.is_dir(),p.stat().st_size] for p in sorted(target.iterdir(),key=lambda p:(not p.is_dir(),p.name.lower()))][:300]
        if op not in ('archive','retrieve'): raise ValueError('Unknown drive operation')
        source,dest=(path(name),target) if op=='archive' else (target,path(name))
        if not source.is_file(): raise ValueError('Select a regular file')
        if op=='retrieve' and source.stat().st_size+sum(f.stat().st_size for f in home.rglob('*') if f.is_file())>limit:
            raise ValueError('Not enough space in home')
        dest.parent.mkdir(parents=True,exist_ok=True)
        with source.open('rb') as src,dest.open('xb') as out:
            try:
                shutil.copyfileobj(src,out)
                out.flush()
                os.fsync(out.fileno())
            except Exception:
                dest.unlink(missing_ok=True)
                raise
        return name
    if action=='limit':
        if data not in (1,4,8,16): raise ValueError('Unknown home limit')
        limit=data*1048576
    if action=='display':
        import display
        return display.handle(data)
    if action in ('search','commands'):
        if not re.fullmatch(r'[a-z0-9][a-z0-9.+_-]{0,75}',data): raise ValueError("Use an Alpine package name")
        args=['apk','search','-v','*'+data+'*'] if action=='search' else ['apk','info','-L',data]
        proc=subprocess.run(args,capture_output=True,text=True,timeout=55)
        if proc.returncode: raise ValueError(proc.stderr[-300:])
        lines=proc.stdout.splitlines()
        if action=='search': return sorted(lines,key=lambda s:not s.startswith(data+'-'))[:30]
        return sorted({p.rsplit('/',1)[1] for p in lines if p.lstrip('/').startswith('usr/bin/') and Path('/'+p).is_file()})[:60]
    if action=='packagePart':
        target=Path('/run/orbit-upload')
        if not target.exists(): raise ValueError('Rebuild the Orbit Linux server to enable imports')
        offset,part=data
        content=base64.b64decode(part,validate=True)
        if type(offset)!=int or offset<0 or len(content)>24576 or offset+len(content)>4194304:
            raise ValueError('Invalid package chunk')
        if offset and target.stat().st_size!=offset: raise ValueError('Restart the interrupted import')
        with target.open('ab' if offset else 'wb') as f: f.write(content)
        return offset+len(content)
    if action=='package':
        import time
        op,app=data
        if op not in ('add','del','refresh','upgrade','import') or not re.fullmatch(r'[a-z0-9][a-z0-9.+_-]{0,75}',app): raise ValueError('Invalid package')
        if not Path('/run/packages').is_fifo(): raise ValueError('Enable server networking and reboot first')
        result=Path('/run/results/status')
        before=result.stat().st_ino if result.exists() else None
        with open('/run/packages','w') as f: print(op,app,file=f)
        for _ in range(4200):
            if result.exists() and result.stat().st_ino!=before:
                return [int(result.read_text()),Path('/run/package-log').read_text()[-900:]]
            time.sleep(.1)
        raise ValueError('Package operation timed out')

    if action=='size':
        with open('/dev/ttyS0','wb') as tty:
            termios.tcsetwinsize(tty,data)
    if action in ('sync','baseline'):
        result={}
        size=0
        for p in home.rglob('*'):
            if p.is_symlink() or not p.is_file(): continue
            stat=p.stat()
            size+=stat.st_size
            if size>limit: raise ValueError("Home exceeds selected limit. Remove large files to resume saving.")
            result[str(p.relative_to(home))]=(stat.st_ino,stat.st_mtime_ns,stat.st_ctime_ns,stat.st_size,stat.st_mode&511)
        if action=='baseline':
            previous=result
            return
        transfer=result
        def parts():
            for name,stamp in result.items():
                if previous.get(name)==stamp: continue
                with path(name).open("rb") as f:
                    offset=0
                    while True:
                        buf=f.read(24576)
                        if not buf and offset: break
                        yield [name,stamp[-1],offset,base64.b64encode(buf).decode()]
                        offset+=len(buf)
                        if len(buf)<24576: break
        chunks=parts()
        return [list(previous.keys()-result.keys()),next(chunks,None)]
    if action=='next': return next(chunks,None)
    if action=='commit':
        previous=transfer
        transfer=chunks=None
    if action=='resume':
        name,mode,offset,encoded,end=data
        target=path(name)
        target.parent.mkdir(parents=True,exist_ok=True)
        stage=Path('/tmp/orbit-restore')
        if offset and (not stage.exists() or stage.stat().st_size!=offset): return 0
        with stage.open('ab' if offset else 'wb') as f:
            f.write(base64.b64decode(encoded,validate=True))
            pos=f.tell()
        if end:
            stage.chmod(mode&511)
            stage.replace(target)
        return pos
    if action=='import':
        created=[]
        try:
            for name,(content,_) in data.items():
                p=path(name)
                p.parent.mkdir(parents=True,exist_ok=True)
                with p.open("xb") as f:
                    created.append(p)
                    f.write(base64.b64decode(content,validate=True))
        except Exception:
            for p in created: p.unlink(missing_ok=True)
            raise
    if action=='restore':
        for name,(content,mode) in data.items():
            p=path(name)
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_bytes(base64.b64decode(content))
            p.chmod(mode&511)
    if action=='rename':
        source,dest=map(path,data)
        if dest.exists(): raise ValueError("That destination exists")
        dest.parent.mkdir(parents=True,exist_ok=True)
        source.rename(dest)
    if action=='run':
        p=path(data)
        if p.suffix not in ('.sh','.py'): raise ValueError('Save a .py or .sh program first')
        proc=subprocess.run(['python3' if p.suffix=='.py' else 'sh',str(p)],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=20)
        return [proc.returncode,proc.stdout[:4000].decode(errors='replace')]
    if action=='write':
        p=path(data[0])
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(data[1])
    if action=='delete': path(data).unlink()
    if action=='test':
        proc=subprocess.run(['/bin/sh','-c',data],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=45)
        return [proc.returncode,proc.stdout[:1500].decode(errors='replace')]

print('READY')
for line in sys.stdin:
    try:
        key,action,data=json.loads(line)
        print(json.dumps([key,None,dispatch(action,data)],separators=(',',':')))
    except Exception as exc:
        print(json.dumps([locals().get('key',0),str(exc)]))
