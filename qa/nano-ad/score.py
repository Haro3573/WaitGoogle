"""Score the Nano ad-description QA. Usage: python3 qa/nano-ad/score.py qa/nano-ad/results.json > qa/nano-ad/RESULTS.md

Modes, all with the ad image: both = frame text + OCR (the extension today), ocr = OCR text only, frame = frame text only,
plain = no text.
"Noisy" ads are those whose frame text has three or more fragment lines (four letters or fewer, e.g. "NE", "Fote"),
the confusing context real ad text can carry."""
import json, re, sys, statistics

rows = [r for r in json.load(open(sys.argv[1])) if not r.get('error')]
nums = lambda t: [n.replace(',', '.') for n in re.findall(r'\d+(?:[.,]\d+)?', t or '')]
MODES = [('both', 'Frame text + OCR'), ('ocr', 'OCR + Nano'), ('frame', 'Frame text only'), ('plain', 'Plain Nano (image only)')]

def score(text, case):
    low = (text or '').lower()
    must = case['must'] or []
    hits = [any(alt in low for alt in group) for group in must]
    truth = set(case['numbers']) if case['numbers'] is not None else set(nums(case['truthText']))
    return {'recall': sum(hits) / len(must) if must else 1.0, 'missed': [g[0] for g, h in zip(must, hits) if not h],
            'invented': sorted({n for n in nums(text) if n not in truth}), 'wrong': [w for w in case['mustNot'] or [] if w in low],
            'junk': bool(re.search(r'[　-鿿‍]|</?json|\}\$', text or '', re.I)), 'empty': not (text or '').strip()}

def noisy(r):
    return sum(1 for line in r.get('frameText') or [] if len(re.sub(r'[^A-Za-z]', '', line)) <= 4) >= 3

def table(subset, title):
    print(f'\n**{title}** ({len(subset)} ads)\n')
    print('| Mode | Mean recall | All facts | Invented numbers | Wrong statements | Junk characters | Median time |')
    print('|---|---|---|---|---|---|---|')
    for key, name in MODES:
        s = [score(r[key]['raw'], r['case']) for r in subset if key in r]
        if not s: continue
        ms = [r[key]['ms'] for r in subset if key in r]
        print(f'| {name} | {statistics.mean(x["recall"] for x in s):.0%} | {sum(x["recall"] == 1 for x in s)}/{len(s)} | '
              f'{sum(bool(x["invented"]) for x in s)} | {sum(bool(x["wrong"]) for x in s)} | {sum(x["junk"] for x in s)} | {statistics.median(ms) / 1000:.1f} s |')

print('# Nano ad-description QA results\n')
print(f'{len(rows)} real ads: {sum(r["source"] == "captured" for r in rows)} captured from live pages and the Ads Transparency Center, '
      f'{sum(r["source"] == "AdImageNet" for r in rows)} from AdImageNet (labels in adimagenet/labels.json). Real Gemini Nano with the production '
      'prompt; scores are on Nano\'s raw output. For AdImageNet ads, the dataset\'s own text stands in for the frame text.')
table(rows, 'All ads')
table([r for r in rows if noisy(r)], 'Ads whose frame text is noisy')
table([r for r in rows if not noisy(r)], 'Ads with clean frame text')

print('\n## Per ad\n')
for r in rows:
    print(f'### {r["id"]} ({r["kind"]}{", noisy frame text" if noisy(r) else ""})\n')
    print(f'- Frame text: {" / ".join(r.get("frameText") or []) or "(none)"}')
    print(f'- OCR: {" / ".join(r.get("ocrText") or []) or "(none)"}')
    for key, name in MODES:
        if key not in r: continue
        s = score(r[key]['raw'], r['case'])
        flags = ', '.join(filter(None, [f'missed {s["missed"]}' if s['missed'] else '', f'invented {s["invented"]}' if s['invented'] else '',
                                        f'wrong {s["wrong"]}' if s['wrong'] else '', 'junk' if s['junk'] else ''])) or 'ok'
        print(f'- {name}: "{r[key]["raw"]}" ({r[key]["ms"] / 1000:.1f} s; {flags})')
    print()
