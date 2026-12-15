"""Генератор метаданных мобильного мини-аппа history/mini/.

Создаёт data/eras.json (23 эпохи), data/sections.json (22 раздела),
data/mini-index.json (компактный индекс узлов для оффлайна и быстрой загрузки).
Никаких выдуманных объектов: все nodeIds проверяются по history/data/trunks/*.json.
Запуск из корня репозитория: python3 history/mini/tools/gen_meta.py
"""
import json
import glob
import os
import re

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
DATA = os.path.join(ROOT, 'data')
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data'))
REVIEW = '2026-12-14'
NOW = 2026

nodes = []
for f in sorted(glob.glob(os.path.join(DATA, 'trunks', '*.json'))):
    nodes += json.load(open(f, encoding='utf-8'))['nodes']
by_id = {n['id']: n for n in nodes}
rel_count = 0
for f in sorted(glob.glob(os.path.join(DATA, 'relations', '*.json'))):
    rel_count += len(json.load(open(f, encoding='utf-8'))['relations'])


def convert_deep(years_ago):
    """Глубокое время (лет назад) -> BP (лет назад); исторические годы -> BP = NOW - year."""
    return years_ago


def node_bp_range(n):
    """Диапазон (oldest_bp, youngest_bp). Для bce_ce: BP = NOW - год."""
    d = n['date']
    if d['calendar'] == 'deep-time':
        a = d['start']
        b = d.get('end') if d.get('end') is not None else d['start']
    else:
        a = NOW - d['start']
        b = NOW - (d.get('end') if d.get('end') is not None else d['start'])
    return (max(a, b), min(a, b))


BP = {n['id']: node_bp_range(n) for n in nodes}

