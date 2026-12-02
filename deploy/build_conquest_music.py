"""Original war-themed Conquest music. Build only: FluidSynth + GeneralUser GS.

The preceding peaceful scores are preserved in build_guesstimate_melodies.py.
No historical song or film/game melody is transcribed here.
"""
from pathlib import Path
import hashlib,json,random,struct,subprocess,tempfile
import numpy as np
import soundfile as sf
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
SOURCES=ROOT/'docs/conquest-sturmreiche-60/music-sources'
OUT=ROOT/'static/conquest/audio'
WORKSPACE=ROOT.parents[1]
SYNTH=next((WORKSPACE/'.deps/conquest-music/fluidsynth').rglob('fluidsynth.exe'))
FONT=ROOT/'docs/audio/musik-quellen/GeneralUser-GS.sf2'
SR=44100;PPQ=480


def varlen(value):
    out=[value&127];value>>=7
    while value:out.insert(0,(value&127)|128);value>>=7
    return bytes(out)


def midi(score):
    events=[(0,b'\xff\x51\x03'+round(60_000_000/score['bpm']).to_bytes(3,'big'))]
    for channel,(program,volume,pan) in score['programs'].items():
        events.extend([(0,bytes([0xc0+channel,program])),(0,bytes([0xb0+channel,7,volume])),
                       (0,bytes([0xb0+channel,10,pan])),(0,bytes([0xb0+channel,91,36]))])
    for cycle in range(2):
        shift=cycle*score['beats']
        for start,duration,channel,note,velocity in score['notes']:
            tick=round((start+shift)*PPQ)
            events.append((tick,bytes([0x90+channel,note,velocity])))
            events.append((tick+max(1,round(duration*PPQ)),bytes([0x80+channel,note,0])))
        for start,channel,value in score['expression']:
            events.append((round((start+shift)*PPQ),bytes([0xb0+channel,11,value])))
    events.sort(key=lambda e:(e[0],0 if e[1][0]&0xf0==0x80 else 1))
    data=bytearray();last=0
    for tick,message in events:
        data+=varlen(tick-last)+message;last=tick
    data+=varlen(round((2*score['beats']+8)*PPQ)-last)+b'\xff\x2f\x00'
    return b'MThd'+struct.pack('>IHHH',6,0,1,PPQ)+b'MTrk'+struct.pack('>I',len(data))+data


class Score:
    def __init__(self,seed):
        self.rng=random.Random(seed);self.notes=[];self.expression=[]
    def note(self,t,d,ch,p,v):
        if p is None:return
        self.notes.append((max(0,t+self.rng.uniform(-.009,.009)),d,ch,p,max(1,min(110,v+self.rng.randint(-3,3)))))
    def phrase(self,t,phrase,ch,velocity,transpose=0,gate=.9):
        assert abs(sum(d for _,d in phrase)-4)<.001
        for pitch,duration in phrase:
            self.note(t,duration*gate,ch,None if pitch is None else pitch+transpose,velocity)
            t+=duration
    def swell(self,t,ch,low,high):
        self.expression.extend([(t,ch,low),(t+1,ch,round((low+high)/2)),(t+2,ch,high),(t+3.8,ch,low)])


