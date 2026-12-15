PPM = 1_000_000

def _integer(value, name):
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f'{name} must be an integer')
    return value

def normalize_rect_ppm(rect):
    r = {k: max(0, min(PPM, _integer(rect[k], k))) for k in ('x0','y0','x1','y1')}
    if r['x1'] <= r['x0'] or r['y1'] <= r['y0']:
        raise ValueError('Rectangle must have positive area')
    return r

def rect_to_pixel_box(rect, width, height):
    _integer(width, 'width'); _integer(height, 'height')
    if width <= 0 or height <= 0: raise ValueError('Page dimensions must be positive')
    r = normalize_rect_ppm(rect)
    x, y = r['x0']*width//PPM, r['y0']*height//PPM
    return {'x': x, 'y': y, 'width': (r['x1']*width+PPM-1)//PPM-x, 'height': (r['y1']*height+PPM-1)//PPM-y}

def rects_intersect_ppm(a,b):
    a,b=normalize_rect_ppm(a),normalize_rect_ppm(b)
    return a['x0']<b['x1'] and a['x1']>b['x0'] and a['y0']<b['y1'] and a['y1']>b['y0']

def ahash64(samples):
    if len(samples)!=64: raise ValueError('aHash requires exactly 64 luma samples')
    for s in samples:
        _integer(s,'sample')
        if not 0<=s<=255: raise ValueError('Luma samples must be between 0 and 255')
    avg=sum(samples)//64; bits=0
    for s in samples: bits=(bits<<1)|(s>avg)
    return f'{bits:016x}'

def hamming64(a,b):
    import re
    if not re.fullmatch('[0-9a-f]{1,16}',a) or not re.fullmatch('[0-9a-f]{1,16}',b): raise ValueError('Hashes must be lowercase hexadecimal')
    return (int(a,16)^int(b,16)).bit_count()

def audit_export_plan(pages):
    issues=[]
    for p in sorted(pages,key=lambda p:p['id']):
        if p['width']<=0 or p['height']<=0: issues.append(dict(rule_id='PAGE_GEOMETRY_INVALID',severity='CRITICAL',page_id=p['id'],subject_id=p['id'],description='Page dimensions must be positive.'))
        for w in p.get('ocrWords',[]):
            if w.get('includeInTextLayer',False):
                for r in p.get('redactions',[]):
                    if rects_intersect_ppm(w['rect'],r['rect']): issues.append(dict(rule_id='OCR_REDACTION_COLLISION',severity='CRITICAL',page_id=p['id'],subject_id=w['id'],description='An OCR word selected for the text layer intersects a redaction.'))
    return sorted(issues,key=lambda i:(i['rule_id'],i['page_id'],i['subject_id']))
