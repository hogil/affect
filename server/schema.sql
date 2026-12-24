-- 품질 사고 현황(M03) DB. 날짜는 모두 'YYYY-MM-DD'.

-- as_of: 화면의 기준일(없으면 오늘). sample: '1' 이면 화면에 '샘플 데이터' 표시
CREATE TABLE setting (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE product (
  product_id  TEXT PRIMARY KEY,                                   -- 라인 두 글자 + 제품 두 글자. 15AK, P1AC, P2AC
  family      TEXT NOT NULL CHECK (family IN ('DRAM', 'Flash')),
  generation  TEXT,                                               -- 1a, V8
  kind        TEXT,                                               -- LPDDR5, HBM3E, eSSD
  line        TEXT,                                               -- 16L, P1L
  wip         INTEGER NOT NULL CHECK (wip >= 0),                  -- 재공 전체(사고 물량 포함)
  good_yield  REAL NOT NULL,                                      -- 양호 수율 %
  fab_out_pos REAL NOT NULL CHECK (fab_out_pos > 0),              -- Fab Out 이 되는 공정 위치. DRAM 40, Flash 80
  sort_no     INTEGER NOT NULL DEFAULT 0
);

-- 사고가 아닌 재공의 공정 분포. step_bin 0(투입) ~ 160(Fab Out)
CREATE TABLE wip_step (
  product_id TEXT NOT NULL REFERENCES product,
  step_bin   INTEGER NOT NULL CHECK (step_bin BETWEEN 0 AND 160),
  wafers     REAL NOT NULL,
  PRIMARY KEY (product_id, step_bin)
);

-- 사고가 아닌 물량의 날짜별 Fab-Out 예정
CREATE TABLE fab_out_plan (
  product_id   TEXT NOT NULL REFERENCES product,
  out_date     TEXT NOT NULL,
  wip_wafers   REAL NOT NULL DEFAULT 0,                           -- 지금 재공에서 나오는 물량
  input_wafers REAL NOT NULL DEFAULT 0,                           -- 앞으로 투입할 물량
  PRIMARY KEY (product_id, out_date)
);

-- 주별 Fab-Out 목표. week_start 부터 7일
CREATE TABLE fab_out_goal (
  product_id TEXT NOT NULL REFERENCES product,
  week_start TEXT NOT NULL,
  wafers     INTEGER NOT NULL,
  PRIMARY KEY (product_id, week_start)
);

CREATE TABLE incident (
  incident_id TEXT PRIMARY KEY,                                   -- Q-1201
  title       TEXT NOT NULL,
  severity    TEXT,
  cause       TEXT,
  report      TEXT,
  occurred_on   TEXT NOT NULL,
  registered_on TEXT NOT NULL
);

CREATE TABLE incident_action (
  incident_id TEXT NOT NULL REFERENCES incident,
  seq         INTEGER NOT NULL,
  action      TEXT NOT NULL,
  PRIMARY KEY (incident_id, seq)
);

-- 사고에 걸린 lot. 한 사고가 여러 제품에 걸치면 제품이 다른 lot 이 함께 들어간다
CREATE TABLE incident_lot (
  id           INTEGER PRIMARY KEY,
  incident_id  TEXT NOT NULL REFERENCES incident,
  lot_id       TEXT NOT NULL,
  product_id   TEXT NOT NULL REFERENCES product,
  wafers       INTEGER NOT NULL CHECK (wafers > 0),
  stage        TEXT NOT NULL CHECK (stage IN ('scrap', 'fabin', 'eds', 'pkg', 'ship')),
  position     REAL NOT NULL,                                     -- 공정 위치 0 ~ 100
  process_step TEXT,                                              -- ETCH-C3
  step_no      TEXT,                                              -- AK337929
  fab_out_date TEXT,                                              -- 도착(예정)일. Scrap 이면 NULL
  status       TEXT,                                              -- RUN, WAIT, HOLD
  priority     TEXT,                                              -- P1 ~ P3
  yield        REAL,                                              -- EDS 수율 %. 결과가 없으면 NULL
  low_yield    INTEGER NOT NULL DEFAULT 0 CHECK (low_yield IN (0, 1)), -- 저수율로 죽었거나 죽을 lot
  UNIQUE (incident_id, lot_id),
  CHECK (stage = 'scrap' OR fab_out_date IS NOT NULL)
);
CREATE INDEX incident_lot_product ON incident_lot (product_id);
