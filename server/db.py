#!/usr/bin/env python
"""M03 DB(SQLite). 읽기는 load(), 처음 만들기는 `python server/db.py init`."""
import json
import os
import sqlite3
import subprocess
import sys
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STEP_BINS = 161


def db_path():
    return Path(os.environ.get('AFFECT_DB') or ROOT / 'server' / 'affect.db')


def connect(path=None):
    """읽기 전용 연결. 파일이 없으면 빈 DB 를 만들지 않고 오류를 낸다."""
    con = sqlite3.connect(f'{Path(path or db_path()).resolve().as_uri()}?mode=ro', uri=True)
    con.row_factory = sqlite3.Row
    return con


def load(path=None, today=None):
    """화면이 받는 자료 한 벌(assets/m03_data.js 의 window.RAW 와 같은 모양)."""
    with closing(connect(path)) as con:
        con.execute('BEGIN')  # 읽는 동안 DB 가 바뀌어도 한 시점의 자료를 준다
        rows = lambda sql: con.execute(sql).fetchall()
        setting = dict(con.execute('SELECT key, value FROM setting'))
        as_of = date.fromisoformat(setting.get('as_of') or (today or date.today()).isoformat())
        days = lambda text: None if text is None else (date.fromisoformat(text) - as_of).days

        products = [dict(r) for r in rows(
            'SELECT product_id AS id, family, generation AS gen, kind, wip, good_yield AS yld, fab_out_pos AS fabOut'
            ' FROM product ORDER BY sort_no, product_id')]
        wip = {p['id']: [0] * STEP_BINS for p in products}
        for r in rows('SELECT product_id, step_bin, wafers FROM wip_step'):
            wip[r['product_id']][r['step_bin']] = r['wafers']
        out = {p['id']: [] for p in products}
        for r in rows('SELECT * FROM fab_out_plan ORDER BY product_id, out_date'):
            out[r['product_id']].append([days(r['out_date']), r['wip_wafers'], r['input_wafers']])
        # 화면의 목표는 내일부터 7일씩이다. 목표 주의 시작 요일이 달라도 날짜로 나눠 맞춘다
        daily = {p['id']: {} for p in products}
        for r in rows('SELECT * FROM fab_out_goal'):
            for d in range(7):
                daily[r['product_id']][days(r['week_start']) + d] = r['wafers'] / 7
        goal = {k: [round(sum(v.get(1 + w * 7 + d, 0) for d in range(7)), 6) for w in range(16)] for k, v in daily.items()}

        actions = {}
        for r in rows('SELECT incident_id, action FROM incident_action ORDER BY incident_id, seq'):
            actions.setdefault(r['incident_id'], []).append(r['action'])
        incidents = [{
            'id': r['incident_id'], 'title': r['title'], 'sev': r['severity'] or '', 'cause': r['cause'] or '',
            'line': r['line'] or '', 'report': r['report'] or '', 'actions': actions.get(r['incident_id'], []),
            'occurred': days(r['occurred_on']), 'registered': days(r['registered_on']),
        } for r in rows('SELECT * FROM incident ORDER BY incident_id')]
        lots = [{
            'incident': r['incident_id'], 'product': r['product_id'], 'lotid': r['lot_id'], 'wf': r['wafers'],
            'stage': r['stage'], 'step': r['process_step'], 'prog': r['position'], 'stepNo': r['step_no'] or '',
            'etaDays': days(r['fab_out_date']), 'status': r['status'], 'prio': r['priority'],
            'yld': r['yield'], 'dead': bool(r['low_yield']),
        } for r in rows('SELECT * FROM incident_lot ORDER BY id')]
    return {'asOf': as_of.isoformat(), 'sample': setting.get('sample') == '1', 'products': products,
            'wip': wip, 'out': out, 'goal': goal, 'incidents': incidents, 'lots': lots}


def sample():
    """assets/m03_data.js 의 표본을 node 로 꺼낸다."""
    code = ("global.window=global;const fs=require('fs');"
            "for(const f of ['data.js','m03_data.js'])(0,eval)(fs.readFileSync('assets/'+f,'utf8'));"
            "process.stdout.write(JSON.stringify(RAW))")
    return json.loads(subprocess.run(['node', '-e', code], cwd=ROOT, check=True, capture_output=True).stdout)


def init(path=None, raw=None):
    """새 DB 를 만들고 표본을 넣는다. 이미 있는 파일은 건드리지 않는다."""
    path = Path(path or db_path())
    if path.exists():
        raise FileExistsError(f'이미 DB 가 있습니다: {path}')
    raw = raw or sample()
    as_of = date.fromisoformat(raw['asOf'])
    day = lambda n: None if n is None else (as_of + timedelta(days=n)).isoformat()
    building = path.with_name(path.name + '.new')
    building.unlink(missing_ok=True)  # 앞선 init 이 도중에 멈추며 남긴 파일
    with closing(sqlite3.connect(building)) as con:
        con.execute('PRAGMA foreign_keys = ON')
        con.executescript((ROOT / 'server' / 'schema.sql').read_text(encoding='utf-8'))
        with con:
            con.executemany('INSERT INTO setting VALUES (?, ?)', [('as_of', raw['asOf']), ('sample', '1')])
            con.executemany('INSERT INTO product VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
                (p['id'], p['family'], p['gen'], p['kind'], p['wip'], p['yld'], p['fabOut'], n) for n, p in enumerate(raw['products'])])
            con.executemany('INSERT INTO wip_step VALUES (?, ?, ?)', [
                (k, n, v) for k, a in raw['wip'].items() for n, v in enumerate(a)])
            con.executemany('INSERT INTO fab_out_plan VALUES (?, ?, ?, ?)', [
                (k, day(d), now, later) for k, a in raw['out'].items() for d, now, later in a])
            con.executemany('INSERT INTO fab_out_goal VALUES (?, ?, ?)', [
                (k, day(1 + w * 7), v) for k, a in raw['goal'].items() for w, v in enumerate(a)])
            con.executemany('INSERT INTO incident VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
                (i['id'], i['title'], i['sev'], i['cause'], i['line'], i['report'], day(i['occurred']), day(i['registered'])) for i in raw['incidents']])
            con.executemany('INSERT INTO incident_action VALUES (?, ?, ?)', [
                (i['id'], n, a) for i in raw['incidents'] for n, a in enumerate(i['actions'], 1)])
            con.executemany(
                'INSERT INTO incident_lot (incident_id, lot_id, product_id, wafers, stage, position, process_step, step_no,'
                ' fab_out_date, status, priority, yield, low_yield) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
                    (l['incident'], l['lotid'], l['product'], l['wf'], l['stage'], l['prog'], l['step'], l['stepNo'],
                     day(l['etaDays']), l['status'], l['prio'], l['yld'], int(l['dead'])) for l in raw['lots']])
    building.rename(path)
    return path


if __name__ == '__main__':
    if sys.argv[1:] != ['init']:
        sys.exit('사용법: python server/db.py init')
    try:
        print('DB 를 만들었습니다:', init())
    except FileExistsError as e:
        sys.exit(str(e))
