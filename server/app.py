#!/usr/bin/env python
"""화면과 DB 자료를 함께 내주는 서버. `python server/app.py` 뒤 http://localhost:8770 을 연다."""
import argparse
import logging
import sqlite3

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import db

app = FastAPI(title='Affect')
app.add_middleware(GZipMiddleware)


@app.get('/api/m03')
def m03():
    if not db.db_path().exists():
        raise HTTPException(503, 'DB 파일이 없습니다. python server/db.py init 으로 만드세요')
    try:
        return db.load()
    except (sqlite3.Error, ValueError, KeyError) as e:
        logging.getLogger('uvicorn.error').exception('DB 읽기 실패')
        raise HTTPException(500, 'DB를 읽지 못했습니다. 서버 기록을 확인하세요') from e


@app.get('/')
@app.get('/index.html')
def index():
    return FileResponse(db.ROOT / 'index.html')


# 저장소 전체가 아니라 화면에 필요한 폴더만 연다(DB 파일과 .git 은 내주지 않는다)
for name in ('assets', 'dashboard', 'images'):
    app.mount('/' + name, StaticFiles(directory=db.ROOT / name))

if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--host', default='127.0.0.1', help='다른 PC 에서도 열려면 0.0.0.0')
    args.add_argument('--port', type=int, default=8770)
    args = args.parse_args()
    uvicorn.run(app, host=args.host, port=args.port)
