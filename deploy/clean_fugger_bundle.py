"""Derive a clean game template without changing the supplied original."""
import argparse,json,re,zipfile
from pathlib import Path
def clean(source,target):
    source=Path(source).resolve();target=Path(target).resolve()
    if source==target:raise ValueError('Source and output must differ; keep the supplied original.')
    removed=[]
    with zipfile.ZipFile(source) as before,zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as after:
        cd_default=before.read('cd/FUGGER2/CONFIG/CONFIG.DAT')
        installed=before.read('CONFIG/CONFIG.DAT')
        assert len(installed)==len(cd_default)==633,'Unknown Fugger configuration format'
        # Five 48-byte manual-save descriptions follow the display-mode byte.
        # Keep the working graphics/CD/media settings; raw CD defaults target
        # a different icon installation and enable unavailable startup movies.
        default=bytearray(installed);default[1:241]=cd_default[1:241]
        assert set(re.findall(rb'[ -~]{4,}',installed[241:]))<={b'D:\\FUGGER2'},'Unexpected text outside known save catalog'
        for entry in before.infolist():
            name=entry.filename.upper()
            if re.fullmatch(r'CONFIG/GAME\d+\.DAT',name) or name.endswith(('.SAV','.SV2')):
                removed.append(entry.filename);continue
            after.writestr(entry,default if name=='CONFIG/CONFIG.DAT' else before.read(entry))
    with zipfile.ZipFile(target) as result:
        if result.testzip():raise ValueError('Incomplete clean game bundle')
        assert result.read('CONFIG/CONFIG.DAT')==default
        assert result.read('CONFIG/CONFIG.DAT')[1:241]==result.read('cd/FUGGER2/CONFIG/CONFIG.DAT')[1:241]
        assert not any(re.fullmatch(r'CONFIG/GAME\d+\.DAT',p.upper()) or p.upper().endswith(('.SAV','.SV2')) for p in result.namelist())
    return {'removed_template_saves':removed,'configuration':'working DOS settings with empty CD save catalog','cleared_catalog_range':[1,241],'original_unchanged':True}
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source');parser.add_argument('target');args=parser.parse_args()
    print(json.dumps(clean(args.source,args.target)))
