"""Build Conquest's short foley scenes from credited CC0 recordings.

Dependencies: numpy, scipy, soundfile, imageio-ffmpeg (build only).
Run with the workspace audio dependencies on PYTHONPATH. Source recordings stay
outside the served assets; the browser receives only the short mastered scenes.
"""
from pathlib import Path
import concurrent.futures
import hashlib
import html
import json
import re
import urllib.request
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
import imageio_ffmpeg

SR = 44100
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / 'docs/conquest-sturmreiche-60/audio-sources'
OUT = ROOT / 'static/conquest/audio'
RECORDINGS = {
    'pub_murmur': ('wjb_88', 828867),
    'musket': ('mlsulli', 234869),
    'horse': ('Max_Headroom', 175356),
    'cannon': ('qubodup', 187767),
    'troll': ('Darsycho', 442114),
    'growl': ('klangfabrik', 434049),
    'shop_bell': ('craigsmith', 479988),
    'wood_creak': ('Rudmer_Rotteveel', 502511),
    'sword': ('Christopherderp', 364531),
    'cart': ('craigsmith', 437078),
    'mud': ('Vrymaa', 770097),
    'squelch': ('Ultra-Edward', 840086),
    'step_r1': ('Ali_6868', 384894),
    'step_l1': ('Ali_6868', 384900),
    'step_r2': ('Ali_6868', 384891),
    'step_l2': ('Ali_6868', 384902),
}

