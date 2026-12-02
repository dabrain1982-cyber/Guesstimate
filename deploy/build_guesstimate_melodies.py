"""Compose and render the two preserved, peaceful Guesstimate melodies.

Build-only: FluidSynth + GeneralUser GS instruments; numpy/scipy/soundfile/ffmpeg.
No external music recording or melody is used. Runtime receives only two OGGs.
"""
from pathlib import Path
import hashlib,json,math,random,struct,subprocess,tempfile
import numpy as np
import soundfile as sf
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
SOURCES=ROOT/'docs/audio/musik-quellen'
OUT=ROOT/'static/audio/musik'
WORKSPACE=ROOT.parents[1]
SYNTH=next((WORKSPACE/'.deps/conquest-music/fluidsynth').rglob('fluidsynth.exe'))
FONT=SOURCES/'GeneralUser-GS.sf2'
SR=44100;PPQ=480


def varlen(value):
    out=[value&127];value>>=7
    while value:out.insert(0,(value&127)|128);value>>=7
    return bytes(out)


def midi(events,bpm,length,programs):
    all_events=[(0,b'\xff\x51\x03'+round(60_000_000/bpm).to_bytes(3,'big'))]
    for channel,(program,volume,pan) in enumerate(programs):
        all_events += [(0,bytes([0xc0+channel,program])),(0,bytes([0xb0+channel,7,volume])),
                       (0,bytes([0xb0+channel,10,pan])),(0,bytes([0xb0+channel,91,36]))]
    for cycle in range(2):
        for start,duration,channel,note,velocity in events:
            tick=round((start+cycle*length)*PPQ)
            all_events.append((tick,bytes([0x90+channel,note,velocity])))
            all_events.append((tick+max(1,round(duration*PPQ)),bytes([0x80+channel,note,0])))
    all_events.sort(key=lambda e:(e[0],0 if e[1][0]&0xf0==0x80 else 1))
    data=bytearray();last=0
    for tick,message in all_events:
        data+=varlen(tick-last)+message;last=tick
    data+=varlen(round((2*length+8)*PPQ)-last)+b'\xff\x2f\x00'
    return b'MThd'+struct.pack('>IHHH',6,0,1,PPQ)+b'MTrk'+struct.pack('>I',len(data))+data


