import {extend} from "./challenges.js";
export const tracks = [
  "Command line",
  "Operating systems",
  "Processes",
  "Memory",
  "Filesystems",
  "Networking",
  "Build a shell",
  "Build a Redis subset",
  "Build a gRPC-style RPC",
  "Build a mini editor",
  "Web development",
  "Python",
];
export const lessons = [];
function add(title, explanation, task, example, solution, checks) {
  const day = lessons.length + 1,
    course =
      tracks[
        day <= 30 ? Math.floor((day - 1) / 5) : 6 + Math.floor((day - 31) / 10)
      ];
  const filename = "day" + day + (checks ? ".py" : ".sh");
  const starter = checks
    ? solution.slice(0, solution.indexOf(":") + 1) + "\n    pass\n"
    : "";
  const test = checks
    ? "python3 - <<'PY'\nfrom day" +
      day +
      " import *\n" +
      checks
        .split(";;")
        .map((c) => "assert " + c + ", " + JSON.stringify(c))
        .join("\n") +
      "\nPY"
    : "set -e\nexpected=$(" +
      solution +
      ")\nactual=$(sh " +
      filename +
      ')\n[ "$actual" = "$expected" ] || { printf "Expected <%s> but got <%s>\\n" "$expected" "$actual"; exit 1; }';
  lessons.push({
    day,
    course,
    title,
    explanation,
    task,
    example,
    solution,
    filename,
    starter,
    test,
  });
}
const lectures = `Your first output~A shell starts programs and connects their input and output. A quoted phrase travels as one argument. Standard output is the stream our checker reads.~Print hello, orbit in lowercase with the comma.~echo "two words"~echo "hello, orbit"
Find your location~Each process has a working directory. Relative names start there and an absolute path starts at the root slash.~Show the absolute path of the starting directory.~cd /tmp && pwd~pwd
Read a variable~The shell expands a dollar sign followed by a name before launching a command. Double quotes preserve spaces in its value.~Print the home directory using HOME.~echo "$PATH"~echo "$HOME"
Connect programs~A pipe carries bytes from one process to another. tr maps characters in one set to corresponding characters in another.~Pipe orbit through tr to produce uppercase ORBIT.~echo red | tr a-z A-Z~echo orbit | tr a-z A-Z
Filter a stream~grep keeps lines matching a pattern. A caret anchors a pattern to the beginning of each line.~Print only lines starting with NAME= from /etc/os-release.~grep '^ID=' /etc/os-release~grep '^NAME=' /etc/os-release
Identify the kernel~The kernel arbitrates hardware access. A distribution packages it with user programs. uname asks the kernel about itself.~Print the kernel release alone.~uname -s~uname -r
Discover the CPU~The guest sees the instruction set provided by the emulator. Executables must target a compatible machine architecture.~Show the guest machine name with uname.~uname -a~uname -m
Read the distribution~User space supplies tools and libraries. The release file describes this collection separately from the kernel version.~Print the full PRETTY_NAME line in /etc/os-release.~grep '^VERSION=' /etc/os-release~grep '^PRETTY_NAME=' /etc/os-release
Check privilege~Linux uses numeric user IDs to check access. Zero represents the privileged root account and regular sessions run with other IDs.~Print your numeric user ID alone.~id -g~id -u
Name the machine~The kernel maintains a host name in its UTS namespace. The proc filesystem exposes this value as a readable file.~Read the host name from /proc/sys/kernel/hostname.~cat /proc/sys/kernel/ostype~cat /proc/sys/kernel/hostname
Meet PID one~The first process starts other services and adopts orphaned children. Each process has a numbered directory in proc.~Print PID 1’s command name from comm.~cat /proc/self/comm~cat /proc/1/comm
Read process metadata~A process status file reports labeled fields. Matching a field name avoids depending on its line number.~Print the entire PPid line from PID 1 status.~grep '^Name:' /proc/1/status~grep '^PPid:' /proc/1/status
Inspect descriptors~Small integers name open streams. Descriptor 1 is standard output. Proc represents descriptors with symbolic links.~Print the target of your own process descriptor 0.~readlink /proc/self/exe~readlink /proc/self/fd/0
Wait for a child~An ampersand launches a background job. The shell remembers its PID in $! and wait returns the child status.~Start true in the background, wait for it and print its numeric status.~false; echo $?~true & wait $!; echo $?
Branch on failure~A zero exit code means success. The right side of a double vertical bar runs only if the left side fails.~Check for /no-such-orbit with test and print missing on failure.~test -d /proc && echo found~test -e /no-such-orbit || echo missing
Measure RAM~RAM stands for random access memory. It holds code and data while programs run. Its contents normally disappear when power is lost. Linux reports usable physical memory after reserves. MemTotal includes units, so keep the entire record when comparing systems.~Print the MemTotal line in /proc/meminfo.~grep '^Cached:' /proc/meminfo~grep '^MemTotal:' /proc/meminfo
Extract a number~awk splits records into fields. Its first field is $1 and single quotes keep the shell from consuming that syntax.~Show only the numeric MemTotal in KiB.~awk '/^Cached:/{print $2}' /proc/meminfo~awk '/^MemTotal:/{print $2}' /proc/meminfo
Convert memory units~A mebibyte contains 1024 kibibytes. Integer truncation reports how many whole blocks fit.~Print whole MiB of MemTotal using awk and int.~awk 'BEGIN{print int(3000/1024)}'~awk '/^MemTotal:/{print int($2/1024)}' /proc/meminfo
Inspect swap~Swap provides backing storage for displaced pages. A total of zero indicates there is no swap space configured.~Print the SwapTotal record including units.~head -n 1 /proc/meminfo~grep '^SwapTotal:' /proc/meminfo
Count exact bytes~Streams may contain zero bytes. dd reads fixed size blocks and wc can count bytes without interpreting them as text.~Read two 512-byte blocks from /dev/zero and print the byte count. Silence dd diagnostics.~dd if=/dev/zero bs=4 count=1 2>/dev/null | wc -c~dd if=/dev/zero bs=512 count=2 2>/dev/null | wc -c
Enumerate mounts~A mount associates a filesystem with a path. Field two in proc mounts is the path and field three identifies the driver.~Print the filesystem type mounted on /proc.~awk '$2=="/sys"{print $3}' /proc/mounts~awk '$2=="/proc"{print $3}' /proc/mounts
Create a scratch file~Redirection opens a file before a command runs. mktemp reserves a unique name so repeated runs do not collide.~Write the word mint to a temporary file, display it and remove the file.~f=$(mktemp); echo "$f"; rm "$f"~f=$(mktemp); echo mint > "$f"; cat "$f"; rm "$f"
Append safely~A single greater-than truncates an existing file. Doubling the operator appends bytes at its end.~Use a temporary file to print red and blue on separate lines in that order, then clean up.~echo blue >> "$f"~f=$(mktemp); echo red > "$f"; echo blue >> "$f"; cat "$f"; rm "$f"
Resolve links~A symbolic link stores a path. Following each component reveals the actual executable behind a friendly command name.~Resolve /bin/sh to its canonical absolute path.~readlink -f /bin/ls~readlink -f /bin/sh
Examine permissions~Mode digits add read 4, write 2 and execute 1 for owner, group and others. stat formats inode metadata.~Print just the numeric permission digits for /etc/passwd.~stat -c %a /tmp~stat -c %a /etc/passwd
Find loopback~Loopback keeps traffic inside the same network namespace. Linux names this interface lo even when no external adapter exists.~Read the interface index from /sys/class/net/lo/ifindex.~cat /sys/class/net/lo/type~cat /sys/class/net/lo/ifindex
Packet limits~An MTU describes the maximum transmission unit on a link. Local delivery can use larger packets than many physical networks.~Print the loopback MTU from sysfs.~ls /sys/class/net/lo/~cat /sys/class/net/lo/mtu
Local addresses~IPv4 loopback uses the 127 network. A prefix length after a slash gives the number of network bits.~Print the IPv4 address with prefix for lo using ip and awk.~ip -4 addr show lo~ip -4 addr show lo | awk '/inet /{print $2}'
Resolve a local name~The hosts table maps addresses to names without contacting DNS. The first field contains the address.~Print the first IPv4 address for localhost from /etc/hosts.~head /etc/hosts~awk '$2=="localhost" && index($1,"127")==1{print $1;exit}' /etc/hosts
Inspect TCP~TCP keeps state for each connection. Proc exposes a table even when there are no connections. Its header names the available fields.~Print only the header line of /proc/net/tcp.~head -n 1 /proc/net/udp~head -n 1 /proc/net/tcp`;
for (const row of lectures.split("\n")) add(...row.split("~"));

