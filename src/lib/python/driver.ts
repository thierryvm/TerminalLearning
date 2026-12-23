/**
 * The Python side: puts the learner's files in place, runs the program as
 * `python3 file.py` would, and reports what it printed and changed. A traceback
 * shows the learner's lines only, never this code.
 */
export const PYTHON_DRIVER = String.raw`
import io, json, linecache, os, shutil, sys, traceback

_known = None

class _Screen(io.TextIOBase):
    encoding = 'utf-8'
    errors = 'strict'

    def __init__(self, fd, chunks, room):
        self._fd, self._chunks, self._room = fd, chunks, room

    def writable(self):
        return True

    def fileno(self):
        raise io.UnsupportedOperation('fileno')

    def write(self, text):
        if not isinstance(text, str):
            raise TypeError(f"write() argument must be str, not {type(text).__name__}")
        kept = text[:max(0, self._room[0])]
        self._room[0] -= len(text)
        if kept:
            if self._chunks and self._chunks[-1][0] == self._fd:
                self._chunks[-1][1].append(kept)
            else:
                self._chunks.append((self._fd, [kept]))
        return len(text)

def _tree(tops):
    files, folders = {}, []
    for top in tops:
        for here, names, found in os.walk(top):
            folders.append(here)
            for name in found:
                path = os.path.join(here, name)
                with open(path, 'rb') as f:
                    files[path] = f.read()
    return files, folders

def _tell(error, shown):
    if isinstance(error, SyntaxError) and error.filename == shown and error.__traceback__.tb_next is None:
        text = ''.join(traceback.format_exception_only(error))
    else:
        text = ''.join(traceback.format_exception(type(error), error, error.__traceback__.tb_next))
    if isinstance(error, ModuleNotFoundError):
        # The interpreter of this page adds advice about its own packages.
        text = text.replace(str(error), str(error).split('\n')[0])
    return text

def _run(raw):
    global _known
    asked = json.loads(raw)
    if _known is None:
        for name in ('js', 'pyodide_js'):
            sys.modules.pop(name, None)
        _known = set(sys.modules)
    tops = sorted({'/' + p.split('/')[1] for p in [asked['cwd'], *asked['folders']] if p != '/'})
    os.chdir('/')
    for top in tops:
        shutil.rmtree(top, ignore_errors=True)
    for folder in [asked['cwd'], *asked['folders']]:
        os.makedirs(folder, exist_ok=True)
    before = {}
    for path, text in asked['files'].items():
        before[path] = text.encode('utf-8', 'surrogatepass')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(before[path])
    folders_before = _tree(tops)[1]

    chunks, room = [], [asked['limit']]
    shown, code = asked['shown'], asked['code']
    kept = sys.stdin, sys.stdout, sys.stderr, sys.argv, sys.path[:], sys.modules.get('__main__'), dict(os.environ)
    main = type(sys)('__main__')
    main.__dict__['__builtins__'] = __builtins__
    if asked['scriptDir']:
        main.__dict__['__file__'] = shown
    linecache.clearcache()
    # The program as it was read: a Windows path does not exist on this disk.
    linecache.cache[shown] = (len(code), None, [l + '\n' for l in code.split('\n')], shown)
    status = 0
    try:
        os.chdir(asked['cwd'])
        sys.modules['__main__'] = main
        sys.argv = asked['argv']
        sys.path.insert(0, asked['scriptDir'])
        sys.stdin = io.StringIO(asked.get('stdin') or '')
        sys.stdout, sys.stderr = _Screen(1, chunks, room), _Screen(2, chunks, room)
        try:
            exec(compile(code, shown, 'exec', dont_inherit=True), main.__dict__)
        except SystemExit as stop:
            if stop.code is None or isinstance(stop.code, int):
                status = (stop.code or 0) & 255
            else:
                print(stop.code, file=sys.__stderr__ if sys.stderr is None else sys.stderr)
                status = 1
        except BaseException as error:
            out = _Screen(2, chunks, room)
            out.write(_tell(error, shown))
            status = 1
    finally:
        sys.stdin, sys.stdout, sys.stderr, sys.argv = kept[:4]
        sys.path[:] = kept[4]
        sys.modules['__main__'] = kept[5]
        os.environ.clear()
        os.environ.update(kept[6])
        for name in [n for n, m in sys.modules.items() if n not in _known and (getattr(m, '__file__', None) or '').startswith(tuple(t + '/' for t in tops))]:
            del sys.modules[name]
        main.__dict__.clear()
        os.chdir('/')

    after, folders_after = _tree(tops)
    written, binary = {}, []
    for path, data in after.items():
        if before.get(path) == data or '/__pycache__/' in path:
            continue
        try:
            text = data.decode('utf-8')
            if '\0' in text:
                raise ValueError
            written[path] = text
        except ValueError:
            binary.append(path)
    if sum(map(len, written.values())) > asked['filesLimit']:
        written, binary = {}, [*binary, *written]
    return json.dumps({
        'chunks': [{'fd': fd, 'text': ''.join(parts)} for fd, parts in chunks],
        'status': status,
        'written': written,
        'made': sorted(f for f in set(folders_after) - set(folders_before) if not f.endswith('/__pycache__')),
        'removed': sorted([*(set(before) - set(after)), *(set(folders_before) - set(folders_after))]),
        'binary': sorted(binary),
        **({'cut': True} if room[0] < 0 else {}),
    })
`;
