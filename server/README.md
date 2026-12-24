# M03 품질 사고 현황 - DB 연동

화면은 `/api/m03` 이 DB 에서 읽어 준 자료로 그려집니다. DB 는 파일 하나짜리 SQLite 이고 따로 설치할 프로그램이 없습니다.

## 실행

```
pip install fastapi uvicorn
python server/db.py init     # 처음 한 번. 표본으로 server/affect.db 를 만든다(node 필요). 이미 있으면 건드리지 않는다
python server/app.py         # http://localhost:8770
```

- 다른 PC 에서도 열려면 `python server/app.py --host 0.0.0.0`. 로그인 기능이 없으니 사내망에서만 쓰세요.
- 다른 DB 파일을 쓰려면 환경 변수 `AFFECT_DB` 에 경로를 넣습니다.
- 화면은 열거나 새로 고칠 때마다 DB 를 다시 읽습니다.
- GitHub Pages(hogil.github.io/affect)는 서버를 돌릴 수 없어 계속 표본(`assets/m03_data.js`)을 보여 줍니다.

## 실제 자료로 바꾸기

표 정의는 `schema.sql` 에 있습니다. 표본을 지우고 아래 표를 채우면 됩니다.

| 표 | 내용 |
|---|---|
| `product` | 제품, 세대, 종류, 라인, 재공 전체, 양호 수율, Fab Out 공정 위치 |
| `incident`, `incident_action` | 사고 번호, 이름, 원인, 발생일, 등록일, 조치 |
| `incident_lot` | 사고에 걸린 lot: 장수, 단계, 공정 위치, Fab Out 날짜, 상태, 수율, 저수율 여부 |
| `wip_step` | 사고가 아닌 재공의 공정 분포(0~160 구간) |
| `fab_out_plan` | 사고가 아닌 물량의 날짜별 Fab-Out 예정(지금 재공 / 앞으로 투입) |
| `fab_out_goal` | 주별 Fab-Out 목표 |
| `setting` | `as_of` 기준일, `sample` 표본 표시 |

제품명은 라인 두 글자와 제품 두 글자를 붙인 4글자입니다(`15AK`, `P1AC`). 같은 제품을 여러 라인에서 만들면 `P1AC`, `P2AC` 처럼 `product` 를 따로 넣습니다. 화면에서도 서로 다른 제품이 되어 재공, 수율, 카드가 나뉩니다. 한 사고 번호가 둘 다에 걸리면 사고 카드는 한 장이고 `− +` 로 넘겨 봅니다.

실제 자료를 넣은 뒤 `DELETE FROM setting;` 을 실행하면 기준일이 오늘이 되고 '샘플 데이터' 표시가 사라집니다.

사내 DB(Oracle, PostgreSQL 등)를 직접 읽으려면 `db.py` 의 `load()` 안 조회문만 바꾸면 됩니다. 돌려주는 모양이 같으면 화면은 그대로입니다.

## 검사

```
pip install pytest httpx
python -m pytest server
```
