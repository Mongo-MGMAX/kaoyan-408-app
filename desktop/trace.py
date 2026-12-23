# Executed only inside GDB. No expression evaluation or calls into the inferior.
import gdb, json, itertools

def command(s):
    return gdb.execute(s, to_string=True)

command('set pagination off')
command('set confirm off')
command('set print elements 16')
command('set print repeats 0')
command('set print max-depth 2')
command('set print pretty off')
command('set print address off')
command('set breakpoint pending off')
command('set logging file debugger.log')
command('set logging redirect on')
command('set logging enabled on')
command('start')
main = gdb.selected_frame().find_sal().symtab
source = open(main.fullname(), encoding='utf8').read().splitlines()
frames = []
exit_codes = []
gdb.events.exited.connect(lambda e: exit_codes.append(getattr(e, 'exit_code', -1)))

def display(v,depth=0):
    t = v.type.strip_typedefs()
    if t.code == gdb.TYPE_CODE_REF:
        return display(v.referenced_value(), depth)
    if t.code == gdb.TYPE_CODE_PTR:
        if int(v)==0: return 'NULL'
        if depth or t.target().code == gdb.TYPE_CODE_VOID:
            return str(hex(int(v)))
        try: return '→ '+display(v.dereference(),1)
        except Exception: return str(hex(int(v)))
    if t.code == gdb.TYPE_CODE_STRUCT and t.tag and 'std::' in t.tag:
        p = gdb.default_visualizer(v)
        if p and hasattr(p, 'children'):
            values=[display(x,1) for _,x in itertools.islice(p.children(),17)]
            return '['+', '.join(values[:16])+(', …' if len(values)>16 else '')+']'
    return v.format_string()[:160]

def capture():
    f=gdb.newest_frame()
    sal=f.find_sal()
    n=sal.line
    if not n or n>len(source) or sal.symtab!=main:return False
    line=source[n-1].strip()
    if not line or line in ('{','}') or line.startswith(('#','//')):return False
    b=f.block()
    local={}
    while b and not b.is_static and not b.is_global:
        for sym in b:
            if len(local)>=14:break
            if not (sym.is_argument or sym.is_variable) or not sym.name or sym.name.startswith('__') or sym.name in local:continue
            if not sym.is_argument and sym.line>=n:continue
            try:local[sym.name]=display(sym.value(f))[:160]
            except Exception:pass
        b=b.superblock
    snap=dict(line=n,fn=f.name() or 'main',vars=local)
    if not frames or frames[-1]!=snap:frames.append(snap)
    return len(frames)>=480

class Point(gdb.Breakpoint):
    visits=0
    def stop(self):
        Point.visits+=1
        return Point.visits>=2500 or capture()

capture()
addrs=set()
for entry in main.linetable():
    if entry.line and entry.pc not in addrs:
        addrs.add(entry.pc)
        Point('*'+hex(entry.pc), internal=True)
command('continue')
limited = len(frames)>=480 or Point.visits>=2500
with open('frames.json','w',encoding='utf8') as out:
    json.dump(dict(frames=frames,limited=limited,exit=exit_codes[0] if exit_codes else None),out,ensure_ascii=False)
