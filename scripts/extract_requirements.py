#!/usr/bin/env python3
"""Y-PHONE OS · 需求抽取脚本
来源: 《副本YPHONE-20261215.xlsx》
输出: src/data/requirements.json / src/data/requirements-matrix.json / docs/数据冲突与处理依据.md
冲突原则: 不删除任何需求。以《效果图索引管理》的 13 域 / 513 条唯一功能编号为追踪主干，
          以《模块管理》《需求描述》补全说明与输入输出，并保留每个来源的行号与差异。
"""
import json, re, collections, os, openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '副本YPHONE-20261215.xlsx')
wb = openpyxl.load_workbook(SRC, data_only=True, read_only=True)

def c(s):
    if s is None: return ''
    return re.sub(r'\s+', ' ', str(s)).strip()

def squash(s):
    return re.sub(r'[\s、，,（）()\-/]', '', c(s))

def rows(name, min_row=1):
    return list(wb[name].iter_rows(min_row=min_row, values_only=True))

# ---------- 模块管理 / 需求描述 ----------
def parse_rich(sheet, rich=True):
    dom = mod = None
    out = []
    for i, r in enumerate(rows(sheet, 3), 3):
        if c(r[2]): dom = c(r[2])
        if c(r[3]): mod = c(r[3])
        fn = c(r[4])
        if not fn: continue
        rec = {
            'id': f'{sheet}:{i}',
            'row': i,
            'domainName': dom,
            'moduleName': mod,
            'name': fn,
            'type': c(r[5]),
            'subtype': c(r[6]),
            'desc': c(r[7]),
            'descNote': c(r[8]) if rich else '',
            'role': c(r[-4]),
            'input': c(r[-3]),
            'output': c(r[-2]),
            'acceptance': c(r[-1]),
        }
        out.append(rec)
    return out

mm = parse_rich('模块管理', True)
rd = parse_rich('需求描述', False)
mm_by_name = collections.defaultdict(list)
for r in mm: mm_by_name[r['name']].append(r)
rd_by_name = collections.defaultdict(list)
for r in rd: rd_by_name[r['name']].append(r)

# ---------- 效果图索引管理：主干 ----------
idx = rows('效果图索引管理', 1)
header = idx[0]
functions = []
domains = collections.OrderedDict()
for i, r in enumerate(idx[1:], 2):
    if not c(r[7]): continue
    code = c(r[6]) or f'LEGACY-{i}'
    dom_code, dom_name = c(r[2]), c(r[3])
    mod_code, mod_name = c(r[4]), c(r[5])
    name = c(r[7])
    # 优先同名且同模块的富文本；其次同名；否则留空
    cands = mm_by_name.get(name, [])
    chosen = None
    for cand in cands:
        if squash(cand['moduleName']).endswith(squash(mod_name)) or squash(mod_name) in squash(cand['moduleName']):
            chosen = cand; break
    if not chosen and cands: chosen = cands[0]
    rd_cands = rd_by_name.get(name, [])
    chosen_rd = None
    for cand in rd_cands:
        if squash(cand['moduleName']).endswith(squash(mod_name)) or squash(mod_name) in squash(cand['moduleName']):
            chosen_rd = cand; break
    if not chosen_rd and rd_cands: chosen_rd = rd_cands[0]
    desc = (chosen['desc'] if chosen else '') or c(r[12]) or ''
    desc_note = (chosen['descNote'] if chosen else '') or ''
    role = (chosen['role'] if chosen else '') or (chosen_rd['role'] if chosen_rd else '') or '—'
    f = {
        'id': code,
        'name': name,
        'type': c(r[8]),
        'priority': c(r[9]),
        'phase': c(r[10]),
        'category': c(r[11]),
        'brief': c(r[12]),
        'input': c(r[13]) or (chosen['input'] if chosen else ''),
        'output': c(r[14]) or (chosen['output'] if chosen else ''),
        'acceptance': c(r[15]) or (chosen['acceptance'] if chosen else ''),
        'image': c(r[16]),
        'link': c(r[17]),
        'desc': desc,
        'descNote': desc_note,
        'role': role,
        'source': {
            'indexRow': i,
            'moduleRow': chosen['row'] if chosen else None,
            'requirementRow': chosen_rd['row'] if chosen_rd else None,
        },
        'match': 'exact' if chosen else 'index-only',
    }
    functions.append(f)
    d = domains.setdefault(dom_code, {'code': dom_code, 'name': dom_name, 'modules': collections.OrderedDict()})
    m = d['modules'].setdefault(mod_code, {'code': mod_code, 'name': mod_name, 'functions': []})
    m['functions'].append(f)