// Each row describes a callable contract, implementation and executable examples.
const projects = String.raw`Tokenize a line~words(line)~import shlex; return shlex.split(line)~A shell must preserve quoted spaces before it routes arguments. Split with shlex so a quoted phrase stays together.~words('say "red fox"')==['say','red fox'];;words('  ')==[]
Separate the command~parse(tokens)~return (tokens[0],tokens[1:]) if tokens else ('',[])~The first token selects a program and the tail carries its arguments. Return a pair with an empty name for a blank line.~parse(['ls','-a'])==('ls',['-a']);;parse([])==('',[])
Implement echo~echo(args)~return ' '.join(args)~Builtins run in the shell process. Join arguments with exactly one space and leave the final newline to the caller.~echo(['hi','there'])=='hi there';;echo([])==''
Expand variables~expand(args,env)~return [env.get(a[1:],'') if a.startswith('$') else a for a in args]~Environment variables are inherited strings. Replace whole dollar-prefixed tokens using the supplied dictionary and default missing names to empty text.~expand(['$A','z'],{'A':'42'})==['42','z'];;expand(['$B'],{})==['']
Track directories~change(path)~import os; os.chdir(path); return os.getcwd()~A child cannot change its parent’s working directory. Call os.chdir in the shell itself and return the resulting absolute location.~change('/tmp')=='/tmp';;__import__('os').getcwd()=='/tmp'
Find executables~locate(name)~import shutil; return shutil.which(name)~PATH is an ordered search list. Use shutil.which to find a runnable path or return None on failure.~locate('sh').endswith('/sh');;locate('absent-orbit') is None
Launch a program~launch(argv,text)~import subprocess; p=subprocess.run(argv,input=text,capture_output=True,text=True); return p.returncode,p.stdout~A subprocess has a status and an output stream. Run an argument list directly with text input and capture both status and stdout as a pair.~launch(['cat'],'tea')==(0,'tea');;launch(['false'],'')==(1,'')
Chain filters~pipe(stages,text)~from day37 import launch\n    for stage in stages:\n        status,text=launch(stage,text)\n        if status: break\n    return text~Connect each stage to the last result with day37.launch. Buffer each output in memory and stop on failure. Return the final text.~pipe([['cat'],['tr','a-z','A-Z']],'hi')=='HI';;pipe([],'ok')=='ok'
Redirect output~redirect(name,text,append)~from pathlib import Path\n    with Path(name).open('a' if append else 'w') as f: f.write(text)~Opening in append mode preserves earlier writes. Save text at the given name in append or replace mode and close the handle.~redirect('/tmp/out','a',False) is None;;redirect('/tmp/out','b',True) is None and open('/tmp/out').read()=='ab'
Run your shell~shell(line)~from day31 import words\n    from day32 import parse\n    from day33 import echo\n    from day34 import expand\n    from day35 import change\n    from day38 import pipe\n    import os\n    stages=[expand(words(s),os.environ) for s in line.split('|')]\n    cmd,args=parse(stages[0])\n    if len(stages)==1 and cmd=='cd': return change(args[0])\n    if len(stages)==1 and cmd=='echo': return echo(args)+'\\n'\n    return pipe(stages,'') if cmd else ''\n\nif __name__=='__main__':\n    while (line:=input('orbit> '))!='exit': print(shell(line),end='')~Build a REPL with days 31–38. Dispatch cd and echo locally, run literal pipe-separated stages, expand variables and exit on exit. Start with python3 day40.py. Quoted pipes are outside this grammar.~shell('echo red | tr a-z A-Z')=='RED\\n';;shell('echo $HOME')=='/home/student\\n';;shell('cd /tmp')=='/tmp'
Store a key~put(db,key,value)~db[key]=value; return 'OK'~A Redis-style SET overwrites one key without changing its neighbors. Mutate a dictionary and acknowledge the operation.~put(d:={},'x','9')=='OK' and d['x']=='9';;put(d,'x','2')=='OK' and d['x']=='2'
Read a key~get(db,key)~return db.get(key)~Absence differs from an empty string. Return None for missing keys and preserve stored empty values.~get({},'a') is None;;get({'a':''},'a')==''
Delete keys~drop(db,keys)~return sum(db.pop(k,None) is not None for k in keys)~DEL reports the count actually removed. Count repeated names once by popping each stored string as you go.~drop(d:={'x':'a'},['x','x'])==1 and not d;;drop({},['y'])==0
Increment a counter~incr(db,key)~n=int(db.get(key,0))+1; db[key]=str(n); return n~Counters store decimal strings. Parse a missing value as zero, increment, save a string and return an integer.~incr(d:={},'a')==1 and d['a']=='1';;incr({'a':'-2'},'a')==-1
Record expiry~deadline(now,ttl)~return now+ttl if ttl is not None else None~Absolute deadlines avoid decrementing every key on every tick. Convert a TTL in seconds to a deadline and preserve None.~deadline(8,2)==10;;deadline(4,None) is None
Evict stale keys~expire(db,times,now)~for k,t in list(times.items()):\n        if t is not None and t<=now: db.pop(k,None); del times[k]~Expiry includes the exact deadline. Walk a copy of the expiry entries and remove expired keys from both maps.~expire(d:={'a':'1','b':'2'},t:={'a':3,'b':5},3) is None and d=={'b':'2'} and t=={'b':5}
Encode bulk strings~bulk(s)~return b'$-1\\r\\n' if s is None else ('$%d\\r\\n'%len(s.encode())).encode()+s.encode()+b'\\r\\n'~RESP counts encoded bytes. Emit a dollar sign, decimal byte length, CRLF, payload and CRLF. Null uses length minus one with no payload.~bulk('é')==b'$2\\r\\n\\xc3\\xa9\\r\\n';;bulk(None)==b'$-1\\r\\n'
Parse inline commands~command(line)~op,*args=line.split(); return op.upper(),args~Only command names are case-insensitive. Split a nonempty inline command and preserve key and value case.~command('set A hi')==('SET',['A','hi']);;command('Get a')==('GET',['a'])
Snapshot the database~snapshot(db)~import json; return json.dumps(db,sort_keys=True)~A deterministic checkpoint makes changes easy to review. Serialize JSON with sorted keys and standard separators.~snapshot({'b':'1','a':'2'})=='{"a": "2", "b": "1"}';;snapshot({})=='{}'
Dispatch a request~serve(db,line)~from day48 import command\n    from day41 import put\n    from day42 import get\n    from day43 import drop\n    from day44 import incr\n    from day47 import bulk\n    op,args=command(line)\n    if op=='GET': return bulk(get(db,*args))\n    if op=='SET': return b'+OK\\r\\n' if put(db,*args) else b''\n    return (':%d\\r\\n'%(incr(db,*args) if op=='INCR' else drop(db,args))).encode()~Combine the inline parser with SET, GET, INCR and DEL. Return RESP bytes with plus for OK and colon for integers. This subset accepts valid inline requests only.~serve(d:={},'SET x 1')==b'+OK\\r\\n';;serve(d,'INCR x')==b':2\\r\\n';;serve(d,'GET x')==b'$1\\r\\n2\\r\\n';;serve(d,'DEL x')==b':1\\r\\n'
Define a request~request(method,arg)~return {'method':method,'arg':arg}~An RPC contract names an operation and its input. Represent a unary request with method and arg fields.~request('Hi',4)=={'method':'Hi','arg':4};;request('A',None)['arg'] is None
Serialize messages~encode(obj)~import json; return json.dumps(obj,separators=(',',':')).encode()~A wire format converts structured values to bytes. Use compact JSON without spaces for this exercise.~encode({'a':2})==b'{"a":2}';;encode([])==b'[]'
Read a payload~decode(data)~import json; return json.loads(data)~The receiver reverses serialization before dispatch. Decode JSON bytes with json.loads and keep numeric types.~decode(b'[1]')==[1];;decode(b'null') is None
Prefix a length~length(n)~return n.to_bytes(4,'big')~Network byte order places the most significant byte first. Encode an unsigned size in four bytes.~length(258)==bytes([0,0,1,2]);;length(0)==bytes(4)
Frame a message~frame(data)~from day54 import length; return bytes(1)+length(len(data))+data~A gRPC-style envelope starts with a zero compression byte and a four-byte size. Prefix the payload using day54.~frame(b'x')==bytes([0,0,0,0,1])+b'x';;frame(b'')==bytes(5)
Handle partial reads~unframe(buf)~if len(buf)<5: return None\n    n=int.from_bytes(buf[1:5],'big')\n    return (buf[5:5+n],buf[5+n:]) if len(buf)>=5+n else None~TCP may split a frame or combine two. Return None until a complete frame arrives, then return payload and leftover bytes.~unframe(b'x') is None;;unframe(bytes([0,0,0,0,2])+b'abc')==(b'ab',b'c');;unframe(bytes([0,0,0,0,1])) is None
Register a method~register(table,name,fn)~table[name]=fn~A registry separates method names from implementations. Store a callable without invoking it.~register(t:={},'len',len) is None and t['len']('abc')==3
Route the call~route(table,msg)~fn=table.get(msg['method']); return {'ok':fn(msg['arg'])} if fn else {'error':'unknown'}~Look up the method, invoke it with one argument and wrap its result in ok. Unknown methods return an error object.~route({'n':len},{'method':'n','arg':'hi'})=={'ok':2};;route({},{'method':'n'})=={'error':'unknown'}
Build the handler~handle(table,wire)~from day56 import unframe; from day53 import decode; from day58 import route; from day52 import encode; from day55 import frame; return frame(encode(route(table,decode(unframe(wire)[0]))))~Turn one complete frame into a framed response. Decode, route and encode using the preceding modules.~handle({},bytes([0,0,0,0,14])+b'{"method":"x"}')==bytes([0,0,0,0,19])+b'{"error":"unknown"}'
Round trip~call(table,name,arg)~from day51 import request; from day52 import encode; from day55 import frame; from day59 import handle; from day56 import unframe; from day53 import decode; return decode(unframe(handle(table,frame(encode(request(name,arg)))))[0])~Connect client and handler in memory. Frame the request and decode the returned envelope. This model omits HTTP/2 and protobuf.~call({'Size':len},'Size',[1,2])=={'ok':2};;call({},'X',0)=={'error':'unknown'}
`;

