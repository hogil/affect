import copy
import sqlite3

import pytest
from fastapi.testclient import TestClient

import app
import db


@pytest.fixture(scope='module')
def raw():
    return db.sample()


def close(a, b):
    if isinstance(a, dict):
        assert a.keys() == b.keys()
        for k in a:
            close(a[k], b[k])
    elif isinstance(a, list):
        assert len(a) == len(b)
        for x, y in zip(a, b):
            close(x, y)
    else:
        assert a == (pytest.approx(b, abs=1e-6) if isinstance(b, float) else b)


def test_db_returns_what_was_stored(tmp_path, raw):
    close(db.load(db.init(tmp_path / 'a.db', raw)), raw)


def test_init_keeps_existing_file(tmp_path, raw):
    path = tmp_path / 'a.db'
    path.write_text('keep')
    with pytest.raises(FileExistsError):
        db.init(path, raw)
    assert path.read_text() == 'keep'


def test_dates_move_with_as_of(tmp_path, raw):
    path = db.init(tmp_path / 'a.db', raw)
    con = sqlite3.connect(path)
    con.execute("UPDATE setting SET value = '2026-12-20' WHERE key = 'as_of'")
    con.commit()
    con.close()
    new = db.load(path)
    assert [l['etaDays'] for l in new['lots']] == [None if l['etaDays'] is None else l['etaDays'] - 1 for l in raw['lots']]
    k = raw['products'][0]['id']
    assert new['goal'][k][0] == pytest.approx(raw['goal'][k][0] * 6 / 7 + raw['goal'][k][1] / 7, abs=1e-5)


def test_api(tmp_path, raw, monkeypatch):
    client = TestClient(app.app)
    monkeypatch.setenv('AFFECT_DB', str(tmp_path / 'a.db'))
    assert client.get('/api/m03').status_code == 503
    assert not (tmp_path / 'a.db').exists()
    db.init(tmp_path / 'a.db', copy.deepcopy(raw))
    assert len(client.get('/api/m03').json()['lots']) == len(raw['lots'])
    (tmp_path / 'b.db').write_text('not a database')
    monkeypatch.setenv('AFFECT_DB', str(tmp_path / 'b.db'))
    assert client.get('/api/m03').status_code == 500


@pytest.mark.parametrize('path', ['/server/affect.db', '/.git/config', '/assets/../server/affect.db', '/assets/%2e%2e/server/affect.db'])
def test_private_files_are_not_served(path):
    assert TestClient(app.app).get(path).status_code == 404