def get(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read()

def download_source(item):
    key, (author, sound_id) = item
    target = SOURCE_DIR / f"{key}.{'ogg' if key=='troll' else 'mp3'}"
    metadata = SOURCE_DIR / f'{key}.json'
    if target.exists() and metadata.exists():
        record = json.loads(metadata.read_text(encoding='utf-8'))
        assert hashlib.sha256(target.read_bytes()).hexdigest() == record['sha256']
        return record
    url = f'https://freesound.org/people/{author}/sounds/{sound_id}/'
    page = get(url).decode('utf-8')
    assert 'creativecommons.org/publicdomain/zero/1.0' in page, f'License: {url}'
    media = re.search(r'https://cdn\.freesound\.org/previews/[^\s"<>]+-hq\.mp3', page).group()
    if key == 'troll':
        # Same author's original Vorbis file; avoid lossy preview transcoding.
        original_page = get('https://opengameart.org/content/big-scary-troll-sounds').decode('utf-8')
        original = 'https://opengameart.org/sites/default/files/troll-roars_0.ogg'
        assert original in original_page and 'creativecommons.org/publicdomain/zero/1.0' in original_page
        media = original
    data = get(media)
    title = html.unescape(re.search(r'<title>(.*?)</title>', page, re.S).group(1).strip())
    record = dict(id=key, author=author, title=title, source=url, download=media,
                  license='CC0-1.0', file=target.name, bytes=len(data),
                  sha256=hashlib.sha256(data).hexdigest())
    target.write_bytes(data)
    metadata.write_text(json.dumps(record, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    return record

def download_sources():
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for record in pool.map(download_source, RECORDINGS.items()):
            print(f"{record['id']}: {record['bytes']} bytes, {record['license']}", flush=True)

def read(path):
    audio, rate = sf.read(path, dtype='float32', always_2d=True)
    if rate != SR:
        from math import gcd
        divisor = gcd(SR, rate)
        audio = resample_poly(audio, SR//divisor, rate//divisor)
    return np.repeat(audio, 2, axis=1) if audio.shape[1] == 1 else audio

def band(audio, lo=55, hi=9500):
    return sosfilt(butter(2, [lo, hi], btype='bandpass', fs=SR, output='sos'), audio, axis=0)

def level(audio, rms):
    return audio * min(rms / max(float(np.sqrt(np.mean(audio**2))), 1e-8), .9 / max(float(np.max(abs(audio))), 1e-8))

def fade(audio, attack=.035, release=.16):
    audio = audio.copy()
    n = min(len(audio)//2, int(attack*SR))
    if n: audio[:n] *= np.linspace(0, 1, n)[:, None]
    n = min(len(audio)//2, int(release*SR))
    if n: audio[-n:] *= np.linspace(1, 0, n)[:, None]
    return audio

def process(audio, filters):
    result = subprocess.run([FFMPEG, '-v', 'error', '-f', 'f32le', '-ar', str(SR),
                             '-ac', '2', '-i', 'pipe:0', '-af', filters,
                             '-f', 'f32le', '-ar', str(SR), '-ac', '2', 'pipe:1'],
                            input=audio.astype('<f4').tobytes(), capture_output=True, check=True)
    return np.frombuffer(result.stdout, dtype='<f4').reshape(-1, 2).copy()

def change_rate(audio, rate):
    return resample_poly(audio, 1000, round(rate*1000), axis=0)

def segment(audio, start, duration):
    return audio[round(start*SR):round((start+duration)*SR)].copy()

def mix(duration, *layers):
    out = np.zeros((round(duration*SR), 2))
    for audio, start, gain, pan in layers:
        first = round(start*SR)
        count = min(len(audio), len(out)-first)
        # Preserve the recorded stereo scene; only gently bias a layer's position.
        balance = np.array([1-max(0, pan)*.65, 1+min(0, pan)*.65])
        out[first:first+count] += audio[:count]*gain*balance
    return out

def render_scenes():
    raw = {key: read(SOURCE_DIR/json.loads((SOURCE_DIR/f'{key}.json').read_text(encoding='utf-8'))['file']) for key in RECORDINGS}
    scenes = {}
    # Short, already-designed guttural creature calls. The rejected long human
    # war cries and reenactment bed are not part of this revision.
    cry = fade(level(band(segment(raw['troll'], 0, 1.3), 60, 7000), .17), .012, .12)
    cry2 = fade(level(band(segment(raw['troll'], 1.77, 1.26), 60, 7000), .17), .012, .12)
    effort = fade(level(band(segment(raw['troll'], 9.32, 1.18), 60, 6500), .15), .012, .15)
    scenes['ogre-call-v3'] = (cry, ['troll'], 'Designed guttural creature call, original excerpt 0-1.30s; no long human shout.')
    scenes['ogre-call-b-v3'] = (cry2, ['troll'], 'Second designed creature call, original excerpt 1.77-3.03s.')

    wood_path = ROOT/'offline-preview/button-workshop-v1/assets/audio/wood-plank.ogg'
    metal_path = ROOT/'offline-preview/button-workshop-v1/assets/audio/metal-plate.ogg'
    wood = fade(level(band(change_rate(read(wood_path), .85), 65, 4500), .12), .006, .14)
    metal = fade(level(band(read(metal_path), 100, 8000), .12), .006, .14)
    # Common lobby entrance: gentle hanging bell, quiet wooden movement and
    # an actual pub recording. Human voices stay at their original pitch/rate.
    creak = band(raw['wood_creak'],350,1200)
    creak = fade(level(creak,.045),.09,.30)
    bell = band(change_rate(segment(raw['shop_bell'], .36, 1.15), .83), 350, 3300)
    bell = process(bell, 'equalizer=f=2600:t=q:w=1:g=-5')
    bell = fade(level(bell, .055), .035, .48)
    door = mix(2.0, (creak,.015,.12,-.08), (bell,.12,.70,.06))
    door = fade(sosfilt(butter(4,250,btype='highpass',fs=SR,output='sos'),door,axis=0),.05,.25)
    scenes['old-door-bell-v6'] = (door, ['wood_creak','shop_bell'],
        'Rumble removed: no plank/latch impact, natural-speed wood350-1200Hz reduced12.4dB in mix; bell350-3300Hz,2600Hz resonance -5dB; whole scene fourth-order250Hz high-pass;2s,0.057RMS/0.32peak ceiling.')
    tavern = band(segment(raw['pub_murmur'], 13.5, 2), 110, 2700)
    tavern = sosfilt(butter(4,180,btype='highpass',fs=SR,output='sos'),tavern,axis=0)
    tavern = process(tavern, 'equalizer=f=1900:t=q:w=0.8:g=-2')
    tavern = fade(tavern, .24, .38)
    scenes['tavern-entry-v5'] = (tavern, ['pub_murmur'],
        'Real merged pub interior recordings,13.5-15.5s excerpt,original pitch and speed;fourth-order180Hz high-pass removes room rumble,2700Hz low-pass,gentle1900Hz dip,240ms fade in/380ms fade out;exactly2s,0.064RMS/0.30peak ceiling.')

    # Original rolling wooden ox cart supplies the axle, irregular rotation and
    # weight together. Wet ground has its own layer, not a low-passed footstep
    # pretending to be a wheel. Remove some archival hiss without erasing creaks.
    cart = process(change_rate(segment(raw['cart'], 9.0, 3.5), .88), 'afftdn=nr=9:nf=-38')
    cart = level(band(cart, 55, 4600), .105)
    wet = fade(level(band(change_rate(segment(raw['mud'], 22.6, 3.0), .8), 75, 3600), .07), .08, .28)
    suction = fade(level(band(change_rate(segment(raw['squelch'], 15.4, 3.55), .94), 85, 3000), .06), .12, .3)
    wheels = fade(mix(4.05, (cart, 0, 1, -.12), (wet, .08, 1, .2), (suction, .1, 1, -.18)), .08, .45)
    scenes['wooden-wheels-mud-v2'] = (wheels, ['cart', 'mud', 'squelch'], 'Rolling wooden ox cart, wet shoes on mud and wet-fabric suction; mixed 4.05 s scene.')

    # Four independently recorded left/right boots include their chainmail and
    # cloth. Stagger three walkers instead of repeating one giant footstep.
    keys = ['step_l1', 'step_r1', 'step_l2', 'step_r2']
    steps = [fade(level(band(change_rate(raw[k], .93), 65, 7000), .10), .012, .16) for k in keys]
    marching_steps = []
    for k in keys:
        step = change_rate(raw[k], .84)
        step = sosfilt(butter(4, 1400, btype='lowpass', fs=SR, output='sos'), step, axis=0)
        step = band(step, 55, 1800)
        step += .55*band(step, 85, 380)
        marching_steps.append(fade(level(step, .085), .018, .22))
    stride_layers = []
    for actor, (delay, gain, pan) in enumerate([(0, 1, -.16), (.17, .56, .35), (.33, .38, -.46)]):
        for i in range(3):
            stride_layers.append((marching_steps[(i+actor)%4], delay+i*.55, gain, pan))
    march = fade(mix(2.35, *stride_layers), .025, .28)
    # Keep the accepted escort beds for wolves/cart, but let the ogre cue
    # breathe: four isolated heel contacts, alternating left/right, no crowd bed.
    ogre_steps=[]
    for key, start in [('step_l2', .05), ('step_r2', .02)]:
        step=band(change_rate(segment(raw[key], start, .31), .88), 65, 2600)
        step += .3*band(step, 85, 330)
        envelope=np.exp(-np.maximum(np.arange(len(step))/SR-.14, 0)/.055)
        step=fade(level(step*envelope[:, None], .085), .006, .08)
        ogre_steps.append(step)
    ogre_march=mix(2.25, *[(ogre_steps[i%2], at, gain, -.06 if i%2==0 else .06)
                           for i,(at,gain) in enumerate([(.06,1),(.64,.92),(1.22,.97),(1.8,.88)])])
    scenes['troops-advance-v5']=(ogre_march, ['step_l2','step_r2'],
        'Four separate left/right heel contacts at0.06/0.64/1.22/1.80s; short0.31s source cuts at0.88 speed,65-2600Hz, fast tail decay, no overlapping walkers;2.25s; quieter0.052RMS master.')
    march_cart = fade(mix(2.65, (segment(wheels, .35, 2.3), 0, .9, -.1), (march, .12, .57, .2)), .045, .35)
    scenes['troops-cart-v4'] = (march_cart, ['cart', 'mud', 'squelch']+keys, 'Existing wooden-wheel movement with darker, coarser escort footsteps.')

    dog = read(OUT/'wolf-run.mp3')
    # Existing real dog recording remains the paw source; this is a pack foley
    # composition, not a claim that wolves were recorded.
    dog = fade(level(band(dog, 80, 6500), .09), .03, .2)
    growl = fade(level(band(segment(raw['growl'], 1.78, .96), 70, 6500), .135), .025, .15)
    growl2 = fade(level(band(segment(raw['growl'], 3.03, .88), 70, 6500), .125), .025, .15)
    pack = fade(mix(2.3, (segment(dog, .08, 2.1), 0, .8, -.4),
                    (segment(dog, .45, 1.9), .2, .5, .4), (growl, .04, 1, -.25),
                    (growl2, .57, .75, .35), (change_rate(growl, .94), 1.12, .6, -.05)), .025, .24)
    scenes['wolf-pack-v3'] = (pack, ['wolf-run','growl'], 'Short advancing pack: recorded paws plus three staggered dog growls at 1.78s and 3.03s; 2.30s.')
    wolf_march = fade(mix(2.65, (pack, 0, .85, -.2), (march, .12, .45, .2)), .03, .3)
    scenes['troops-wolves-v4'] = (wolf_march, ['wolf-run','growl']+keys, 'Existing short pack scene with darker, coarser escort footsteps; 2.65s.')

    # Close, designed combat. Alternating sword contacts and heavier shield
    # impacts overlap short voices/boots, rather than distant field ambience.
    blade = fade(level(band(segment(raw['sword'], 0, .55), 110, 8000), .14), .006, .15)
    for suffix, voice, shift in [('', cry, 0), ('-b', cry2, .065)]:
        layers = [(voice, .02, .6, -.22), (effort, .75, .48, .3),
                  (cry2 if not suffix else cry, 1.35, .38, -.4),
                  (steps[0], 0, .42, -.3), (steps[1], .48, .4, .35)]
        for i, t in enumerate([.09, .38, .69, 1.02, 1.42, 1.79]):
            pan = -.4 if i%2==0 else .4
            hit = change_rate(blade, [.88, 1.09, .97][i%3])
            layers.append((hit, t+shift, [.85,.58,.72][i%3], pan))
            layers.append((wood if i%2==0 else metal, t+.025+shift, .75 if i in [0,4] else .48, pan*.6))
        battle = fade(mix(2.65, *layers), .015, .3)
        scenes[f'battle-scene{suffix}-v3'] = (battle,
             ['troll','sword','wood-plank','metal-plate','step_l1','step_r1'],
             'Close layered fantasy skirmish: six irregular sword/shield contacts, three short creature calls, equipment/boots; 2.65s.')

    # Four additional complete miniature fights, not a crop of the long scene.
    # Each has its own timing, emphasis and a fully faded ending.
    patterns = [
        ('c', .70, [.015,.20], [1.04,.87], .00, .26),
        ('d', 1.05, [.02,.26,.54], [.92,1.12,.84], .10, .45),
        ('e', 1.45, [.02,.21,.56,.88], [1.10,.85,1.03,.92], .32, .62),
        ('f', 1.90, [.04,.34,.51,.94,1.28], [.84,1.06,.96,.89,1.12], .06, .87),
    ]
    for suffix, duration, times, rates, voice_at, voice_length in patterns:
        voice = fade(segment(effort if suffix in ['c','e'] else cry2, .03, voice_length), .01, .1)
        layers = [(voice, voice_at, .52, -.15), (steps[0], .02, .28, .2)]
        for i, (at, rate) in enumerate(zip(times, rates)):
            pan = (.35 if i%2 else -.35)
            layers += [(change_rate(blade, rate), at, .65 if i%2 else .82, pan),
                       (wood if i%2 else metal, at+.018, .5 if i%2 else .75, pan*.6)]
        battle = fade(mix(duration, *layers), .01, min(.22,duration*.18))
        scenes[f'battle-scene-{suffix}-v4'] = (battle,
             ['troll','sword','wood-plank','metal-plate','step_l1'],
             f'Distinct short fight: {len(times)} timed contacts at{times}, short effort voice and boots; complete{duration}s scene.')

    intro = mix(4.35, (wheels, 0, .85, -.12), (pack, .8, .65, .28), (cry, 2.75, .95, .02))
    scenes['army-departure-v3'] = (fade(intro, .08, .25), ['cart', 'mud', 'squelch', 'wolf-run', 'growl','troll'],
                                  'Existing wooden wheels, new advancing growling pack, short new ogre call; 4.35s.')

    # Independent classical/chip profiles reuse this same mastering pipeline.
    def impact(key, duration, lead=.025):
        data=band(raw[key], 65, 9000)
        peak=int(np.argmax(np.max(abs(data),axis=1)))/SR
        return fade(segment(data,max(0,peak-lead),duration),.004,.16)
    musket=level(impact('musket',.66),.12)
    cannon=level(impact('cannon',1.45,.045),.14)
    horse=fade(level(band(segment(raw['horse'],.15,2.2),70,4800),.075),.035,.13)
    boots=[]
    for key,start in [('step_l2',.05),('step_r2',.02)]:
        step=band(segment(raw[key],start,.28),75,2300)
        tail=np.exp(-np.maximum(np.arange(len(step))/SR-.11,0)/.045)
        boots.append(fade(level(step*tail[:,None],.065),.004,.065))
    foot=mix(1.95,*[(boots[i%2],.03+i*.46,[1,.86,.96,.90][i],(-1 if i%2 else 1)*.08) for i in range(4)])
    scenes['classic-infantry-v1']=(foot,['step_l2','step_r2'],'Four isolated marching boot steps; no voices, quieter classical movement;1.95s.')
    scenes['classic-cavalry-v1']=(horse,['horse'],'Real horse gallop,0.15-2.35s excerpt,70-4800Hz,soft edges;2.2s.')
    scenes['classic-artillery-v1']=(fade(mix(2.4,(wheels,0,.62,0),(foot,.08,.42,-.12)),.025,.18),['cart','mud','squelch','step_l2','step_r2'],'Wooden cannon carriage with quiet crew footsteps;2.4s;no fantasy calls.')
    scenes['classic-musket-v1']=(musket,['musket'],'Real musket discharge; strongest transient with25ms lead,complete660ms tail.')
    scenes['classic-cannon-v1']=(cannon,['cannon'],'Real cannon discharge; strongest transient with45ms lead,1.45s tail.')
    for suffix,duration,times,artillery in [('',.75,[.03,.15],False),('-b',1.1,[.02,.16,.37],False),('-c',1.6,[.02,.18,.46],True),('-d',2.2,[.03,.25,.48,.92,1.20],True)]:
        layers=[(change_rate(musket,[.96,1.02,1.0][i%3]),at,.72-i*.05,(-1 if i%2 else 1)*.24) for i,at in enumerate(times)]
        if artillery:layers.append((cannon,.12,.58,-.12))
        scenes[f'classic-battle{suffix}-v1']=(fade(mix(duration,*layers),.004,.12),['musket']+(['cannon'] if artillery else []),f'Classical short battle;{len(times)} staggered musket contacts, cannon={artillery};{duration}s;no creature voices.')
    scenes['classic-departure-v1']=(fade(mix(3.0,(foot,0,.65,-.18),(horse,.40,.70,.2),(wheels,.55,.44,0)),.025,.22),['step_l2','step_r2','horse','cart','mud','squelch'],'Boots,real horses and wooden carriage;3s;no ogres or wolves.')
    chip_raw=band(read(OUT/'piece.wav'),180,7500)
    first=np.flatnonzero(np.max(abs(chip_raw),axis=1)>np.max(abs(chip_raw))*.08)[0]/SR
    chip=fade(level(segment(chip_raw,max(0,first-.008),.16),.065),.002,.065)
    for name,duration,times in [('place',.18,[.006]),('move',.40,[.006,.17]),('battle',.43,[.006,.11,.24]),('departure',.64,[.006,.17,.33,.46])]:
        scenes[f'chip-{name}-v1']=(mix(duration,*[(change_rate(chip,1+(i%3-1)*.04),at,1-i*.11,0) for i,at in enumerate(times)]),['piece'],f'Existing Kenney plastic chip recording,short damped contacts at{times};{duration}s;no war or fantasy.')

    old_records = json.loads((OUT/'sources.json').read_text(encoding='utf-8'))
    records = [r for r in old_records if not r.get('generated')]
    source_records = {key: json.loads((SOURCE_DIR/f'{key}.json').read_text(encoding='utf-8')) for key in RECORDINGS}
    for key in ['wolf-run','tavern','piece']:
        source_records[key] = next(r for r in old_records if r['id']==key)
    workshop = ROOT/'offline-preview/button-workshop-v1/assets/audio'
    workshop_records = json.loads((workshop/'catalog.json').read_text(encoding='utf-8'))['sounds']
    for key in ['wood-plank','metal-plate']:
        source_records[key] = next(r for r in workshop_records if r['id']==key)
        assert hashlib.sha256((workshop/source_records[key]['file']).read_bytes()).hexdigest()==source_records[key]['sha256']
    for name, (audio, source_ids, recipe) in scenes.items():
        # Preserve every existing scene whose recipe/version did not change.
        existing = next((r for r in old_records if r['id']==name), None)
        if existing and (OUT/existing['file']).exists():
            assert hashlib.sha256((OUT/existing['file']).read_bytes()).hexdigest()==existing['sha256']
            records.append(existing)
            continue
        # Peak headroom and consistent RMS, preserving dynamics. Mastering is
        # done once here; the runtime must not renormalize these scene layers.
        audio = band(audio, 40, 12000)
        target_rms = (.057 if name=='old-door-bell-v6' else .064 if name=='tavern-entry-v5' else .038 if name.startswith('chip-') else .052 if name=='troops-advance-v5' else .055 if name in ['classic-infantry-v1','classic-cavalry-v1','classic-artillery-v1'] else .085 if name.startswith('classic-') else .115 if name.startswith('troops-') else .145)
        gain = target_rms / max(float(np.sqrt(np.mean(audio**2))), 1e-8)
        if name in ['old-door-bell-v6','tavern-entry-v5']:
            ceiling=.32 if name=='old-door-bell-v6' else .30
            gain=min(gain,ceiling/max(float(np.max(abs(audio))),1e-8))
        audio *= gain
        # Catch brief boot/chainmail peaks with a lookahead limiter instead of
        # making the entire marching scene inaudible to preserve one spike.
        limit=.35 if name in ['old-door-bell-v6','tavern-entry-v5'] else .55 if name=='troops-advance-v5' or name.startswith(('classic-','chip-')) else .85
        audio = process(audio, f'alimiter=limit={limit}:attack=5:release=90:level=false:latency=1')
        peak = float(np.max(abs(audio)))
        target = OUT/f'{name}.ogg'
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2',
                        '-i', 'pipe:0', '-c:a', 'libvorbis', '-q:a', '6', str(target)],
                       input=audio.astype('<f4').tobytes(), check=True)
        decoded = read(target)
        assert np.isfinite(decoded).all() and np.max(abs(decoded)) < .999, name
        duration = len(audio)/SR
        record = dict(id=name, file=target.name, generated=True, license='CC0-1.0',
                      bytes=target.stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                      duration=round(duration, 3), peak=round(float(np.max(abs(decoded))), 4),
                      rms=round(float(np.sqrt(np.mean(decoded**2))), 4), recipe=recipe,
                      sources=[{k:v for k,v in source_records[s].items() if k not in ['bytes','file']} for s in source_ids])
        records.append(record)
        print(f'{name}: {duration:.2f}s, peak {peak:.3f}, {target.stat().st_size} bytes', flush=True)
    (OUT/'sources.json').write_text(json.dumps(records, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')

if __name__ == '__main__':
    download_sources()
    render_scenes()
