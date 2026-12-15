"""Общие помощники генераторов курируемых данных MVP.

Запуск генераторов (из корня репозитория):
    python3 history/tools/generators/gen_trunk_a_b_c.py
    python3 history/tools/generators/gen_trunk_d.py
    python3 history/tools/generators/gen_trunk_e_f.py
    python3 history/tools/generators/gen_trunk_g_h_i.py
    python3 history/tools/generators/gen_routes.py

Генераторы — это инструмент подготовки данных, а не рантайм: сайт читает только
JSON-файлы из history/data/. Перегенерация полностью детерминирована и не требует сети.
"""
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data'))
REVIEW = '2026-12-14'


def dt(start, end=None, calendar='bce_ce', precision=None, display=None, alternatives=None, originalText=None):
    if precision is None:
        precision = 'range' if end is not None else 'approximate'
    d = {"start": start, "end": end, "calendar": calendar, "precision": precision, "display": display}
    if alternatives:
        d["alternatives"] = alternatives
    if originalText:
        d["originalText"] = originalText
    return d


def deep(start, end=None, precision=None, display=None, alternatives=None):
    return dt(start, end, 'deep-time', precision, display, alternatives)


def bc(start, end=None, precision=None, display=None, alternatives=None):
    return dt(start, end, 'bce_ce', precision, display, alternatives)


def node(id, type, trunk, branch, title, date, basis='scholarly-estimate', region=None, locations=None,
         actors=None, summary='', context='', causes=None, consequences=None, tags=None, sources=None,
         status='CLAIMED', confidence='medium', alternatives=None):
    return {
        "id": id, "type": type, "trunk": trunk, "branch": branch, "title": title,
        "date": date, "dateBasis": basis, "region": region or ["global"],
        "locations": locations or [], "actors": actors or [],
        "summary": summary, "context": context,
        "causes": causes or [], "consequences": consequences or [],
        "tags": tags or [], "sources": sources or [],
        "epistemicStatus": status, "confidence": confidence,
        "alternatives": alternatives or [], "lastReviewed": REVIEW,
    }


CAUSAL_TYPES = {'caused_by', 'influenced_by', 'developed_from', 'transmitted_through', 'teacher_of', 'translated_from', 'adapted_from'}


def rel(id, frm, to, type, rationale, sources, confidence='medium', status='CLAIMED', alternatives=None):
    r = {"id": id, "from": frm, "to": to, "type": type, "rationale": rationale,
         "sources": sources, "confidence": confidence, "epistemicStatus": status}
    if not alternatives and type in CAUSAL_TYPES and confidence in ('low', 'unverified'):
        alternatives = ["Интерпретация причинной связи не является общепринятой; уверенность оценки — "
                        + ('низкая' if confidence == 'low' else 'не проверена') + "."]
    if alternatives:
        r["alternatives"] = alternatives
    return r


def write_trunk(trunk_id, title, subtitle, description, nodes, relations, notice=None):
    os.makedirs(os.path.join(ROOT, 'trunks'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'relations'), exist_ok=True)
    data = {
        "schema": "YUGATNeoTIME.HistoryTrunk/1.0",
        "id": trunk_id, "title": title, "subtitle": subtitle, "description": description,
        "datasetStatus": "research-draft", "lastReviewed": REVIEW,
        "notice": notice or "Курируемая выборка MVP: не полная история направления; датировки приблизительны и требуют проверки по источникам.",
        "nodes": nodes,
    }
    with open(os.path.join(ROOT, 'trunks', f'{trunk_id}.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(os.path.join(ROOT, 'relations', f'{trunk_id}.json'), 'w', encoding='utf-8') as f:
        json.dump({"schema": "YUGATNeoTIME.HistoryRelations/1.0", "trunk": trunk_id, "relations": relations},
                  f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f"trunk {trunk_id}: {len(nodes)} nodes, {len(relations)} relations")
