"""Offline STAT 501 source inventory, review snapshots and lossless export."""
from pathlib import Path
from collections import Counter
import argparse
import hashlib
import json
import re
import zipfile
from difflib import unified_diff
from urllib.parse import urljoin
import yaml
from check_textbooks import load_yaml, scan_provenance

ROOT = Path(__file__).resolve().parents[2]
COURSE = 'regression-analysis'
WORK = ROOT.parent / 'work/课程制作' / COURSE
MANIFEST = ROOT / f'docs/course-collection/manifests/{COURSE}.yaml'
BOOK = ROOT / f'data/textbooks/{COURSE}.yaml'
DIRECTIONS = ('fidelity', 'mathematics', 'language')


def sha(data):
    return hashlib.sha256(data if isinstance(data, bytes) else data.encode()).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf8', newline='\n')


def extract(source, chapter, out):
    from bs4 import BeautifulSoup
    archive = ROOT / source['local_archive']
    require(sha(archive.read_bytes()) == source['sha256'], '原件快照哈希不匹配')
    with zipfile.ZipFile(archive) as z:
        raw = z.read(chapter['source_locator'])
    local = archive.parent / chapter['source_locator']
    require(raw == local.read_bytes(), '本地 HTML 与锁定快照不一致')
    main = BeautifulSoup(raw.decode('utf8'), 'html.parser').select_one('main#quarto-document-content')
    require(main is not None, '正文容器缺失')
    for n in main.select('nav,script,style,button,.visually-hidden,.screen-reader-only'):
        n.decompose()
    # Preserve DOM order, original list starts, nested markup and exact code.
    data = {'source_sha256': sha(raw), 'locator': chapter['source_locator']}
    for key, selector in [('headings','h1,h2,h3,h4,h5,h6'), ('paragraphs','p,summary,figcaption'),
                          ('code','pre'), ('tables','table'), ('lists','ol,ul'),
                          ('links','a[href]:not([aria-hidden])'), ('images','img'), ('media','iframe')]:
        rows = data[key] = []
        for node in main.select(selector):
            row = dict(line=node.sourceline, tag=node.name, text=node.get_text())
            if key == 'lists':
                row.update(start=int(node.get('start',1)), type=node.get('type'), items=[
                    li.get_text() for li in node.find_all('li', recursive=False)])
            if key == 'tables':
                row['cells'] = [[cell.get_text() for cell in tr.select('th,td')] for tr in node.select('tr')]
            if key in ('images','media','links'):
                src = node.get('src') or node.get('href')
                row['url'] = urljoin(chapter['source_url'], src)
                if key == 'images':
                    asset = local.parent / src
                    row.update(alt=node.get('alt'), src=src, sha256=sha(asset.read_bytes()))
            rows.append(row)
    data['math'] = re.findall(r'\\\(.*?\\\)|\\\[.*?\\\]|\\begin\{align\*?\}.*?\\end\{align\*?\}', main.get_text(), re.S)
    require(len(data['math']) >= len(main.select('span.math')), '数学区未完整提取')
    save(out/'inventory.json', data)
    # Keep the full fragment as a reference. Plain-text previews lose inline markup.
    (out/'source.html').write_bytes(str(main).encode())
    (out/'source.txt').write_bytes(main.get_text().encode())
    print({k:len(v) for k,v in data.items() if isinstance(v,list)})
    return data


def segments(body):
    lines = body.splitlines(keepends=True)
    fence = None
    starts = []
    for i, line in enumerate(lines):
        if fence:
            if re.fullmatch(fence + r'\s*',line):
                fence = None
            continue
        match = re.match(r'^\s{0,3}(`{3,}|~{3,})', line)
        if match:
            fence = match[1][0] + '{%d,}' % len(match[1])
        elif line.startswith('## '):
            starts.append(i)
    require(starts and starts[0] == 0 and not fence, '缺少起始二级标题或代码围栏未闭合')
    return [dict(title=lines[i][3:].strip(), line=i+1, sha256=sha(''.join(lines[i:j])))
            for i,j in zip(starts, starts[1:]+[len(lines)])]