def score(style):
    rng=random.Random(301 if style=='klassisch' else 302);events=[]
    def note(t,d,ch,p,v):
        if p is None:return
        events.append((max(0,t+rng.uniform(-.012,.012)),d,ch,p,max(1,min(110,v+rng.randint(-3,3)))))
    if style=='klassisch':
        bpm,beats=88,4
        # G-major A section, E-minor bridge, homecoming with a quieter cadence.
        harmony=[(43,[55,59,62]),(38,[54,57,62]),(40,[55,59,64]),(35,[54,59,62]),
                 (36,[55,60,64]),(35,[55,59,62]),(33,[57,60,64]),(38,[54,57,62]),
                 (43,[55,59,62]),(38,[54,57,62]),(40,[55,59,64]),(36,[55,60,64]),
                 (33,[57,60,64]),(38,[54,57,62]),(43,[55,59,62]),(38,[54,57,62])]
        bridge=[(40,[55,59,64]),(35,[54,59,62]),(36,[55,60,64]),(43,[55,59,62]),
                (33,[57,60,64]),(40,[55,59,64]),(36,[55,60,64]),(38,[54,57,62])]*2
        melody=[[(71,1),(74,1),(76,1.5),(74,.5)],[(69,1.5),(66,.5),(67,1),(69,1)],
                [(71,2),(67,1),(64,1)],[(66,1),(69,1),(71,1.5),(None,.5)],
                [(72,1.5),(71,.5),(69,1),(67,1)],[(71,2),(74,1),(71,1)],
                [(69,1),(72,1),(76,1.5),(72,.5)],[(74,2),(69,1),(None,1)],
                [(67,1),(71,.5),(74,.5),(79,1),(76,1)],[(74,1.5),(69,.5),(66,1),(69,1)],
                [(71,1),(76,1),(74,1),(71,1)],[(72,2),(67,1),(64,1)],
                [(69,1.5),(72,.5),(71,1),(69,1)],[(66,1),(69,1),(74,1),(72,1)],
                [(71,1.5),(69,.5),(67,1.5),(None,.5)],[(66,1),(69,1),(74,1.5),(None,.5)]]
        bridge_mel=[[(76,2),(74,1),(71,1)],[(74,1),(71,1),(66,2)],[(72,1),(76,1),(79,1),(76,1)],[(74,2),(71,1),(67,1)],
                    [(69,1),(72,1),(76,2)],[(71,2),(67,1),(64,1)],[(67,1),(72,1),(71,1),(69,1)],[(66,1),(69,1),(74,1.5),(None,.5)]]*2
        programs=[(48,58,51),(42,70,69),(24,75,38),(68,67,76),(60,44,58)]
        for bar in range(48):
            t=bar*beats;bass,chord=(bridge if 16<=bar<32 else harmony)[bar%16]
            energy=1 if bar<32 else .88
            for pitch in chord:note(t,3.8,0,pitch,round(46*energy))
            note(t,3.65,1,bass,round(57*energy))
            arp=[chord[0],chord[2],chord[1]+12,chord[2],chord[0]+12,chord[2],chord[1]+12,chord[2]]
            for i,pitch in enumerate(arp):note(t+i*.5,.70,2,pitch,round((43 if i%2 else 49)*energy))
            if bar>=4:
                phrase=(bridge_mel if 16<=bar<32 else melody)[bar%16];cursor=t
                for pitch,duration in phrase:
                    note(cursor,duration*.87,3,pitch,round((57 if bar<32 else 51)*energy));cursor+=duration
            if 24<=bar<40:
                note(t,3.6,4,chord[1],35)
        title='Feldzug im Morgenlicht'
    else:
        bpm,beats=72,3
        # D-dorian/minor, lilting 6/8 harp and a breathy flute theme.
        harmony=[(38,[50,57,62]),(36,[55,60,64]),(34,[53,58,62]),(33,[52,57,61]),
                 (38,[53,57,62]),(43,[55,59,62]),(34,[53,58,62]),(33,[52,57,61]),
                 (38,[50,57,62]),(36,[55,60,64]),(41,[53,57,60]),(43,[55,59,62]),
                 (34,[53,58,62]),(36,[55,60,64]),(38,[53,57,62]),(33,[52,57,61])]
        bridge=[(41,[53,57,60]),(36,[55,60,64]),(43,[55,59,62]),(38,[53,57,62]),
                (34,[53,58,62]),(41,[53,57,60]),(43,[55,59,62]),(33,[52,57,61])]*2
        melody=[[(74,1),(77,.5),(76,.5),(74,1)],[(72,1.5),(67,.5),(69,1)],
                [(70,1),(74,.5),(77,.5),(74,1)],[(73,1.5),(69,1),(None,.5)],
                [(74,.5),(76,.5),(77,1),(81,1)],[(79,1),(76,.5),(74,.5),(71,1)],
                [(77,1.5),(74,.5),(70,1)],[(73,1),(76,1),(None,1)],
                [(81,1),(77,.5),(76,.5),(74,1)],[(76,1.5),(72,.5),(67,1)],
                [(69,.5),(72,.5),(77,1),(76,1)],[(74,1),(71,.5),(69,.5),(67,1)],
                [(70,1),(74,1),(77,1)],[(76,1),(74,.5),(72,.5),(67,1)],
                [(69,1),(74,1.5),(None,.5)],[(73,1),(69,1),(None,1)]]
        bridge_mel=[[(77,1.5),(72,.5),(69,1)],[(76,1),(79,1),(76,1)],[(74,1.5),(71,.5),(67,1)],[(69,1),(74,1),(77,1)],
                    [(82,1),(81,.5),(77,.5),(74,1)],[(77,1),(72,1),(69,1)],[(71,1),(74,1),(79,1)],[(76,1),(73,1),(None,1)]]*2
        programs=[(48,53,55),(42,63,76),(46,78,40),(73,66,71),(24,55,49)]
        for bar in range(48):
            t=bar*beats;bass,chord=(bridge if 16<=bar<32 else harmony)[bar%16]
            energy=.92 if bar>=32 else 1
            for pitch in chord:note(t,2.85,0,pitch,round(41*energy))
            note(t,2.8,1,bass,48)
            for i,index in enumerate([0,2,1,0,2,1]):note(t+i*.5,.95,2,chord[index]+(12 if i in [2,3,5] else 0),round((50 if i%3==0 else 41)*energy))
            if bar>=4:
                cursor=t
                for pitch,duration in (bridge_mel if 16<=bar<32 else melody)[bar%16]:
                    note(cursor,duration*.85,3,pitch,round(57*energy));cursor+=duration
            if 16<=bar<32:
                note(t+.75,.6,4,chord[1],40);note(t+2.25,.6,4,chord[2],38)
        title='Wege durch die Sturmreiche'
    return events,bpm,beats*48,programs,title