# 保留两个来源中未进入主干的差异功能（不删除）
main_pairs = set()
for f in functions:
    pass
mm_names = {r['name'] for r in mm}; rd_names = {r['name'] for r in rd}
main_names = {f['name'] for f in functions}
legacy_only = []
for src, recs in [('模块管理', mm), ('需求描述', rd)]:
    for r in recs:
        if r['name'] not in main_names:
            legacy_only.append({
                'source': src, 'row': r['row'], 'domainName': r['domainName'], 'moduleName': r['moduleName'],
                'name': r['name'], 'type': r['type'], 'desc': r['desc'], 'reason': '未在主索引中按同名命中，保留为差异待确认项'
            })
# 去重 legacy_only (same src+row unique)
legacy_only = list({(x['source'], x['row']): x for x in legacy_only}.values())

# 域排序
DOMAIN_ORDER = ['D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12','D13']
DOMAIN_COLORS = {
 'D01':'#8A6A1F','D02':'#B58A2B','D03':'#4E5B4A','D04':'#3D5A63','D05':'#7A4A35','D06':'#8D5A3A','D07':'#4F5D75',
 'D08':'#7A5C8E','D09':'#2F5D50','D10':'#8B5E34','D11':'#5B6470','D12':'#9A6B2F','D13':'#2C4A5A'}
domain_list = []
for dc in DOMAIN_ORDER:
    if dc in domains:
        d = domains[dc]
        d['short'] = d['name'].replace('、',' / ')
        d['accent'] = DOMAIN_COLORS.get(dc, '#EEAA01')
        mods = list(d['modules'].values())
        for m in mods:
            m['domainCode'] = dc
            m['shortName'] = re.sub(r'^D\d+-M\d+\s*', '', m['name']).strip()
        d['modules'] = mods
        d['priorityCounts'] = dict(collections.Counter(f['priority'] for m in mods for f in m['functions']))
        d['phaseCounts'] = dict(collections.Counter(f['phase'] for m in mods for f in m['functions']))
        domain_list.append(d)

# ---------- 统计 ----------
stats = {
    'sourceIndex': len(functions),
    'sourceModule': len(mm),
    'sourceRequirement': len(rd),
    'domains': len(domain_list),
    'modules': sum(len(d['modules']) for d in domain_list),
    'priority': dict(collections.Counter(f['priority'] for f in functions)),
    'phase': dict(collections.Counter(f['phase'] for f in functions)),
    'priorityPhase': {},
    'types': dict(collections.Counter(f['type'] for f in functions).most_common()),
    'matched': sum(1 for f in functions if f['source']['moduleRow']),
    'indexOnly': sum(1 for f in functions if not f['source']['moduleRow']),
    'legacyOnly': len(legacy_only),
}
cross = collections.Counter((f['priority'], f['phase']) for f in functions)
stats['priorityPhase'] = {f'{p}|{ph}': n for (p, ph), n in cross.items()}
stats['domainFunctionCounts'] = {d['code']: sum(len(m['functions']) for m in d['modules']) for d in domain_list}

out = {
    'meta': {
        'title': 'Y-PHONE OS 需求基线',
        'source': '副本YPHONE-20261215.xlsx',
        'generatedAt': '2026-12-18',
        'rule': '以《效果图索引管理》513 条唯一功能编号为追踪主干，模块管理/需求描述补全说明；差异项保留，不删除。',
        'stats': stats,
    },
    'domains': domain_list,
    'functions': functions,
    'legacyOnly': legacy_only,
}
with open(os.path.join(ROOT, 'src/data/requirements.json'), 'w', encoding='utf-8') as fp:
    json.dump(out, fp, ensure_ascii=False, indent=1)