# ---------------------------------------------------------------- ЭПОХИ (23)
# Границы в BP (лет назад). Перекрытия намеренны: периоды в разных регионах
# наступали не одновременно (см. notice в файле).
ERAS = [
    dict(id='early-universe', title='Ранняя Вселенная', icon='🌌',
         from_bp=13_800_000_000, to_bp=13_600_000_000,
         display='ок. 13,8 млрд лет назад',
         summary='Первые мгновения и первые сотни тысяч лет расширения Вселенной: от горячего плотного состояния до рекомбинации и первых атомов.',
         highlights=['Расширение и остывание Вселенной', 'Первичный нуклеосинтез и рекомбинация водорода'],
         cultural='Формирование физических условий, без которых невозможны звёзды, планеты и жизнь.',
         transition='→ Формирование галактик и звёзд'),
    dict(id='galaxies-stars', title='Формирование галактик и звёзд', icon='✨',
         from_bp=13_600_000_000, to_bp=4_600_000_000,
         display='ок. 13,6–4,6 млрд лет назад',
         summary='Из первичного газа под действием гравитации возникают первые звёзды, галактики и тяжёлые химические элементы.',
         highlights=['Первые звёзды (население III)', 'Звёздный нуклеосинтез тяжёлых элементов'],
         cultural='Химическая сложность Вселенной — предпосылка планет и жизни.',
         transition='→ Формирование Солнечной системы'),
    dict(id='solar-system', title='Формирование Солнечной системы', icon='🪐',
         from_bp=4_600_000_000, to_bp=4_540_000_000,
         display='ок. 4,6 млрд лет назад',
         summary='Гравитационное сжатие газопылевого облака приводит к образованию Солнца, планет и Земли.',
         highlights=['Аккреция протопланетного диска', 'Возраст метеоритов и Земли'],
         cultural='Появление планеты, пригодной для химической эволюции.',
         transition='→ Геологическая история Земли'),
    dict(id='earth-geology', title='Геологическая история Земли', icon='🌍',
         from_bp=4_540_000_000, to_bp=541_000_000,
         display='ок. 4,54 млрд — 541 млн лет назад',
         summary='Формирование и остывание Земли, тектоника плит, геологические циклы и океаны.',
         highlights=['Гадейский эон', 'Тектоника плит', 'Кислородная катастрофа'],
         cultural='Стабилизация условий среды, важных для возникновения жизни.',
         transition='→ Возникновение жизни'),
    dict(id='origin-of-life', title='Возникновение жизни', icon='🧬',
         from_bp=4_200_000_000, to_bp=3_500_000_000,
         display='ок. 4,2–3,5 млрд лет назад',
         summary='Пребиотическая химия и древнейшие свидетельства жизни: клетки, LUCA, фотосинтез.',
         highlights=['Пребиотическая химия', 'LUCA', 'Древнейшие строматолиты'],
         cultural='Начало биологической эволюции.',
         transition='→ Эволюция живых организмов'),
    dict(id='life-evolution', title='Эволюция живых организмов', icon='🦠',
         from_bp=3_500_000_000, to_bp=8_000_000,
         display='ок. 3,5 млрд — 8 млн лет назад',
         summary='Прокариоты, эукариоты, многоклеточность, половое размножение, кембрийский взрыв, позвоночные и приматы.',
         highlights=['Кембрийский взрыв', 'Возникновение нервных систем', 'Эволюция млекопитающих'],
         cultural='Биоразнообразие и усложнение организмов.',
         transition='→ Эволюция человека'),
    dict(id='human-evolution', title='Эволюция человека', icon='🧍',
         from_bp=8_000_000, to_bp=200_000,
         display='ок. 8 млн — 200 тыс. лет назад',
         summary='Гоминиды, ранние Homo, орудия, освоение огня и появление Homo sapiens.',
         highlights=['Олдувайская индустрия', 'Освоение огня', 'Возникновение Homo sapiens'],
         cultural='Становление биологического вида, создавшего культуру.',
         transition='→ Палеолит'),
    dict(id='paleolithic', title='Палеолит', icon='🪨',
         from_bp=2_600_000, to_bp=12_000,
         display='ок. 2,6 млн — 12 тыс. лет назад',
         summary='Общества охотников и собирателей, язык, погребения, наскальное искусство и музыка.',
         highlights=['Наскальная живопись', 'Погребальные практики', 'Древнейшая музыка'],
         cultural='Зарождение символического поведения и искусства.',
         transition='→ Мезолит'),
    dict(id='mesolithic', title='Мезолит', icon='🏹',
         from_bp=12_000, to_bp=8_000,
         display='ок. 12–8 тыс. лет назад',
         summary='Переход между палеолитом и неолитом: изменение климата и адаптация обществ.',
         highlights=['Ранние монументальные памятники (Гёбекли-Тепе)', 'Начало доместикации'],
         cultural='Переход к оседлости и новым формам хозяйства.',
         transition='→ Неолит'),
    dict(id='neolithic', title='Неолит', icon='🌾',
         from_bp=10_000, to_bp=5_000,
         display='ок. 10–5 тыс. лет назад',
         summary='Неолитический переход: земледелие, скотоводство, первые постоянные поселения.',
         highlights=['Земледелие и доместикация', 'Иерихон', 'Скотоводство'],
         cultural='Переход к производящему хозяйству.',
         transition='→ Энеолит и эпоха ранних металлов'),
    dict(id='chalcolithic', title='Энеолит и эпоха ранних металлов', icon='🔔',
         from_bp=6_000, to_bp=4_600,
         display='ок. 6–4,6 тыс. лет назад',
         summary='Появление металлургии меди и первые социально сложные общества.',
         highlights=['Ранняя металлургия', 'Социальное расслоение'],
         cultural='Начало металлургической эпохи.',
         transition='→ Бронзовый век'),
    dict(id='bronze-age', title='Бронзовый век', icon='⚒️',
         from_bp=5_000, to_bp=3_200,
         display='ок. 5–3,2 тыс. лет назад',
         summary='Бронзовые технологии, ранние города и государства, письменность.',
         highlights=['Шумерские города-государства', 'Письменность (Урук)', 'Иероглифы Египта'],
         cultural='Ранние цивилизации и первые государства.',
         transition='→ Железный век'),
    dict(id='iron-age', title='Железный век', icon='🗡️',
         from_bp=3_200, to_bp=2_500,
         display='ок. 3,2–2,5 тыс. лет назад',
         summary='Железные технологии и рост империй: Ассирия, Ахемениды, греческие полисы.',
         highlights=['Новоассирийская империя', 'Держава Ахеменидов', 'Древнегреческие полисы'],
         cultural='Распространение железа и рост империй.',
         transition='→ Древние цивилизации'),
    dict(id='ancient-civilizations', title='Древние цивилизации', icon='🏛️',
         from_bp=5_300, to_bp=2_500,
         display='ок. 3,3 тыс. — 500 до н. э.',
         summary='Шумер, Аккад, Египет, Инд, Шан, Караль-Супе, ольмеки, минойцы и другие независимые центры.',
         highlights=['Древний Египет', 'Хараппская цивилизация', 'Шан (Инь)', 'Древняя Америка'],
         cultural='Независимые цивилизационные центры мира.',
         transition='→ Античность'),
    dict(id='antiquity', title='Античность', icon='🏺',
         from_bp=2_800, to_bp=1_500,
         display='ок. 800 до н. э. — 500 н. э.',
         summary='Греческие полисы, эллинизм, Рим, Хань, Маурьи, Парфия и Сасаниды, Аксум.',
         highlights=['Афинская демократия', 'Римская республика и империя', 'Империя Хань', 'Империя Маурьев'],
         cultural='Классическое наследие и имперские традиции.',
         transition='→ Средневековье'),
    dict(id='middle-ages', title='Средневековье', icon='🏰',
         from_bp=1_500, to_bp=500,
         display='ок. 500–1500 н. э.',
         summary='Византия, Арабский халифат, Каролинги, Киевская Русь, Сун, Монголы, Мали, Ангкор.',
         highlights=['Аббасидский халифат', 'Византийская империя', 'Империя Сун', 'Монгольская империя'],
         cultural='Передача знаний между цивилизациями.',
         transition='→ Возрождение'),
    dict(id='renaissance', title='Возрождение', icon='🎨',
         from_bp=700, to_bp=400,
         display='ок. XIV–XVI века',
         summary='Возрождение античного наследия, гуманизм, печатная культура, искусство.',
         highlights=['Искусство Возрождения', 'Книгопечатание Гутенберга', 'Гелиоцентризм Коперника'],
         cultural='Гуманистический поворот европейской культуры.',
         transition='→ Раннее Новое время'),
    dict(id='early-modern', title='Раннее Новое время', icon='🧭',
         from_bp=500, to_bp=250,
         display='ок. 1500–1750 годы',
         summary='Великие географические открытия, Реформация, колониальные империи, научная революция.',
         highlights=['Колониальные империи', 'Османская империя', 'Ньютон', 'Вестфальский мир'],
         cultural='Формирование глобальных связей и национальных государств.',
         transition='→ Просвещение'),
    dict(id='enlightenment', title='Просвещение', icon='🕯️',
         from_bp=340, to_bp=200,
         display='ок. 1680–1800 годы',
         summary='Разум, права человека, энциклопедии, критика традиции; Французская революция.',
         highlights=['Просвещение', 'Кант', 'Французская революция', 'Современная демократия'],
         cultural='Идеи разума, прав и свобод.',
         transition='→ Промышленная революция'),
    dict(id='industrial-revolution', title='Промышленная революция', icon='🏭',
         from_bp=270, to_bp=150,
         display='ок. 1760–1870 годы',
         summary='Паровая машина, фабрики, железные дороги, урбанизация и социальные изменения.',
         highlights=['Паровая машина', 'Промышленная революция и социальные изменения', 'Капитализм'],
         cultural='Индустриализация и новое общество.',
         transition='→ XIX век'),
    dict(id='xix-century', title='XIX век', icon='🚂',
         from_bp=225, to_bp=126,
         display='1801–1900 годы',
         summary='Электричество, телеграф, фотография, эволюционная теория, национализм и империализм.',
         highlights=['Телеграф', 'Фотография', 'Дарвин', 'Максвелл', 'Мендель'],
         cultural='Век науки и техники.',
         transition='→ XX век'),
    dict(id='xx-century', title='XX век', icon='🚀',
         from_bp=125, to_bp=26,
         display='1901–2000 годы',
         summary='Мировые войны, революции, квантовая механика, ДНК, компьютеры, сети, космос.',
         highlights=['Мировые войны', 'Квантовая механика и относительность', 'ДНК', 'ENIAC', 'Интернет'],
         cultural='Век массовых технологий и глобальных конфликтов.',
         transition='→ XXI век'),
    dict(id='xxi-century', title='XXI век', icon='🌐',
         from_bp=26, to_bp=0,
         display='2001 — настоящее время',
         summary='Большие данные, машинное обучение, генеративный ИИ, социальные сети, информационное общество.',
         highlights=['Большие данные', 'Transformer', 'Генеративный ИИ', 'Социальные сети'],
         cultural='Информационная цивилизация.',
         transition='→ Современность (продолжается)'),
]

