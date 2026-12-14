"""Генератор исследовательских маршрутов (data/routes/routes.json).
Маршрут — это упорядоченный список ссылок на реальные узлы базы, а не копия данных."""
import json, os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data'))

routes = {
    "schema": "YUGATNeoTIME.HistoryRoutes/1.0",
    "title": "Исследовательские маршруты",
    "notice": "Маршруты — подборки ссылок на узлы базы. Они не являются исчерпывающими и не утверждают, что между соседними пунктами есть прямая причинная связь.",
    "lastReviewed": "2026-12-14",
    "routes": [
        {
            "id": "route-life-to-human",
            "title": "От первых форм жизни до человека",
            "summary": "Долгая линия: происхождение жизни, клеточная эволюция, нервные системы, приматы и Homo sapiens.",
            "nodeIds": ["b-first-life", "b-luca", "b-prokaryotes", "b-photosynthesis", "b-eukaryotes", "b-multicellular", "b-nervous", "b-mammals", "b-primates", "b-hominids", "b-homo-sapiens", "c-language"],
            "tags": ["биология", "антропология"]
        },
        {
            "id": "route-writing-to-ai",
            "title": "От письменности до искусственного интеллекта",
            "summary": "Носители информации и вычислительные технологии: от клинописи и алфавита к печати, телеграфу, компьютерам и генеративному ИИ.",
            "nodeIds": ["i-writing", "i-alphabet", "i-paper", "i-printing-press", "i-telegraph", "i-telephone", "i-computers", "i-networks", "i-internet", "i-ml", "i-transformer", "i-generative-ai"],
            "tags": ["информация", "технологии"]
        },
        {
            "id": "route-ancient-philosophy-to-mind",
            "title": "От античной философии до философии сознания",
            "summary": "Линия идей: Сократ и Платон, Аристотель, схоластика, Новое время, Кант и Гегель, феноменология, современные теории сознания.",
            "nodeIds": ["f-socrates", "f-plato", "f-aristotle", "f-scholasticism", "f-descartes", "f-kant", "f-hegel", "f-husserl", "f-heidegger-existentialism", "f-consciousness", "f-philosophy-information"],
            "tags": ["философия", "идеи"]
        },
        {
            "id": "route-agriculture-to-industrial",
            "title": "От земледелия до индустриального общества",
            "summary": "Неолитический переход, города и государства, деньги и право, промышленная революция и новые социальные институты.",
            "nodeIds": ["c-neolithic", "c-uruk", "c-state-formation", "h-money", "h-code-hammurabi", "h-state-power", "h-scientific-revolution-politics", "h-capitalism", "h-socialism-marxism"],
            "tags": ["общество", "экономика"]
        },
        {
            "id": "route-printing-to-internet",
            "title": "От книгопечатания до интернета",
            "summary": "Технологии распространения знаний: печатный станок, телеграф, радио, компьютер, сети и Всемирная паутина.",
            "nodeIds": ["i-printing-press", "i-postal", "i-telegraph", "i-radio", "i-computers", "i-networks", "i-internet", "i-search", "i-social-media"],
            "tags": ["коммуникации", "технологии"]
        },
        {
            "id": "route-computing-to-neural-nets",
            "title": "От первых вычислительных устройств до нейросетей",
            "summary": "Тьюринг, Шеннон, ENIAC, транзистор, ARPANET, машинное обучение, Transformer и генеративный ИИ.",
            "nodeIds": ["e-turing", "e-shannon", "e-eniac", "e-transistor", "e-arpanet", "e-www", "e-ml", "e-transformer", "e-generative-ai"],
            "tags": ["вычисления", "ИИ"]
        },
        {
            "id": "route-aristotle-transmission",
            "title": "Судьба текстов Аристотеля: греческий, арабский, латинский миры",
            "summary": "Передача античного корпуса через переводческие движения и средневековые университеты.",
            "nodeIds": ["f-aristotle", "d-arab-abbasid", "d-arab-translation-movement", "d-arab-ibn-rushd", "f-scholasticism", "d-europe-university"],
            "tags": ["переводы", "средневековье"]
        },
        {
            "id": "route-civilizations-parallel",
            "title": "Параллельные цивилизации: Месопотамия, Египет, Инд, Китай, Америка",
            "summary": "Сравнительный маршрут по независимым ранним центрам государственности и письменности.",
            "nodeIds": ["d-mesopotamia-sumer", "d-egypt-old-kingdom", "d-indus-civilization", "d-china-shang", "d-america-olmec", "d-america-maya", "d-america-caral"],
            "tags": ["цивилизации", "сравнение"]
        }
    ]
}

os.makedirs(os.path.join(ROOT, 'routes'), exist_ok=True)
with open(os.path.join(ROOT, 'routes', 'routes.json'), 'w', encoding='utf-8') as f:
    json.dump(routes, f, ensure_ascii=False, indent=1)
    f.write('\n')
print('routes:', len(routes['routes']))