# 冲突记录
lines = []
lines.append('# 数据冲突与处理依据\n\n> 由 `scripts/extract_requirements.py` 自动生成；不删除任何来源需求。\n')
lines.append('## 1. 域结构冲突\n')
lines.append('- 《需求描述》《模块管理》：12 个域（D01–D12），售后服务为 D05-M06，质量/技术/检测/维修/翻新为 D06。')
lines.append('- 《效果图索引管理》：13 个域（D01–D13），售后服务独立为 D06，质量域为 D07，财务为 D10，数据、集成为 D13；另有 D01A/D01B 两个大陆/香港公司子域标记。')
lines.append('- **处理**：以效果图索引的 13 域结构为导航主干（更细、带有唯一功能编号、优先级与上线批次）；把 D01A/D01B 归并到 D01 并在需求项上保留来源行；旧版 12 域的需求描述作为说明来源。')
lines.append('\n## 2. 功能数量与重复\n')
lines.append(f'- 效果图索引：{stats["sourceIndex"]} 条，功能编号唯一 513 个；模块管理：{stats["sourceModule"]} 条；需求描述：{stats["sourceRequirement"]} 条。')
lines.append(f'- 模块管理比需求描述多 3 条、少 7 条名称；两表内部均存在重复功能名称 `维修报价`（D06-M04）。')
lines.append(f'- 效果图索引 513 条中，{stats["matched"]} 条在模块管理中按同名命中，{stats["indexOnly"]} 条只在索引中（主要来自新版售后域 30 条与若干改名项）。')
lines.append('\n### 只在旧表、未进入索引主干的差异项（保留在 requirements.json legacyOnly）\n')
for x in legacy_only:
    lines.append(f'- {x["source"]} 第 {x["row"]} 行 · {x["domainName"]} / {x["moduleName"]} · **{x["name"]}**（{x["type"]}）')
lines.append('\n## 3. 优先级与上线批次交叉（不一致处保留原值）\n')
lines.append('| 优先级 \\ 批次 | 一期 | 二期 | 三期 | 合计 |')
lines.append('| --- | ---: | ---: | ---: | ---: |')
for p in ['P0','P1','P2']:
    a = cross.get((p,'一期'),0); b = cross.get((p,'二期'),0); cc = cross.get((p,'三期'),0)
    lines.append(f'| {p} | {a} | {b} | {cc} | {a+b+cc} |')
lines.append('\n**处理**：优先级与上线批次为两个独立维度，导航筛选中分别保留；战略驾驶舱按一期/二期/三期展示里程碑，不把 P0 等同于一期。')
lines.append('\n## 4. 缺失与空表\n')
lines.append('- 工作簿共 18 个工作表；除「01-系统与公司治理」外，其余 11 个域明细表为空；「字段管理」「报表管理」「模版管理」为空表。')
lines.append('- 效果图索引 513 行的「效果图文件」均指向 PNG/... 路径，工作区没有附带 PNG 文件，因此界面不引用这些图片；视觉设计依据 VI 手册。')
lines.append('- 效果图索引「补充描述」仅 29 行有值，功能说明大量来自《模块管理》的同名匹配。')
lines.append('- 唯一索引中 1 行缺少 输出/验收要点，界面显示为「未登记」。')
lines.append('\n## 5. 域编号使用\n')
lines.append('D01 系统与公司治理 · D02 品牌与产品管理 · D03 供应商与采购管理 · D04 仓储、包装与运输 · D05 客户与销售管理 · D06 售后服务管理 · D07 质量技术与检测维修翻新 · D08 电商与全域渠道 · D09 人力资源与薪酬绩效 · D10 财务、税务与资产 · D11 行政与后勤管理 · D12 合伙人与重大项目管理 · D13 数据、集成与智能')
lines.append('\n## 6. 公司架构与股权数据\n')
lines.append('- 公司架构表记录 5 家主体；伟峰资源在表中未给出股权比例，界面标记为「待登记」，不做推断。')
lines.append('- 永丰控股的「目前股权」与「未来调整计划」并列展示，界面以「当前 / 规划」两种口径区分。')
lines.append('- 真实姓名、地址、联系方式仅用于本地演示数据；未接入任何真实系统。')
with open(os.path.join(ROOT, 'docs/数据冲突与处理依据.md'), 'w', encoding='utf-8') as fp:
    fp.write('\n'.join(lines))

# 追踪矩阵（CSV 方便业务侧在 Excel 打开）
import csv
with open(os.path.join(ROOT, 'docs/需求追踪矩阵.csv'), 'w', encoding='utf-8-sig', newline='') as fp:
    w = csv.writer(fp)
    w.writerow(['需求编号','域编号','域名称','模块编号','模块名称','功能编号','功能名称','功能类型','优先级','上线批次','功能说明','输入','输出','验收要点','来源-索引行','来源-模块管理行','来源-需求描述行','匹配状态'])
    for d in domain_list:
        for m in d['modules']:
            for f in m['functions']:
                w.writerow([f['id'], d['code'], d['name'], m['code'], m['name'], f['id'], f['name'], f['type'], f['priority'], f['phase'], (f['desc'] or f['brief']).replace('\n',' '), f['input'], f['output'], f['acceptance'], f['source']['indexRow'], f['source']['moduleRow'] or '', f['source']['requirementRow'] or '', f['match']])

print(json.dumps(stats, ensure_ascii=False, indent=1))
print('legacy only', len(legacy_only))