# Объекты в эпохе: пересечение интервала даты узла с интервалом эпохи (BP).
def era_nodes(era, limit=40):
    lo, hi = min(era['from_bp'], era['to_bp']), max(era['from_bp'], era['to_bp'])
    hits = []
    for n in nodes:
        o, y = BP[n['id']]
        if y <= hi and o >= lo:
            hits.append(n)
    # сортировка: от старшего к младшему по середине интервала
    hits.sort(key=lambda n: -(BP[n['id']][0] + BP[n['id']][1]))
    return hits

for era in ERAS:
    hits = era_nodes(era)
    era['nodeIds'] = [n['id'] for n in hits[:60]]
    era['nodeCount'] = len(hits)
    era['nodeTotal'] = len(hits)

# ---------------------------------------------------------------- РАЗДЕЛЫ (22)
# Тематические и хронологические направления. match: правило подбора реальных объектов.
# type/trunk/branch/tag — только существующие значения данных.
SECTIONS = [
    dict(id='universe', title='История Вселенной', icon='🌌', kind='theme',
         summary='От Большого взрыва до формирования Солнечной системы.',
         match=dict(trunks=['A'], branches=['cosmos'])),
    dict(id='earth', title='История Земли', icon='🌍', kind='theme',
         summary='Формирование Земли, тектоника плит, геологическая история.',
         match=dict(trunks=['A'], branches=['earth'])),
    dict(id='life', title='История жизни', icon='🧬', kind='theme',
         summary='Происхождение и эволюция жизни: от клетки до млекопитающих.',
         match=dict(trunks=['B'], plus=['a-chemistry'])),
    dict(id='human-evolution', title='Эволюция человека', icon='🧍', kind='theme',
         summary='Гоминиды, ранние Homo, орудия, огонь, Homo sapiens.',
         match=dict(trunks=['C'], branches=['early-humans'], plus=['b-hominids', 'b-homo-sapiens'])),
    dict(id='prehistoric', title='Доисторические общества', icon='🪨', kind='theme',
         summary='Охотники и собиратели, символы, неолитический переход, ранние государства.',
         match=dict(trunks=['C'])),
    dict(id='ancient-world', title='Древний мир', icon='🏛️', kind='theme',
         summary='Ранние цивилизации Древнего Востока и Америки (III–I тыс. до н. э.).',
         match=dict(eras=['ancient-civilizations'])),
    dict(id='antiquity', title='Античность', icon='🏺', kind='theme',
         summary='Греция, Рим, эллинизм, Хань, Маурьи (ок. 800 до н. э. — 500 н. э.).',
         match=dict(eras=['antiquity'])),
    dict(id='middle-ages', title='Средневековье', icon='🏰', kind='theme',
         summary='Византия, халифат, Русь, Сун, Монголы, Мали (ок. 500–1500).',
         match=dict(eras=['middle-ages'])),
    dict(id='renaissance', title='Возрождение', icon='🎨', kind='theme',
         summary='Гуманизм, печать, искусство, научная революция (XIV–XVI века).',
         match=dict(eras=['renaissance'])),
    dict(id='early-modern', title='Раннее Новое время', icon='🧭', kind='theme',
         summary='Открытия, колониальные империи, Вестфальский мир (1500–1750).',
         match=dict(eras=['early-modern'])),
    dict(id='industrial', title='Индустриальная эпоха', icon='🏭', kind='theme',
         summary='Паровая машина, фабрики, электричество (1760–1900).',
         match=dict(eras=['industrial-revolution'])),
    dict(id='xx-century', title='XX век', icon='🚀', kind='theme',
         summary='Мировые войны, наука, компьютеры, сети (1901–2000).',
         match=dict(eras=['xx-century'])),
    dict(id='xxi-century', title='XXI век', icon='🌐', kind='theme',
         summary='Данные, ИИ, платформы, информационное общество.',
         match=dict(eras=['xxi-century'])),
    dict(id='science', title='История науки', icon='🔬', kind='theme',
         summary='Математика, физика, медицина, биология, вычислимость.',
         match=dict(trunks=['E'], exclude_branches=['engineering', 'computing'])),
    dict(id='technology', title='История технологий', icon='⚙️', kind='theme',
         summary='Инженерия, энергия, связь, вычислительная техника.',
         match=dict(trunks=['E'], branches=['engineering', 'computing'], plus=['c-oldowan', 'c-fire'])),
    dict(id='philosophy', title='История философии', icon='💭', kind='theme',
         summary='От мифа и античной философии до философии информации и сознания.',
         match=dict(trunks=['F'])),
    dict(id='religion', title='История религий', icon='🕉️', kind='theme',
         summary='Мифологические системы, буддизм, христианство, исламская мысль (по имеющимся объектам).',
         match=dict(tags=['религия', 'миф', 'буддизм', 'христианство', 'фальсафа', 'православие', 'зороастризм'])),
    dict(id='art', title='История искусства', icon='🎭', kind='theme',
         summary='Изображения, музыка, архитектура, театр, кино, цифровое искусство.',
         match=dict(trunks=['G'])),
    dict(id='states', title='История государств', icon='👑', kind='theme',
         summary='Государство, империя, право, гражданство.',
         match=dict(trunks=['H'], branches=['power'])),
    dict(id='economy', title='История экономики', icon='💰', kind='theme',
         summary='Обмен, деньги, торговля, собственность, капитализм.',
         match=dict(trunks=['H'], branches=['exchange', 'revolutions'], plus=['h-capitalism'])),
    dict(id='wars', title='История войн и конфликтов', icon='⚔️', kind='theme',
         summary='Вооружённые конфликты, революции, завоевания (по имеющимся объектам).',
         match=dict(tags=['мировые войны', 'конфликты', 'революция', 'Французская революция', '1453', '476',
                          '1648', '1917', 'завоевание'], types=['historical_event'])),
    dict(id='it-history', title='История информационных технологий', icon='💻', kind='theme',
         summary='Письменность, носители, печать, связь, компьютеры, сети, ИИ.',
         match=dict(trunks=['I'])),
]


