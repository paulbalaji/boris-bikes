# The announcer: says every line of tools/tube/lines.mjs once, into public/data/tube/voice.
# A made-up voice, nobody's in particular: Kokoro-82M (Apache 2.0), voice bf_emma. The files are ours, CC0.
#   node tools/tube/lines.mjs | HF_HOME=... python tools/tube/voice.py public/data/tube/voice
# Needs: kokoro, soundfile, numpy and ffmpeg. Files that are already there are kept; delete one to have it said again.
import os, re, subprocess, sys, warnings; warnings.filterwarnings('ignore')
import numpy as np, torch
torch.jit.script = getattr(torch.jit, 'script', lambda f, *a, **k: f)
from kokoro import KPipeline
SAY = {'Bakerloo': 'bˌAkəlˈuː', 'Waterloo': 'wˌɔːtəlˈuː', 'Southwark': 'sˈʌðək', 'Holborn': 'hˈQbən', 'Vauxhall': 'vˈɒkshˌɔːl', 'Whitechapel': 'wˈItʧˌapᵊl', 'Tottenham': 'tˈɒtᵊnəm', 'Northern': 'nˈɔːðən', 'Jubilee': 'ʤˈuːbɪlˌiː', 'Edgware': 'ˈɛʤwɛː', 'Moorgate': 'mˈɔːɡAt', 'Covent': 'kˈɒvᵊnt', 'Cockfosters': 'kˈɒkfˌɒstəz', 'Bermondsey': 'bˈɜːmənzi', 'Barbican': 'bˈɑːbɪkən', 'Blackfriars': 'blˈakfɹˌIəz', 'Battersea': 'bˈatəsi', 'Goodge': 'ɡˈuːʤ', 'Elms': 'ˈɛlmz', 'Wealdstone': 'wˈiːldstQn'}
# As slow as on a real train: 'This is a Victoria line train to Brixton' takes 2.7 seconds there. A little slower still where a name or a list has to be caught.
def pace(l): return .7 if l.startswith('The next station') else .75 if l.startswith(('Change', 'Please mind')) else .8
# Lines that came out unclear at that pace: how they end and how fast they are said in the clearest of six takes.
TAKE = {}
RATE = 24000
def slug(s): return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', re.sub(r"['.]", '', s.lower().replace('&', 'and'))))
# A short sentence on its own comes out with a stray 'uh' before and after it. So each is said in the middle of a longer speech, and cut out in the pauses around it.
BEFORE, AFTER = 'Good morning, ladies and gentlemen.', 'Thank you for travelling with us today.'
def speak(text, speed):
    r = [r for r in say(f'{BEFORE} {text} {AFTER}', voice='bf_emma', speed=speed)]; assert len(r) == 1, text; x, K = np.asarray(r[0].audio), r[0].tokens; i = next(i for i, k in enumerate(K) if k.text == '.') + 1; j = max(j for j, k in enumerate(K) if k.text == 'Thank') - 1
    n = RATE // 100; e = np.convolve(np.abs(x), np.ones(n) / n, 'same'); quiet = lambda a, b: int(a * RATE) + int(np.argmin(e[int(a * RATE):int(b * RATE)]))
    return x[quiet(K[i].start_ts - .3, K[i].start_ts + .02):quiet(K[j].start_ts - .02, K[j + 1].start_ts + .02)]
def tidy(x):
    loud = np.flatnonzero(np.abs(x) > .012); x = x[max(0, loud[0] - int(.03 * RATE)):loud[-1] + int(.1 * RATE)].copy(); n = min(len(x), int(.06 * RATE)); x[-n:] *= np.linspace(1, 0, n); body = np.abs(x) > .02; return np.clip(x * (.12 / np.sqrt((x[body] ** 2).mean())), -.97, .97)
out = sys.argv[1]; os.makedirs(out, exist_ok=True); L = [l for l in sys.stdin.read().split('\n') if l]; todo = [l for l in L if not os.path.exists(f'{out}/{slug(l)}.mp3')]
say = KPipeline(lang_code='b', repo_id='hexgrad/Kokoro-82M'); torch.set_num_threads(2)
for l in todo:
    end, speed = TAKE.get(slug(l), ('.', pace(l))); text = (l[:-1] + end).replace('&', 'and').replace('Step-Free', 'step free'); text = re.sub(r'\b(' + '|'.join(SAY) + r')\b', lambda m: f'[{m[1]}](/{SAY[m[1]]}/)', text); x = speak(text, speed)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-b:a', '48k', f'{out}/{slug(l)}.mp3'], input=tidy(x).astype(np.float32).tobytes(), check=True)
print(len(todo), 'said,', len(L) - len(todo), 'kept')