const more = String.raw`Clamp the cursor~clamp(s,i)~return max(0,min(len(s),i))~A cursor sits between characters. Keep its offset between zero and the length, including both endpoints.~clamp('abc',9)==3;;clamp('x',-1)==0
Insert text~insert(s,i,t)~return s[:i]+t+s[i:],i+len(t)~Preserve both sides of the cursor using slices and advance by the inserted length. Return text and cursor.~insert('ac',1,'b')==('abc',2);;insert('',0,'hi')==('hi',2)
Backspace~back(s,i)~return (s[:i-1]+s[i:],i-1) if i else (s,0)~Remove the character immediately before the cursor. At offset zero leave both values unchanged.~back('abc',2)==('ac',1);;back('a',0)==('a',0)
Find text~find(s,i,q)~return s.find(q,i)~Search forward starting at the cursor. Return the absolute match index or minus one if absent.~find('haha',1,'ha')==2;;find('abc',0,'z')==-1
Map a line~position(s,i)~a=s[:i].split('\\n'); return len(a)-1,len(a[-1])~Line breaks reset the column. Split the prefix on newline and return zero-based row and column.~position('a\\nbc',3)==(1,1);;position('',0)==(0,0)
Highlight a selection~select(s,a,b)~return s[min(a,b):max(a,b)]~Dragging backward reverses endpoints. Sort them before slicing and exclude the upper bound.~select('abcd',3,1)=='bc';;select('a',1,1)==''
Replace a range~replace(s,a,b,t)~return s[:min(a,b)]+t+s[max(a,b):]~Replace a selection in either direction by joining the outer slices with new text.~replace('abc',2,1,'!')=='a!c';;replace('a',0,0,'x')=='xa'
Undo an edit~undo(stack,current)~return stack.pop() if stack else current~An undo stack stores previous immutable states. Pop the latest or retain the current state if empty.~undo(h:=['x','y'],'z')=='y' and h==['x'];;undo([],'b')=='b'
Render a cursor~draw(s,i)~return s[:i]+'|'+s[i:]~Rendering should leave the stored text untouched. Insert a vertical bar into the display copy only.~draw('ab',1)=='a|b';;draw('',0)=='|'
Drive the editor~edit(keys)~from day61 import clamp\n    from day62 import insert\n    from day63 import back\n    from day69 import draw\n    s,i='',0\n    for key in keys:\n        if key=='LEFT': i=clamp(s,i-1)\n        elif key=='BACK': s,i=back(s,i)\n        else: s,i=insert(s,i,key)\n    return draw(s,i)\n\nif __name__=='__main__':\n    keys=[]\n    while (k:=input('key> '))!='QUIT': keys.append(k); print(edit(keys))~Use the earlier primitives to process text, LEFT and BACK from an empty document. Render the final cursor and add a QUIT loop for terminal use.~edit(['ac','LEFT','b'])=='ab|c';;edit(['ab','BACK'])=='a|'
Escape text~safe(s)~import html; return html.escape(s)~Angle brackets in a title could become markup. Convert special characters to entities with html.escape.~safe('<b>&')=='&lt;b&gt;&amp;';;safe('hi')=='hi'
Create a heading~heading(s)~from day71 import safe; return '<h1>'+safe(s)+'</h1>'~An h1 names a page. Wrap escaped text from day71 in matching heading tags.~heading('A&B')=='<h1>A&amp;B</h1>';;heading('')=='<h1></h1>'
Build a list~items(names)~from day71 import safe; return '<ul>'+''.join('<li>'+safe(n)+'</li>' for n in names)+'</ul>'~A semantic list groups repeated values. Escape each value and wrap its li inside one ul.~items(['a','<'])=='<ul><li>a</li><li>&lt;</li></ul>';;items([])=='<ul></ul>'
Style the page~style(width)~return 'main{max-width:%dch;margin:auto}'%width~The ch unit scales with character width. Center main with auto margins and set its maximum width in ch.~style(60)=='main{max-width:60ch;margin:auto}';;style(32).startswith('main{max-width:32ch')
Assemble HTML~page(title,names)~from day72 import heading; from day73 import items; from day74 import style; return '<!doctype html><style>'+style(60)+'</style><main>'+heading(title)+items(names)+'</main>'~Combine a doctype, embedded style at 60ch, and a main element containing the heading and list.~page('Hi',[]).startswith('<!doctype html><style>main{max-width:60ch');;'<main><h1>Hi</h1><ul></ul></main>' in page('Hi',[])
Parse a request~split(line)~m,path,v=line.split(); return m,path~The HTTP request line separates method, target and version with spaces. Keep only the first two fields.~split('GET / HTTP/1.1')==('GET','/');;split('POST /x HTTP/1.0')==('POST','/x')
Extract a query~name(url)~from urllib.parse import urlsplit,parse_qs; return parse_qs(urlsplit(url).query).get('name',['Guest'])[0]~Query strings contain encoded values. Use urllib.parse to decode the first name parameter and default to Guest.~name('/?name=A+B')=='A B';;name('/')=='Guest'
Route a page~route(path)~from day75 import page; from day77 import name; return (200,page(name(path),[])) if path.split('?')[0]=='/' else (404,'Missing')~Match the path before the question mark. Return status and HTML for the root or a 404 pair for other paths.~route('/x')==(404,'Missing');;'<h1>Jo</h1>' in route('/?name=Jo')[1]
Send a response~response(code,body)~b=body.encode(); reason='OK' if code==200 else 'Not Found'; return f'HTTP/1.1 {code} {reason}\\r\\nContent-Length: {len(b)}\\r\\n\\r\\n'.encode()+b~Build HTTP/1.1 bytes for 200 or 404. Count encoded bytes and separate Content-Length from the body with two CRLFs.~response(200,'é')==b'HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\n\\xc3\\xa9';;response(404,'').startswith(b'HTTP/1.1 404 Not Found')
Handle a GET~handle(line)~from day76 import split; from day78 import route; from day79 import response; return response(*route(split(line)[1]))~Wire the request parser to your router and response encoder for valid GET lines. Verify user text is escaped all the way through.~b'<h1>&lt;</h1>' in handle('GET /?name=%3C HTTP/1.1');;handle('GET /bad HTTP/1.1').endswith(b'Missing')
Normalize log lines~clean(s)~return s.strip().lower()~Mixed case and surrounding spaces fragment counts. Normalize with strip followed by lower.~clean(' WARN ' )=='warn';;clean('OK')=='ok'
Split a record~record(s)~return tuple(s.split(':',1))~A colon separates level and message. Split only once to preserve times inside messages and return a tuple.~record('info:12:30')==('info','12:30');;record('x:')==('x','')
Keep valid rows~valid(rows)~return [r for r in rows if ':' in r]~Filtering before parsing prevents malformed records from breaking a batch. Keep rows containing a colon in order.~valid(['bad','x:a'])==['x:a'];;valid([])==[]
Count levels~count(levels)~from collections import Counter; return dict(Counter(levels))~A frequency table maps levels to occurrence counts. Accumulate with a dictionary or Counter.~count(['a','a','b'])=={'a':2,'b':1};;count([])=={}
Rank results~rank(d)~return sorted(d,key=lambda k:(-d[k],k))~Sorting by a pair resolves ties consistently. Return keys by descending count then ascending name.~rank({'z':2,'b':1,'a':1})==['z','a','b'];;rank({})==[]
Choose a threshold~above(d,n)~return {k:v for k,v in d.items() if v>=n}~A dictionary comprehension can preserve only significant counts. Include the threshold itself.~above({'a':2,'b':3},3)=={'b':3};;above({},1)=={}
Format a row~row(key,n)~return f'{key} {n:03d}'~Fixed-width columns make reports scannable. Follow the key with one space and a zero-padded three-digit decimal number.~row('ok',7)=='ok 007';;row('a',120)=='a 120'
Read a log~read(path)~from pathlib import Path; return Path(path).read_text().splitlines()~Text files include line separators. Read with pathlib and split into lines without retaining newline bytes.~read('/etc/hostname')==['orbit'];;read('/dev/null')==[]
Build the report~report(rows)~from day81 import clean; from day82 import record; from day83 import valid; from day84 import count; from day85 import rank; from day87 import row; d=count(clean(record(r)[0]) for r in valid(rows)); return '\\n'.join(row(k,d[k]) for k in rank(d))~Combine validation, parsing, normalization and ranking. Join formatted counts with newlines and omit the trailing newline.~report(['Warn:a','warn:b','bad','ok:c'])=='warn 002\\nok 001';;report([])==''
Ship a Python CLI~main(path)~from day88 import read; from day89 import report; return report(read(path))\n\nif __name__=='__main__':\n    import sys\n    print(main(sys.argv[1]))~Read a file path through sys.argv and print the report from day89. Keep main callable for testing. Try python3 day90.py /etc/passwd on real colon-delimited data.~main('/dev/null')=='';;'root 001' in main('/etc/passwd')`;
for (const row of (projects.trim() + "\n" + more).split("\n")) {
  const [title, sig, body, explanation, tests] = row.split("~");
  const checks = tests.replaceAll("\\\\", "\\");
  const solution =
    "def " +
    sig +
    ":\n    " +
    body.replace(/\\\\|\\n/g, (m) => (m === "\\n" ? "\n" : "\\"));
  add(
    title,
    explanation,
    "Implement " + sig + ". Match these checks in order.",
    checks.split(";;").join("\n"),
    solution,
    checks,
  );
}