def section_nodes(sec):
    m = sec['match']
    out = []
    for n in nodes:
        ok = True
        if 'trunks' in m and n['trunk'] not in m['trunks']:
            ok = False
        if ok and 'branches' in m and n['branch'] not in m['branches']:
            ok = False
        if ok and 'exclude_branches' in m and n['branch'] in m['exclude_branches']:
            ok = False
        if ok and 'types' in m and n['type'] not in m['types']:
            ok = False
        if ok and 'tags' in m:
            tags = set(n.get('tags', []))
            if not (tags & set(m['tags'])):
                ok = False
        if ok and 'eras' in m:
            hit = False
            for era_id in m['eras']:
                era = next(e for e in ERAS if e['id'] == era_id)
                if n['id'] in era['nodeIds']:
                    hit = True
                    break
            if not hit:
                ok = False
        if ok and 'plus' in m:
            # plus добавляет узлы, даже если правило выше не сработало (объединение)
            pass
        out.append((ok, n))
    selected = [n for ok, n in out if ok]
    selected_ids = {n['id'] for n in selected}
    for extra in m.get('plus', []):
        if extra in by_id and extra not in selected_ids:
            selected.append(by_id[extra])
            selected_ids.add(extra)
    selected.sort(key=lambda n: (BP[n['id']][0] + BP[n['id']][1]) * 1.0 if False else -(BP[n['id']][0] + BP[n['id']][1]))
    return selected


