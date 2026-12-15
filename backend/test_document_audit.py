import json, unittest
from pathlib import Path
from backend.document_audit import *
class Vectors(unittest.TestCase):
    def test_vectors(self):
        v=json.loads((Path(__file__).parent/'golden_vectors.json').read_text())
        for x in v['pixelBoxes']: self.assertEqual(rect_to_pixel_box(x['rect'],x['width'],x['height']),x['expected'])
        for x in v['intersections']: self.assertEqual(rects_intersect_ppm(x['a'],x['b']),x['expected'])
        self.assertEqual(ahash64(list(range(64))),v['hashes'][0]['expected'])
        self.assertEqual(hamming64('0','ffffffffffffffff'),64)
    def test_audit(self):
        r={'x0':0,'y0':0,'x1':1,'y1':1}
        p={'id':'p','width':1,'height':1,'redactions':[{'rect':r}],'ocrWords':[{'id':'w','rect':r,'includeInTextLayer':True}]}
        self.assertEqual(audit_export_plan([p])[0]['rule_id'],'OCR_REDACTION_COLLISION')