extend(lessons);
export const reading = [
  [
    "Streams and arguments",
    "The prompt belongs to ash. It parses a line, expands variables, then searches PATH for an executable unless a builtin handles the command. Try type cd and type cat. A program inherits three streams numbered 0, 1 and 2 for input, output and diagnostics. A pipe connects only standard output by default.",
    "In the editor save just your commands without the prompt. Run a saved file with sh day1.sh. Compare the output with the task, including spaces.",
  ],
  [
    "A boundary around hardware",
    "An application cannot schedule itself on the CPU. It asks Linux for resources through system calls. Reading a file, allocating more memory and starting a process all cross this boundary. Here v86 supplies the machine, Linux controls it and Alpine supplies tools like ash. Compare uname -r with cat /etc/os-release to see the two version numbers.",
    "Try each command in Terminal before saving your script. Use the whole record when the task asks for a line.",
  ],
  [
    "From program to process",
    "The executable on disk describes instructions. Running it creates a process with registers, memory mappings, descriptors and a PID. A waiting parent can collect a child’s exit status after it finishes. Try sleep 10 & followed by ps. Repeat ps after ten seconds to find which entry disappeared.",
    "Use the exact PID or the self alias requested. A new invocation can have a different PID.",
  ],
  [
    "Addresses and pages",
    "Each process works with virtual addresses. Page tables map those addresses to physical frames. The kernel can share frames between processes and reclaim cached data under pressure. Compare MemFree with MemAvailable in /proc/meminfo. The second estimates what new work could use after reclamation.",
    "MemTotal is stable across one boot. Values such as MemFree change while commands run.",
  ],
  [
    "Names, inodes and mounts",
    "Linux resolves a pathname one component at a time. A directory associates a name with an inode, which holds metadata and identifies file contents. A mount switches traversal into another filesystem. Compare ls -li /bin/sh and ls -li /bin/busybox. A symbolic link has its own inode and stores a target path.",
    "Use mktemp for experiments. Only regular files below your home survive a reboot here.",
  ],
  [
    "Layers on loopback",
    "An IP address identifies a destination interface and a port distinguishes services on the same machine. TCP presents ordered bytes to a program. It cannot tell where one application message ends. A protocol must define that boundary. This machine can reach its own loopback interface even without internet access.",
    "Look at ip addr show lo. Use the inet line for IPv4 and ignore inet6.",
  ],
  [
    "Build a command interpreter",
    "Each project day saves a Python module in home. A function starts with def and an indented body. For example, def twice(n): return n * 2 defines a function whose result for twice(3) is 6. Replace pass in the starter. Use return for values consumed by tests. The interactive loop handles printing.",
    "Use from day31 import words in the next module. Test individual calls with python3 -i day31.py and exit with Ctrl+D. Complete dependencies in order.",
  ],
  [
    "Design a small key store",
    "A dictionary gives one process a mutable key space. If two clients issue a read followed by a write, their updates could interleave. A single dispatch loop can execute each increment as one operation. The exercises separate storage, expiry and encoding so each can be checked independently.",
    "In the examples d:={} creates a dictionary and passes it as d. Subsequent lines can inspect the same object.",
  ],
  [
    "Make the wire contract explicit",
    "A remote call needs a method name, an encoded argument and a way to find the end of the message. We model a unary exchange with JSON in a five-byte gRPC-style envelope. A client and server can use different internal objects as long as they agree on those bytes.",
    "bytes(3) produces three zero bytes. Indexing a bytes object returns an integer. Slicing it returns bytes.",
  ],
  [
    "Represent edits as state transitions",
    "Separate the stored document from what is on screen. Model a command as a function of text and cursor position. Return a new pair so undo can retain earlier versions. Here an offset counts Python characters. Some visible symbols consist of several characters.",
    'For s="cat", s[:1] is c and s[1:] is at. Try both ends of the string before composing edits.',
  ],
  [
    "Serve a page from a function",
    "A browser parses HTML into a tree. Escaping prevents user text from becoming extra elements. HTTP wraps the page with status and headers. First build the page as text, then encode it to measure the body. A byte count and a character count can differ.",
    "Inspect a response with repr so carriage returns and newlines are visible. This handler accepts a single GET line.",
  ],
  [
    "Turn raw data into a tool",
    "Keep input and output at the edges of a program. Pure transformations are easier to test with small lists. This project reads a colon-separated log, discards malformed lines, groups events by level and ranks the resulting counts. A command-line entry point makes the same logic useful in scripts.",
    'Use if __name__ == "__main__": to keep command-line behavior separate from imports.',
  ],
];