for sec in SECTIONS:
    hits = section_nodes(sec)
    sec['nodeIds'] = [n['id'] for n in hits]
    sec['nodeCount'] = len(hits)

# ---------------------------------------------------------------- НОВЫЕ ИНДЕКСЫ
# ---------------------------------------------------------------- КАТЕГОРИИ ЭПОХ
STATE_WORDS = ('импери', 'государств', 'царств', 'полис', 'республик', 'держав', 'династ', 'ханств', 'кагал', 'хань', 'шан', 'султан', 'ханство')
ECONOMY_TAGS = {'деньги', 'монета', 'торговля', 'обмен', 'собственность', 'капитализм', 'рынок', 'экономика', 'банк', 'капитал', 'рабство', 'транссахарская торговля', 'хозяйство'}
RELIGION_TAGS = {'религия', 'миф', 'буддизм', 'христианство', 'фальсафа', 'православие', 'зороастризм', 'конфуцианство', 'вера'}
ECONOMY_EXTRA = {'h-capitalism', 'h-slavery', 'h-money', 'h-property', 'h-trade-networks', 'h-kinship'}
SOCIETY_TRUNKS_BRANCHES = {('H', 'revolutions'), ('H', 'global'), ('C', 'states'), ('C', 'neolithic')}


def is_state(n):
    if n['type'] == 'institution':
        return True
    if n['type'] != 'civilization':
        return False
    t = (n['title'] + ' ' + ' '.join(n.get('tags', []))).lower()
    return any(w in t for w in STATE_WORDS)


def is_religion(n):
    return bool(set(n.get('tags', [])) & RELIGION_TAGS)


def is_economy(n):
    if n['id'] in ECONOMY_EXTRA:
        return True
    return bool(set(n.get('tags', [])) & ECONOMY_TAGS)