def main():
    records=[]
    with tempfile.TemporaryDirectory(prefix='conquest-music-') as tmp:
        for style in ['klassisch','fantasy']:
            events,bpm,length,programs,title=score(style);duration=length*60/bpm
            midi_path=SOURCES/f'{style}-v1.mid';midi_path.write_bytes(midi(events,bpm,length,programs))
            wav=Path(tmp)/f'{style}.wav'
            subprocess.run([str(SYNTH),'-ni','-g','0.65','-r',str(SR),'-o','synth.reverb.active=1','-o','synth.reverb.room-size=0.65',
                            '-o','synth.reverb.damp=0.55','-o','synth.reverb.level=0.28','-o','synth.chorus.active=0',
                            '-F',str(wav),str(FONT),str(midi_path)],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
            raw,rate=sf.read(wav,always_2d=True);assert rate==SR
            start=round(duration*SR);samples=raw[start:start+round(duration*SR)].copy()
            # Second repeat includes the previous cadence's natural reverb tail.
            edge=round(.004*SR);samples[:edge]*=np.linspace(0,1,edge)[:,None];samples[-edge:]*=np.linspace(1,0,edge)[:,None]
            source=Path(tmp)/f'{style}-loop.wav';sf.write(source,samples,SR,subtype='FLOAT')
            out=OUT/f'music-{style}-v1.ogg'
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(source),
                            '-af','highpass=f=65,lowpass=f=9000,loudnorm=I=-19:TP=-3:LRA=9',
                            '-ar',str(SR),'-c:a','libvorbis','-q:a','5',str(out)],check=True)
            y,_=sf.read(out,always_2d=True);assert np.isfinite(y).all() and np.max(abs(y))<.8
            record={'id':style,'title':title,'file':out.name,'duration':len(y)/SR,'bars':48,'bpm':bpm,
                    'composition':'Original Guesstimate composition; melody, harmony and arrangement in build_guesstimate_melodies.py',
                    'instruments':'GeneralUser GS 2.0.3 by S. Christian Collins','license':'Original composition; GeneralUser GS License v2.0 permits rendered music',
                    'source':'https://schristiancollins.com/generaluser.php','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),
                    'bytes':out.stat().st_size,'peak':float(np.max(abs(y))),'rms':float(np.sqrt(np.mean(y*y)))}
            records.append(record);print(json.dumps(record,ensure_ascii=False),flush=True)
    (OUT/'catalog.json').write_text(json.dumps({'schema':1,'tracks':records},indent=2,ensure_ascii=False)+'\n','utf-8')

if __name__=='__main__':main()