def classic():
    s=Score(120201);note=s.note
    # 64 bars, D minor field march: brass calls, fife responses, snare rudiments.
    a=[(38,[50,57,62]),(38,[53,57,62]),(34,[53,58,62]),(33,[52,57,61]),
       (43,[55,58,62]),(38,[53,57,62]),(33,[52,57,61]),(38,[50,57,62]),
       (41,[53,57,60]),(36,[52,55,60]),(34,[53,58,62]),(33,[52,57,61]),
       (43,[55,58,62]),(38,[53,57,62]),(33,[52,57,61]),(33,[52,57,61])]
    b=[(41,[53,57,60]),(41,[53,57,60]),(34,[53,58,62]),(36,[52,55,60]),
       (43,[55,58,62]),(36,[52,55,60]),(41,[53,57,60]),(41,[53,57,60]),
       (34,[53,58,62]),(43,[55,58,62]),(38,[53,57,62]),(33,[52,57,61]),
       (34,[53,58,62]),(43,[55,58,62]),(33,[52,57,61]),(33,[52,57,61])]
    theme=[[(62,.75),(65,.25),(69,1),(67,.5),(65,.5),(64,.5),(62,.5)],
           [(65,1.5),(64,.5),(62,1),(None,1)],
           [(65,.75),(65,.25),(70,1),(69,.5),(67,.5),(65,1)],
           [(64,1),(61,.5),(64,.5),(69,1.5),(None,.5)],
           [(67,1),(70,.5),(69,.5),(67,1),(62,1)],
           [(65,.75),(69,.25),(74,1),(72,.5),(69,.5),(65,1)],
           [(64,.75),(64,.25),(69,1),(67,.5),(64,.5),(61,1)],
           [(62,2.5),(None,.5),(57,.5),(60,.5)],
           [(65,1),(69,1),(72,1.5),(69,.5)],
           [(67,.75),(64,.25),(60,1),(64,1),(None,1)],
           [(65,.75),(70,.25),(74,1),(72,.5),(70,.5),(65,1)],
           [(64,1.5),(61,.5),(57,1),(None,1)],
           [(62,.5),(67,.5),(70,1),(69,.5),(67,.5),(62,1)],
           [(65,1),(69,.5),(67,.5),(65,1),(62,1)],
           [(64,.75),(67,.25),(69,1),(67,.5),(64,.5),(61,1)],
           [(61,2),(57,1),(None,1)]]
    trio=[[(69,1.5),(67,.5),(65,1),(60,1)],[(65,2),(69,1),(72,1)],
          [(70,1.5),(69,.5),(65,1),(62,1)],[(64,1),(67,1),(72,1),(None,1)],
          [(70,1),(67,1),(62,1.5),(None,.5)],[(64,1.5),(67,.5),(60,1),(64,1)],
          [(65,1),(69,.5),(72,.5),(69,1),(67,1)],[(65,2.5),(None,1.5)],
          [(62,1),(65,1),(70,1.5),(69,.5)],[(67,1.5),(65,.5),(62,1),(None,1)],
          [(65,1),(62,.5),(65,.5),(69,1),(74,1)],[(73,1.5),(69,.5),(64,1),(None,1)],
          [(70,1),(65,1),(62,1),(65,1)],[(67,1),(70,.5),(69,.5),(67,1),(62,1)],
          [(64,1),(61,1),(57,1),(61,1)],[(64,2),(61,1),(None,1)]]
    for bar in range(64):
        t=bar*4
        if bar<4:chords=a;i=bar
        elif bar<20:chords=a;i=bar-4
        elif bar<36:chords=b;i=bar-20
        elif bar<52:chords=a;i=bar-36
        else:chords=a;i=(bar-52+4)%16
        bass,chord=chords[i]
        # Tuba carries an alternating root/fifth march, not a dance bass line.
        for beat in [0,2]:note(t+beat,1.35,3,bass if beat==0 else bass+7,60 if bar<20 else 55)
        for pitch in chord:
            note(t+.1,3.55,2,pitch,42 if bar<20 else 46)
            if bar>=4:note(t+1,.65,5,pitch-12,31);note(t+3,.65,5,pitch-12,29)
        s.swell(t,2,70,83)
        # Skin drum + clear snare pulse, softer double strokes and occasional rolls.
        for beat in [0,2]:note(t+beat,.16,9,35,55 if beat==0 else 44)
        for beat in [1,3]:
            note(t+beat-.055,.06,9,38,26);note(t+beat,.15,9,38,58)
        for beat in [.5,.75,1.75,2.5,2.75]:note(t+beat,.08,9,38,25 if beat%1 else 30)
        if bar%4==3:
            for k in range(4):note(t+3.5+k*.125,.07,9,38,32+k*5)
        if bar<4:
            phrase=[[(57,1.5),(62,.5),(65,1),(69,1)],[(69,2),(65,1),(None,1)],
                    [(65,1),(70,1),(69,1),(65,1)],[(64,1),(61,1),(57,1),(None,1)]][bar]
            s.phrase(t,phrase,0,57)
        elif 20<=bar<36:
            s.phrase(t,trio[i],4,61)
            if i>=8:s.phrase(t,trio[i],0,43,transpose=-12)
        else:
            # Alternate lower brass and high fife; both are never full-volume together.
            fife=(i//4)%2==1
            s.phrase(t,theme[i],1 if fife else 0,48 if fife else 62,transpose=12 if fife else 0)
            if fife:note(t,2.7,0,chord[1],36)
    return dict(id='klassisch',title='Zwischen den Fronten',bpm=112,bars=64,beats=256,
                instrumentation='Feldtrommel, grosse Trommel, Piccolofloete, Trompete, Horn, Klarinette, Posaune und Tuba',
                programs={0:(56,76,51),1:(72,55,76),2:(60,55,42),3:(58,75,61),4:(71,72,68),5:(57,57,35),9:(48,70,64)},
                notes=s.notes,expression=s.expression,reverb=.40)


def fantasy():
    s=Score(120202);note=s.note
    # 56 bars: a dark D-minor procession, broad horn theme and a restrained lament.
    a=[(38,[50,57,62]),(38,[53,57,62]),(34,[53,58,62]),(34,[50,53,58]),
       (43,[55,58,62]),(39,[51,55,58]),(33,[52,57,61]),(33,[52,57,61]),
       (38,[50,57,62]),(41,[53,57,60]),(36,[52,55,60]),(34,[53,58,62]),
       (43,[55,58,62]),(39,[51,55,58]),(33,[52,57,61]),(33,[52,57,61])]
    b=[(34,[53,58,62]),(41,[53,57,60]),(36,[52,55,60]),(43,[55,58,62]),
       (38,[53,57,62]),(39,[51,55,58]),(34,[50,53,58]),(33,[52,57,61]),
       (34,[53,58,62]),(41,[53,57,60]),(43,[55,58,62]),(39,[51,55,58]),
       (38,[50,57,62]),(34,[50,53,58]),(33,[52,57,61]),(33,[52,57,61])]
    theme=[[(62,1.5),(57,.5),(65,2)],[(64,1),(62,2),(None,1)],
           [(65,1),(70,2),(69,1)],[(65,2),(62,1),(None,1)],
           [(67,1.5),(62,.5),(70,2)],[(67,1),(63,2),(None,1)],
           [(64,1.5),(61,.5),(69,2)],[(68,1),(64,1),(61,1),(None,1)],
           [(62,2),(69,1),(74,1)],[(72,2),(69,1),(65,1)],
           [(67,2.5),(64,.5),(60,1)],[(65,1),(62,2),(None,1)],
           [(67,1.5),(70,.5),(74,2)],[(75,1),(70,1),(67,1),(63,1)],
           [(64,2),(61,1),(57,1)],[(61,2.5),(None,1.5)]]
    lament=[[(70,2),(65,1),(62,1)],[(69,2.5),(65,.5),(60,1)],
            [(67,1.5),(64,.5),(60,2)],[(62,1),(67,2),(None,1)],
            [(65,2),(62,1),(57,1)],[(63,1),(67,2),(70,1)],
            [(65,2),(62,1),(58,1)],[(61,3),(None,1)],
            [(70,2),(74,1),(77,1)],[(76,2),(72,1),(69,1)],
            [(74,1.5),(70,.5),(67,2)],[(75,1),(70,1),(67,1),(None,1)],
            [(69,2),(65,1),(62,1)],[(65,1),(62,2),(None,1)],
            [(64,2),(61,1),(57,1)],[(61,3),(None,1)]]
    for bar in range(56):
        t=bar*4
        if bar<4:chords=a;i=bar
        elif bar<20:chords=a;i=bar-4
        elif bar<36:chords=b;i=bar-20
        elif bar<52:chords=a;i=bar-36
        else:chords=a;i=bar-40
        bass,chord=chords[i]
        middle=20<=bar<36;build=36<=bar<52
        for pitch in chord:note(t,3.9,0,pitch+(12 if middle else 0),43 if middle else 54)
        s.swell(t,0,63 if middle else 72,80 if middle else 94)
        note(t,3.85,2,bass-12,57 if build else 50)
        # Eight-note lower-string pulse: 3+3+2 accents under a broad, slow melody.
        pattern=[bass,bass+7,bass,bass,bass+7,bass,bass+12,bass+7]
        if middle:
            note(t,1.75,1,bass,48);note(t+2,1.75,1,bass+7,45)
        else:
            for k,pitch in enumerate(pattern):note(t+k*.5,.34,1,pitch,(66 if k in [0,3,6] else 45)+(5 if build else 0))
        if not middle or bar%4==0:
            note(t,1.1,6,bass if bass>=36 else bass+12,69 if build else 54)
            if bar%2==1:note(t+2.5,.65,6,45,43);note(t+3.5,.6,6,38,40)
        if not middle:
            note(t,.35,9,35,49 if build else 37)
            if bar%4==3:
                for k in range(4):note(t+3+k*.25,.3,6,45,30+k*7)
        if bar in [4,20,36,44,52]:note(t,.8,9,49,32 if bar==20 else 42)
        if build:
            for pitch in [chord[0]+12,chord[2]+12]:note(t,3.75,7,pitch,38)
            s.swell(t,7,52,83)
        if bar<4:
            # State a serious low horn motif immediately; no pastoral flute intro.
            s.phrase(t,[[(50,2),(57,1),(53,1)],[(52,1),(50,2),(None,1)],
                        [(53,2),(58,1),(57,1)],[(53,3),(None,1)]][bar],3,67)
        elif middle:
            s.phrase(t,lament[i],10,55,gate=.94)
            if i%4==0:note(t,3.6,3,chord[1],43)
            if i%4==2:note(t+1,2.7,5,chord[0],47)
        else:
            s.phrase(t,theme[i],3,75 if build else 68,gate=.94)
            if build and i%4 in [0,2]:s.phrase(t,theme[i],4,44,transpose=-12,gate=.9)
            elif i%4==3:note(t,2.8,5,chord[1]-12,42)
    return dict(id='fantasy',title='Heerzug der Schatten',bpm=84,bars=56,beats=224,
                instrumentation='Tiefe Streicher, Celli, Kontrabaesse, Hoerner, Posaunen, Fagott, Oboe, Pauken und grosse Trommel',
                programs={0:(48,70,42),1:(42,83,72),2:(43,73,60),3:(60,91,53),4:(57,57,77),5:(70,61,29),6:(47,85,63),7:(44,46,71),9:(48,58,64),10:(68,66,34)},
                notes=s.notes,expression=s.expression,reverb=.72)


def main():
    records=[];SOURCES.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(prefix='conquest-war-music-') as tmp:
        for score in [classic(),fantasy()]:
            style=score['id'];duration=score['beats']*60/score['bpm']
            midi_path=SOURCES/f'{style}-v2.mid';midi_path.write_bytes(midi(score))
            wav=Path(tmp)/f'{style}.wav'
            subprocess.run([str(SYNTH),'-ni','-g','.65','-r',str(SR),'-o','synth.reverb.active=1',
                            '-o',f"synth.reverb.room-size={score['reverb']}",'-o','synth.reverb.damp=.58',
                            '-o','synth.reverb.level=.24','-o','synth.chorus.active=0',
                            '-F',str(wav),str(FONT),str(midi_path)],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
            raw,rate=sf.read(wav,always_2d=True);assert rate==SR
            start=round(duration*SR);samples=raw[start:start+round(duration*SR)].copy()
            edge=round(.004*SR);samples[:edge]*=np.linspace(0,1,edge)[:,None];samples[-edge:]*=np.linspace(1,0,edge)[:,None]
            source=Path(tmp)/f'{style}-loop.wav';sf.write(source,samples,SR,subtype='FLOAT')
            out=OUT/f'music-{style}-v2.ogg'
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(source),
                            '-af',f'highpass=f=48,lowpass=f=9200,loudnorm=I=-20:TP=-7.2:LRA=9,aresample={SR},afade=t=in:d=0.015,afade=t=out:st={duration-.025}:d=0.025',
                            '-ar',str(SR),'-c:a','libvorbis','-q:a','5',str(out)],check=True)
            y,_=sf.read(out,always_2d=True);assert np.isfinite(y).all() and np.max(abs(y))<.55
            record={'id':style,'title':score['title'],'file':out.name,'duration':len(y)/SR,'bars':score['bars'],'bpm':score['bpm'],
                    'composition':'Original Conquest composition; melody, harmony and arrangement in build_conquest_music.py',
                    'instrumentation':score['instrumentation'],'instruments':'GeneralUser GS 2.0.3 by S. Christian Collins',
                    'license':'Original composition; GeneralUser GS License v2.0 permits rendered music',
                    'source':'https://schristiancollins.com/generaluser.php','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),
                    'bytes':out.stat().st_size,'peak':float(np.max(abs(y))),'rms':float(np.sqrt(np.mean(y*y)))}
            records.append(record);print(json.dumps(record,ensure_ascii=False),flush=True)
    (OUT/'music-sources.json').write_text(json.dumps(records,indent=2,ensure_ascii=False)+'\n','utf-8')

if __name__=='__main__':main()