def is_society(n):
    if (n['trunk'], n['branch']) in SOCIETY_TRUNKS_BRANCHES and not is_economy(n) and not is_state(n):
        return True
    return n['id'] in ('h-kinship', 'h-property', 'c-hunter-gatherers')


def is_science(n):
    if n['type'] in ('discovery', 'scientific_process'):
        return True
    return n['trunk'] == 'E' and n['branch'] in ('math-astro', 'physics', 'medicine')


CATEGORY_SPECS = [
    ('events', 'События', lambda n: n['type'] in ('historical_event', 'scientific_process')),
    ('civilizations', 'Цивилизации', lambda n: n['type'] == 'civilization'),
    ('states', 'Государства', is_state),
    ('persons', 'Личности', lambda n: n['type'] == 'person'),
    ('science', 'Наука', is_science),
    ('technologies', 'Технологии', lambda n: n['type'] == 'technology' or (n['type'] == 'artifact' and n['trunk'] != 'G')),
    ('philosophy', 'Философия', lambda n: n['trunk'] == 'F'),
    ('religion', 'Религия', is_religion),
    ('art', 'Искусство', lambda n: n['trunk'] == 'G'),
    ('society', 'Общество', is_society),
    ('economy', 'Экономика', is_economy),
]


TRUNK_FALLBACK = {'A': 'science', 'B': 'science', 'C': 'society', 'D': 'states', 'E': 'science',
                  'F': 'philosophy', 'G': 'art', 'H': 'states', 'I': 'technologies'}


def era_categories(hits):
    cats = []
    matched = set()
    for cid, title, pred in CATEGORY_SPECS:
        ids = [n['id'] for n in hits if pred(n)]
        matched.update(ids)
        cats.append({'id': cid, 'title': title, 'nodeIds': ids, 'count': len(ids)})
    # fallback: объект, не попавший ни в одну категорию, относится по магистрали
    by_cat = {c['id']: c for c in cats}
    for n in hits:
        if n['id'] in matched:
            continue
        target = by_cat.get(TRUNK_FALLBACK.get(n['trunk'], 'society'))
        if target is not None:
            target['nodeIds'].append(n['id'])
            target['count'] = len(target['nodeIds'])
    # география эпохи: реальные места из locations
    places = {}
    for n in hits:
        for l in (n.get('locations') or []):
            name = (l.get('name') or '').strip()
            if not name:
                continue
            rec = places.setdefault(name, {'name': name, 'modern': l.get('modern') or '', 'nodeIds': []})
            if n['id'] not in rec['nodeIds']:
                rec['nodeIds'].append(n['id'])
    cats.append({'id': 'geography', 'title': 'География', 'places': sorted(places.values(), key=lambda p: (-len(p['nodeIds']), p['name']))})
    return cats


def era_sources(hits, limit=8):
    from collections import Counter
    c = Counter()
    for n in hits:
        for sid in (n.get('sources') or []):
            c[sid] += 1
    return [sid for sid, _ in c.most_common(limit)]


for era in ERAS:
    hits = [by_id[i] for i in era['nodeIds']]
    era['categories'] = era_categories(hits)
    era['sourceIds'] = era_sources(hits)

# Схематичные позиции регионов для экрана карты (НЕ географические координаты:
# только расположение подписей на условной схеме мира). Разнесены так, чтобы подписи
# не накладывались друг на друга на экране 390px; космос вынесен в отдельную строку.
REGION_ANCHORS = {
    'cosmos': (12, 10), 'global': (50, 12), 'eurasia': (71, 20),
    'europe': (42, 34), 'central-asia': (62, 36), 'east-asia': (85, 34),
    'mediterranean': (38, 53), 'near-east': (57, 55), 'south-asia': (76, 56),
    'southeast-asia': (89, 70), 'africa': (52, 79), 'americas': (12, 52),
    'oceania': (79, 88),
}
# Короткие подписи на схеме (полное название видно в списке регионов ниже).
REGION_SHORT = {
    'global': 'Планетарное', 'cosmos': 'Космос', 'africa': 'Африка',
    'near-east': 'Бл. Восток', 'mediterranean': 'Средиземноморье', 'europe': 'Европа',
    'south-asia': 'Юж. Азия', 'east-asia': 'Вост. Азия', 'central-asia': 'Центр. Азия',
    'southeast-asia': 'Юго-Вост. Азия', 'americas': 'Америка', 'oceania': 'Океания',
    'eurasia': 'Евразия',
}
region_meta = json.load(open(os.path.join(DATA, 'meta.json'), encoding='utf-8')).get('regions', [])
region_nodes = {}
for n in nodes:
    for r in n.get('region', []):
        region_nodes.setdefault(r, []).append(n['id'])
