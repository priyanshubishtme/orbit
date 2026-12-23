// Extensions are part of the numbered stages. All examples run in the student VM.
export function extend(lessons) {
  function stage(day, description, example, body, extra = "") {
    const l = lessons[day - 1];
    l.explanation = description;
    l.example += "\n" + example;
    l.solution = l.starter.split("\n")[0] + "\n" + body;
    l.test =
      l.test.slice(0, -3) +
      "\n" +
      example
        .split("\n")
        .map((line) => "assert " + line + ", " + JSON.stringify(line))
        .join("\n") +
      "\n" +
      extra +
      "\nPY";
  }
  stage(
    38,
    "A filter may produce more data than memory can hold. Launch each argument list with subprocess.Popen, passing the previous stdout as the next stdin. Close the parent copy of that pipe so early consumers can stop producers. Seed the first stage from a temporary file and collect only the final output. Wait for all children. With no filters, return the input unchanged.",
    String.raw`pipe([['printf','x\nx\nx\n'],['head','-n','2']],'')=='x\nx\n'
pipe([['cat'],['wc','-c']],'snow').strip()=='4'`,
    `    import subprocess, tempfile
    if not stages: return text
    with tempfile.TemporaryFile() as source:
        source.write(text.encode())
        source.seek(0)
        stream=source
        children=[]
        try:
            for argv in stages:
                child=subprocess.Popen(argv,stdin=stream,stdout=subprocess.PIPE)
                children.append(child)
                if stream is not source: stream.close()
                stream=child.stdout
            return stream.read().decode()
        finally:
            if stream is not source: stream.close()
            for child in children: child.wait()`,
  );
  stage(
    40,
    "Build the shell loop using your earlier tools. Scan the original line before removing quotes. Only an unescaped pipe outside quotes opens a new stage. Preserve quotes until words() processes each slice. Expand whole variables, handle cd and echo locally for single commands and run other stages through pipe(). Start with python3 day40.py and leave with exit.",
    String.raw`shell("echo 'a|b' | tr a-z A-Z")=='A|B\n'
shell('echo "red | blue"')=='red | blue\n'
shell('')==''`,
    String.raw`    from day31 import words
    from day32 import parse
    from day33 import echo
    from day34 import expand
    from day35 import change
    from day38 import pipe
    import os
    cuts=[]
    start=0
    quote=None
    escaped=False
    for i,c in enumerate(line):
        if escaped: escaped=False
        elif c=='\\' and quote!="'": escaped=True
        elif c==quote: quote=None
        elif not quote and c in "'\"": quote=c
        elif not quote and c=='|':
            cuts.append(line[start:i])
            start=i+1
    cuts.append(line[start:])
    stages=[expand(words(s),os.environ) for s in cuts]
    cmd,args=parse(stages[0])
    if len(stages)==1 and cmd=='cd': return change(args[0])
    if len(stages)==1 and cmd=='echo': return echo(args)+'\n'
    return pipe(stages,'') if cmd else ''

if __name__=='__main__':
    while (line:=input('orbit> '))!='exit': print(shell(line),end='')`,
  );
  stage(
    50,
    "Keep the inline interface. Also accept one complete RESP2 array of UTF-8 bulk strings as bytes. Read the decimal count after *, then read each $ length, exactly that many bytes and CRLF. A space inside a value is data. Dispatch SET, GET, INCR, DEL and PING using your earlier modules. A missing key returns a null bulk string. Return an error beginning with a minus for unknown commands.",
    String.raw`serve({},b'*1\r\n$4\r\nPING\r\n')==b'+PONG\r\n'
serve(d:={},b'*3\r\n$3\r\nSET\r\n$1\r\nk\r\n$3\r\na b\r\n')==b'+OK\r\n'
serve(d,'GET k')==b'$3\r\na b\r\n'
serve(d,'GET absent')==b'$-1\r\n'
serve(d,'OTHER').startswith(b'-')`,
    String.raw`    from day48 import command
    from day41 import put
    from day42 import get
    from day43 import drop
    from day44 import incr
    from day47 import bulk
    if isinstance(line,bytes):
        from io import BytesIO
        stream=BytesIO(line)
        args=[]
        for _ in range(int(stream.readline()[1:])):
            size=int(stream.readline()[1:])
            args.append(stream.read(size).decode())
            if stream.read(2)!=b'\r\n': raise ValueError('invalid bulk ending')
        op=args.pop(0).upper()
    else: op,args=command(line)
    if op=='PING': return b'+PONG\r\n'
    if op=='GET': return bulk(get(db,*args))
    if op=='SET': return b'+OK\r\n' if put(db,*args) else b''
    if op not in ('INCR','DEL'): return b'-ERR unknown command\r\n'
    return (':%d\r\n'%(incr(db,*args) if op=='INCR' else drop(db,args))).encode()`,
  );
  stage(
    60,
    "Exercise the unary call over a real loopback TCP connection. Preserve call(table,name,arg). Add receive(sock) that returns one uncompressed envelope including its header. Read exactly five bytes first, then the announced body, without eating the next frame. An early close raises EOFError and a nonzero compression flag raises ValueError. Use a loopback listener on port zero, send a small request, accept, invoke handle, then read the reply. This lab uses JSON inside the gRPC message envelope and omits HTTP/2.",
    String.raw`call({'Up':str.upper},'Up','cafe')=={'ok':'CAFE'}`,
    String.raw`    from day51 import request
    from day52 import encode
    from day55 import frame
    from day59 import handle
    from day53 import decode
    import socket
    with socket.socket() as listener:
        listener.bind(('127.0.0.1',0))
        listener.listen()
        with socket.create_connection(listener.getsockname(),timeout=3) as client:
            client.sendall(frame(encode(request(name,arg))))
            with listener.accept()[0] as peer:
                peer.sendall(handle(table,receive(peer)))
                return decode(receive(client)[5:])

def receive(sock):
    def take(n):
        buf=bytearray()
        while len(buf)<n:
            part=sock.recv(n-len(buf))
            if not part: raise EOFError
            buf.extend(part)
        return bytes(buf)
    header=take(5)
    if header[0]: raise ValueError('compression unsupported')
    return header+take(int.from_bytes(header[1:],'big'))`,
    String.raw`import socket
a,b=socket.socketpair()
a.settimeout(2)
b.sendall(bytes([0,0,0,0,1])+b'z'+bytes(5)+b'\x01'+bytes(4))
b.close()
assert receive(a)==bytes([0,0,0,0,1])+b'z'
assert receive(a)==bytes(5)
for err in [ValueError,EOFError]:
    try: receive(a)
    except err: continue
    raise AssertionError(err)
a.close()`,
  );
  lessons[59].starter += "\n\ndef receive(sock):\n    pass\n";
  stage(
    70,
    "Use the earlier cursor and edit primitives. Add RIGHT, HOME, END and UNDO to LEFT and BACK. Snapshot the text and cursor before a mutation. Moving alone never consumes undo history. Treat other strings as literal text. Add a terminal loop ending on QUIT.",
    `edit(['az','HOME','RIGHT','b','END','!','UNDO'])=='abz|'
edit(['hi','LEFT','BACK','UNDO'])=='h|i'`,
    `    from day61 import clamp
    from day62 import insert
    from day63 import back
    from day69 import draw
    s,i='',0
    history=[]
    for key in keys:
        if key=='LEFT': i=clamp(s,i-1)
        elif key=='RIGHT': i=clamp(s,i+1)
        elif key=='HOME': i=0
        elif key=='END': i=len(s)
        elif key=='UNDO':
            if history: s,i=history.pop()
        elif key!='BACK' or i:
            history.append((s,i))
            s,i=back(s,i) if key=='BACK' else insert(s,i,key)
    return draw(s,i)

if __name__=='__main__':
    keys=[]
    while (k:=input('key> '))!='QUIT': keys.append(k); print(edit(keys))`,
  );
  for (const [day, check] of [
    [31, `words("echo 'a b' c")==['echo','a b','c']`],
    [47, String.raw`bulk('')==b'$0\r\n\r\n'`],
    [54, "length(65536)==bytes([0,1,0,0])"],
    [80, "b'&amp;' in handle('GET /?name=%26 HTTP/1.1')"],
    [89, `report(['X:1','x:2'])=='x 002'`],
  ]) {
    const l = lessons[day - 1];
    l.test =
      l.test.slice(0, -3) +
      "\nassert " +
      check +
      ", " +
      JSON.stringify(check) +
      "\nPY";
  }
}