def snapshot(body, inventory, out):
    require(not body.startswith('\ufeff') and '\r' not in body and body.endswith('\n'), '请使用 UTF-8 无 BOM、LF 及末尾换行')
    problems = scan_provenance(body)
    require(not problems, problems)
    parts = segments(body)
    source_parts = [h for h in inventory['headings'] if h['tag']=='h2']
    require(len(parts)==len(source_parts), '二级标题数量变化，先核实来源')
    for part, h in zip(parts, source_parts):
        part.update(source_line=h['line'], source_title=h['text'])
    code = re.findall(r'(?ms)^```[^\n]*\n(.*?)\n```',body)
    require(code==[c['text'].rstrip('\n') for c in inventory['code']], '代码内容或顺序变化')
    figures = re.findall(r'reader-figure src="([^"]+)"',body)
    require(len(figures)==len(inventory['images']), '图片数量不一致')
    for name, img in zip(figures,inventory['images']):
        require(Path(name).name==name and sha((ROOT/'assets/images/course-reader'/name).read_bytes())==img['sha256'],name)
    report = dict(manuscript_sha256=sha(body), inventory_sha256=sha(json.dumps(inventory,sort_keys=True)), parts=parts)
    normalized = re.sub(r'(?ms)^```.*?^```','',body)
    report['counts'] = dict(formulas=len(re.findall(r'\$\$.*?\$\$|\$[^$\n]+\$', normalized,re.S)),
                            tables=len(re.findall(r'(?m)^\|[ :|-]*---[ :|-]*\|\s*$',normalized)),
                            code=len(code), figures=len(figures), exercises=body.count('reader-exercise source='))
    report['links'] = re.findall(r'\]\((https?://[^)]+)\)', normalized)
    report['source_links_to_check'] = sorted({x['url'] for x in inventory['links']+inventory['media']} - set(report['links']))
    # Compare mathematical content independently of Chinese word order and sentence punctuation.
    def norm(text):
        return re.sub(r'\s+', '', text).replace('−','-').replace('×',r'\times').replace('aligned','align').rstrip('.,')
    original = [norm(x[2:-2] if x.startswith((r'\(',r'\[')) else x) for x in inventory['math']]
    # Quarto prints literal numeric percentages. KaTeX requires an escaped percent sign.
    original = [re.sub(r'(?<=\d)%(?=\)?$)', r'\\%', x) for x in original]
    # The source uses mbox for the upright expectation symbol, unsupported in KaTeX.
    original = [x.replace(r'\mbox{E}(', r'\text{E}(') for x in original]
    translated = [norm(x[1]) for x in re.findall(r'(\$\$?)(.*?)\1',normalized,re.S)]
    report['formula_diff'] = [list((a-b).elements()) for a,b in [
        (Counter(original),Counter(translated)), (Counter(translated),Counter(original))]]
    original_rows = [[norm(x) for x in row] for t in inventory['tables'] for row in t['cells']]
    rows = [[norm(x.replace('**','')) for x in line.strip('|').split('|')]
            for line in normalized.splitlines() if line.startswith('|') and not re.fullmatch(r'[ |:-]+',line)]
    report['table_rows_match'] = rows == original_rows
    report['heading_levels_match'] = [int(x['tag'][1]) for x in inventory['headings'][1:]] == [
        len(x) for x in re.findall(r'^(#{2,6}) ',normalized,re.M)]
    glossary = load_yaml(ROOT/'docs/course-collection/stat501-terms.yaml')
    terms = {t['english']:body.count(t['preferred']) for t in glossary}
    save(out/'terms.json',terms)
    previous = out/'current.json'
    if previous.exists():
        old = json.loads(previous.read_bytes())
        if old['manuscript_sha256'] != sha(body):
            changed = [x['title'] for x in parts if x['sha256'] not in {o['sha256'] for o in old['parts']}]
            print('全文审批失效，需复查',changed)
            prior = (out/(old['manuscript_sha256']+'.md')).read_text(encoding='utf8')
            diff = unified_diff(prior.splitlines(True),body.splitlines(True),fromfile=old['manuscript_sha256'],tofile=sha(body))
            (out/(sha(body)+'.diff')).write_bytes(''.join(diff).encode())
    save(previous,report)
    (out/(sha(body)+'.md')).write_bytes(body.encode())
    print(sha(body),report['counts'])
    return report


def approved(report, review):
    decision = load_yaml(review/'approval.yaml')
    require(decision['snapshot']==report, '复核快照过期')
    require(not any(report['formula_diff']) and report['table_rows_match'] and report['heading_levels_match'], '公式、表格或标题结构差异未解决')
    for direction in DIRECTIONS:
        record = decision['reviews'][direction]
        evidence = (review/record['file']).read_bytes()
        require(record['status']=='passed' and record['sha256']==sha(evidence)
                and decision['reviewed_base'] in evidence.decode(), direction)
    if decision['reviewed_base'] != report['manuscript_sha256']:
        delta = (review/decision['delta']['file']).read_bytes()
        require(sha(delta)==decision['delta']['sha256'] and report['manuscript_sha256'] in delta.decode()
                and decision['delta']['status']=='passed', '修订未复核')
    require(decision['sections']=={p['sha256']:dict.fromkeys(DIRECTIONS,'passed') for p in report['parts']},
            '有分段结论缺失或过期')
    require(decision['open_blockers']==[] and decision['assets']=='ALLOWED', '存在阻断项或图件未核准')
    return decision


def export(body, chapter, source, review, report):
    decision = approved(report, review)
    require(all(source['rights'][k]=='ALLOWED' for k in ['translation','public_distribution']), '来源未授权')
    slug = chapter['id']
    require(chapter['translation']==dict(status='approved',manuscript_sha256=sha(body))
            and chapter['publication']['status']=='published'
            and all(chapter['review'][k]=='passed' for k in DIRECTIONS), '请先核准 manifest')
    book = load_yaml(BOOK)
    require(not any(x['slug']==slug for x in book['chapters']), '仅允许追加新课')
    entry = dict(slug=slug,manifest_id=slug,published=decision['date'],title=decision['title'],description=decision['description'],body=body)
    old = BOOK.read_text(encoding='utf8')
    new = re.sub(r"(?m)^published: .+$", "published: '"+decision['date']+"'", old, count=1)
    new = new.rstrip('\n')+'\n'+yaml.safe_dump([entry],allow_unicode=True,sort_keys=False,width=110)
    book['published'] = decision['date']
    book['chapters'].append(entry)
    require(yaml.safe_load(new)==book, 'YAML 回读差异')
    BOOK.write_bytes(new.encode())


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['extract','snapshot','export'])
    parser.add_argument('slug')
    args = parser.parse_args()
    manifest = load_yaml(MANIFEST)
    ch = next(c for c in manifest['chapters'] if c['id']==args.slug)
    src = next(s for s in manifest['sources'] if s['id']==ch['source_id'])
    inv = extract(src,ch,WORK/'提取结果'/args.slug/'audit')
    if args.action!='extract':
        manuscript = (WORK/'译稿'/args.slug/(args.slug+'.md')).read_bytes().decode()
        reviews = WORK/'审校'/args.slug
        snap = snapshot(manuscript,inv,reviews)
        if args.action=='export':
            export(manuscript,ch,src,reviews,snap)