regions_out = []
for r in region_meta:
    ax, ay = REGION_ANCHORS.get(r['id'], (50, 50))
    regions_out.append({
        'id': r['id'], 'title': r['title'], 'short': REGION_SHORT.get(r['id'], r['title']),
        'anchorX': ax, 'anchorY': ay,
        'nodeIds': sorted(region_nodes.get(r['id'], [])), 'nodeCount': len(region_nodes.get(r['id'], [])),
    })
with open(os.path.join(OUT, 'regions.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniRegions/1.0',
        'notice': ('Условная схема: якоря регионов (anchorX/anchorY, проценты) — только размещение '
                   'подписей на схематичной карте, это не географические координаты. Точных координат '
                   'объектов в базе нет; они не придумываются.'),
        'lastReviewed': REVIEW,
        'regions': regions_out,
    }, f, ensure_ascii=False, indent=1)

mini_eras = []
for e in ERAS:
    mini_eras.append({
        'id': e['id'], 'title': e['title'], 'icon': e['icon'],
        'display': e['display'], 'from_bp': e['from_bp'], 'to_bp': e['to_bp'],
        'summary': e['summary'], 'highlights': e['highlights'], 'cultural': e['cultural'],
        'transition': e['transition'], 'nodeIds': e['nodeIds'], 'nodeCount': e['nodeCount'],
        'categories': e['categories'], 'sourceIds': e['sourceIds'],
    })
with open(os.path.join(OUT, 'eras.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniEras/1.0',
        'title': 'Эпохи истории мира',
        'notice': ('Хронологическая навигация мини-аппа. Границы периодов условны и в разных '
                   'регионах наступали не одновременно: периоды пересекаются, а последовательность '
                   'не является универсальной для всех обществ. Объекты отобраны из курируемой базы '
                   'history/data; список объектов эпохи не является исчерпывающим.'),
        'lastReviewed': REVIEW,
        'eras': mini_eras,
    }, f, ensure_ascii=False, indent=1)

mini_sections = []
for s in SECTIONS:
    mini_sections.append({
        'id': s['id'], 'title': s['title'], 'icon': s['icon'], 'kind': s['kind'],
        'summary': s['summary'], 'nodeIds': s['nodeIds'], 'nodeCount': s['nodeCount'],
    })
with open(os.path.join(OUT, 'sections.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniSections/1.0',
        'title': 'Разделы мини-аппа',
        'notice': ('Разделы — тематические направления по курируемой базе history/data. '
                   'Пустой раздел означает отсутствие объектов в базе, а не отсутствие темы в истории.'),
        'lastReviewed': REVIEW,
        'sections': mini_sections,
    }, f, ensure_ascii=False, indent=1)

# Компактный индекс: id -> краткие поля для списков и карточек
mini_nodes = []
for n in sorted(nodes, key=lambda n: n['id']):
    locs = [{'name': l.get('name', ''), 'modern': l.get('modern') or ''} for l in (n.get('locations') or [])]
    mini_nodes.append({
        'id': n['id'], 'type': n['type'], 'trunk': n['trunk'], 'branch': n['branch'],
        'title': n['title'], 'date': n['date'], 'region': n.get('region', []),
        'summary': n['summary'], 'tags': n.get('tags', []), 'locations': locs,
    })

# Географический указатель без координат: только реальные названия мест из данных.
places = {}
for n in nodes:
    for l in (n.get('locations') or []):
        key = (l.get('name') or '').strip()
        if not key:
            continue
        rec = places.setdefault(key, {'name': key, 'modern': l.get('modern') or '', 'nodeIds': []})
        if n['id'] not in rec['nodeIds']:
            rec['nodeIds'].append(n['id'])
places_list = sorted(places.values(), key=lambda p: (-len(p['nodeIds']), p['name']))
with open(os.path.join(OUT, 'places.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniPlaces/1.0',
        'notice': ('Географический указатель: только названия мест и стран из полей locations '
                   'курируемой базы. Координат в данных нет — карта с точками не строится, '
                   'пока не будут подключены проверенные координаты.'),
        'lastReviewed': REVIEW,
        'places': places_list,
    }, f, ensure_ascii=False, indent=1)

