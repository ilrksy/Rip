"""Measure the painted edges of the local profile borders. Requires Pillow and numpy."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'src/story/collectibles.json').read_text())
bounds = {}
for row in catalog['items']:
    if row[1] != 'border':
        continue
    name = row[2]
    layers = []
    for layer in row[4].split(','):
        edge, key = layer[0], layer[1:13]
        image = Image.open(root / 'public/assets/decor/still' / (key+'.webp'))
        # Short side panels are corner extensions. Their baseline is the same
        # as the foreground panel with the matching source height.
        if edge == 's' and image.height < image.width:
            edge = 'u' if image.height > 230 else 'd'
        if edge in 'tu' and image.height < 230 and name != 'Bunny Bliss':
            edge = 'd' if edge == 'u' or name == 'Moonflowers Noir' else 'b'
        if edge == 's':
            layers.append([key, edge, 0, 1])
            continue
        alpha = np.asarray(image.convert('RGBA'))[:, :, 3]
        if edge in 'bd':
            alpha = alpha[::-1]
        inset = round(image.width * .09)
        inner = np.where(alpha[:,inset:-inset] > 55)[0]
        outer = np.where(alpha > 55)[0]
        top = max(0, np.quantile(outer, .001)-3)
        bottom = np.quantile(inner if len(inner) else outer,.997)+1
        # Some transparent shadows continue far past the visible seam.
        if image.height > 230 and edge in 'tu':
            bottom = min(bottom, image.height-173 if image.height>=246 else 160)
        if image.height < 230 and edge in 'bd':
            bottom = min(bottom,image.height-75)
        if name.startswith('Crystals') and edge == 'b':
            bottom = image.height-109
        if name=='Lofi Skyline':
            bottom=image.height
        layers.append([key,edge, float(max(1,bottom)), image.height, float(top)])
    # Related layers share a coordinate system, e.g. the dragon's head and body.
    for layer in layers:
        if layer[1]=='s':
            continue
        key,edge,bottom,h,top=layer
        group='tu' if edge in 'tu' else 'bd'
        base=next((b[2] for b in layers if b[1] in group and b[3]==h),bottom)
        layer[2]=base
    groups={}
    for group,cap in [('tu',.205),('bd',.156)]:
        edges=[v for v in layers if v[1] in group]
        if not edges:
            continue
        extent=max(1,max(v[2]-v[4] for v in edges))
        groups[group[0]]=round(min(cap,extent/600)*100,2)
        for key,edge,bottom,height,_ in edges:
            bounds[key]=[edge,round(100*bottom/height,3),round(height/extent,4)]
    bounds['frame:'+row[0]]=[groups.get('t',0),groups.get('b',0)]
(root/'src/story/frame-bounds.json').write_text(json.dumps(bounds,indent=1)+'\n')