# Главная: избранные связи и стартовая эпоха (id проверяются по данным)
featured_rel_ids = [
    'i-rel-uruk-writing',        # Урук -> письменность
    'e-rel-galileo-newton',      # Галилей -> Ньютон
    'h-rel-enlight-revolution',  # Просвещение -> Французская революция
    'e-rel-dna-mendel',          # Мендель -> ДНК
    'i-rel-networks-internet',   # сети -> Интернет
]
rel_ids = set()
for f in sorted(glob.glob(os.path.join(DATA, 'relations', '*.json'))):
    for r in json.load(open(f, encoding='utf-8'))['relations']:
        rel_ids.add(r['id'])
featured = [r for r in featured_rel_ids if r in rel_ids]
missing = [r for r in featured_rel_ids if r not in rel_ids]
assert not missing, f'featured relations missing: {missing}'
routes_doc = json.load(open(os.path.join(DATA, 'routes', 'routes.json'), encoding='utf-8'))
route_ids = [r['id'] for r in routes_doc['routes']]
suggested = [r for r in ['route-writing-to-ai', 'route-life-to-human'] if r in route_ids]
featured_sections = ['universe', 'life', 'human-evolution', 'ancient-world', 'science', 'technology', 'philosophy', 'it-history']
section_ids = {s['id'] for s in SECTIONS}
assert set(featured_sections) <= section_ids, f'unknown sections: {set(featured_sections) - section_ids}'
featured_discoveries = ['e-dna', 'e-maxwell', 'e-relativity', 'e-quantum', 'e-galileo', 'e-mendel']
disc_nodes = [n for n in nodes if n['type'] == 'discovery']
if not featured_discoveries:
    featured_discoveries = [n['id'] for n in disc_nodes[:6]]
for did in featured_discoveries:
    assert did in by_id and by_id[did]['type'] == 'discovery', f'featured discovery invalid: {did}'

with open(os.path.join(OUT, 'home.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniHome/1.0',
        'lastReviewed': REVIEW,
        'startEra': 'ancient-civilizations',
        'featuredRelations': featured,
        'suggestedRoutes': suggested,
        'featuredSections': featured_sections,
        'featuredDiscoveries': featured_discoveries,
        'searchHints': ['Гутенберг', 'Рим', 'ДНК', 'неолит', 'телеграф', 'Кант', 'буддизм'],
        'mapPlaceholder': 'Найти место: Париж, Багдад, Ласко…',
        'stats': {'nodes': len(mini_nodes), 'relations': rel_count, 'eras': len(ERAS), 'sections': len(SECTIONS),
                  'places': len(places_list)},
    }, f, ensure_ascii=False, indent=1)

# Диагностика покрытия: узлы, не попавшие ни в одну эпоху/раздел
in_eras = set()
for e in ERAS:
    in_eras.update(e['nodeIds'])
in_sections = set()
for s in SECTIONS:
    in_sections.update(s['nodeIds'])
in_cats = set()
for e in ERAS:
    for c in e['categories']:
        in_cats.update(c.get('nodeIds', []))
uncovered_cats = sorted(set(by_id) - in_cats)
print('nodes not in any era category:', len(uncovered_cats), uncovered_cats[:10])
uncovered_eras = sorted(set(by_id) - in_eras)
uncovered_sections = sorted(set(by_id) - in_sections)
print('nodes not in any era:', len(uncovered_eras), uncovered_eras[:10])
print('nodes not in any section:', len(uncovered_sections), uncovered_sections[:10])
with open(os.path.join(OUT, 'mini-index.json'), 'w', encoding='utf-8') as f:
    json.dump({
        'schema': 'YUGATNeoTIME.HistoryMiniIndex/1.0',
        'generatedFrom': 'history/data/trunks/*.json',
        'lastReviewed': REVIEW,
        'counts': {'nodes': len(mini_nodes), 'relations': rel_count},
        'nodes': mini_nodes,
    }, f, ensure_ascii=False, indent=1)

print(f"mini meta: {len(mini_eras)} eras, {len(mini_sections)} sections, {len(mini_nodes)} nodes")
for e in mini_eras:
    print(f"  era {e['id']:<22} {e['nodeCount']:>3} nodes")
print()
for s in mini_sections:
    print(f"  section {s['id']:<18} {s['nodeCount']:>3} nodes")
empty = [s['id'] for s in mini_sections if s['nodeCount'] == 0]
print("empty sections:", empty)
empty_eras = [e['id'] for e in mini_eras if e['nodeCount'] == 0]
print("empty eras:", empty_eras)
