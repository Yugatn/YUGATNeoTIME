(function (root) {
  "use strict";

  const MENU_SECTIONS = [
    {
      id: "home",
      num: "01",
      title: "01 · Главная",
      items: [
        { label: "Главная PSY-TOOLS (философия, законы АС)", path: "", tags: "главная философия амбивалентный солипсизм законы", cat: "home", kind: "", category: "" },
        { label: "Каталог всех методик (110 карточек)", path: "psychology/", tags: "каталог все методики список", cat: "home", kind: "", category: "" },
      ]
    },
    {
      id: "academy",
      num: "02",
      title: "02 · Академия",
      items: [
        { label: "YUGATNEO Academy · 15 факультетов, 18 курсов", path: "academy/", tags: "академия школа курсы факультеты уроки геймификация питомец", cat: "academy", kind: "", category: "" },
      ]
    },
    {
      id: "psy",
      num: "03",
      title: "03 · Психология",
      items: [
        { group: true, label: "— Личность и характер (22)", path: "@group:\u041b\u0438\u0447\u043d\u043e\u0441\u0442\u044c \u0438 \u0445\u0430\u0440\u0430\u043a\u0442\u0435\u0440", tags: "Личность и характер", cat: "psy" },
        { label: "Пятифакторный профиль (OCEAN)", path: "psychology/big-five-facets/", tags: "Пятифакторный профиль (OCEAN) 50 утверждений · 5 факторов и 10 граней · биполярный спектр. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_big5_history_v1"], draftKeys: ["psy_big5_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Компас ценностей и действий", path: "psychology/values-compass/", tags: "Компас ценностей и действий Круг Шварца × ACT-согласованность · карта разрывов. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_values_compass_hist_v1"], draftKeys: ["psy_values_compass_state_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Формула темперамента Белова (%)", path: "psychology/belov-modern/", tags: "Формула темперамента Белова (%) 80 современных утверждений, формула Т = Х%+С%+Ф%+М% = 100% и круговая диаграмма. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_belov_modern_hist_v1"], draftKeys: ["psy_belov_modern_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Профиль психотипов (8 радикалов)", path: "psychology/psychotypes/", tags: "Профиль психотипов (8 радикалов) 40 утверждений, 8 характерологических радикалов в % и 8-осевой радар. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_psychotypes_hist_v1"], draftKeys: ["psy_psychotypes_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Синдром самозванца и компетентность", path: "psychology/impostor-calibration/", tags: "Синдром самозванца и компетентность 4 механизма в %, круговая диаграмма и дневник фактов компетентности. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_impostor_hist_v1"], draftKeys: ["psy_impostor_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Локус контроля и зона влияния", path: "psychology/locus-control/", tags: "Локус контроля и зона влияния Интернальность vs экстернальность (100%), 6 сфер и матрица кругов влияния. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_locus_hist_v1"], draftKeys: ["psy_locus_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Профиль перфекционизма (адаптивный vs дезадаптивный)", path: "psychology/perfectionism-profile/", tags: "Профиль перфекционизма (адаптивный vs дезадаптивный) 20 пунктов · 4 оси перфекционизма в % и круговая диаграмма · разграничение стандартов и страха ошибки · PNG/PDF Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_perfectionism_hist_v1"], draftKeys: ["psy_perfectionism_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Толерантность к неопределённости", path: "psychology/uncertainty-tolerance/", tags: "Толерантность к неопределённости 20 пунктов · 4 опоры в неизвестности в % · круговая диаграмма + радар · карта известных и неизвестных Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_uncertainty_hist_v1"], draftKeys: ["psy_uncertainty_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Самосострадание vs внутренний критик (К. Нефф)", path: "psychology/self-compassion/", tags: "Самосострадание vs внутренний критик (К. Нефф) 20 пунктов · 4 опоры самосострадания в % · круговая диаграмма + радар · письмо поддержки себе Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_self_compassion_hist_v1"], draftKeys: ["psy_self_compassion_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Временная перспектива (Ф. Зимбардо, совр.)", path: "psychology/time-perspective/", tags: "Временная перспектива (Ф. Зимбардо, совр.) 20 пунктов · 5 ориентаций во времени в % · круговая диаграмма + радар · калибровка горизонта Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_time_persp_hist_v1"], draftKeys: ["psy_time_persp_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Самоэффективность и агентность (А. Бандура)", path: "psychology/self-efficacy/", tags: "Самоэффективность и агентность (А. Бандура) 20 пунктов · 4 опоры агентности в % · круговая диаграмма + радар · копилка преодолений Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_self_efficacy_hist_v1"], draftKeys: ["psy_self_efficacy_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Осмысленность жизни и горизонт целей", path: "psychology/meaning-purpose/", tags: "Осмысленность жизни и горизонт целей 20 пунктов · 4 опоры осмысленности в % · круговая диаграмма + радар · карта живых смыслов Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_meaning_hist_v1"], draftKeys: ["psy_meaning_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Внутренние эго-состояния (Родитель / Взрослый / Ребёнок)", path: "psychology/inner-roles-transactional/", tags: "Внутренние эго-состояния (Родитель / Взрослый / Ребёнок) 20 пунктов · 5 эго-состояний в % · круговая диаграмма + 5-осевой радар · переключение во Взрослого Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_ego_states_hist_v1"], draftKeys: ["psy_ego_states_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Индекс субъективного благополучия (PERMA+)", path: "psychology/life-satisfaction/", tags: "Индекс субъективного благополучия (PERMA+) 20 пунктов · 5 опор благополучия в % · круговая диаграмма + 5-осевой радар · план «Маленький плюс» Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_perma_hist_v1"], draftKeys: ["psy_perma_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Опросник Кеттелла", path: "cattell/", tags: "Опросник Кеттелла Инструмент психологического исследования с методическими ограничениями. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["cattell_history_v1", "cattell_saved_v2"], draftKeys: ["cattell_draft_v3"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Психогеометрия", path: "dellinger/", tags: "Психогеометрия Рефлексия о предпочтениях; не диагностический вывод. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["dellinger_history_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Цветовые предпочтения", path: "color-temperament-test/", tags: "Цветовые предпочтения Упражнение для исследования предпочтений. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["color_temp_history_v1"], draftKeys: ["eugene_color_temp_test_v3"], kind: "utility_app", category: "C_author_original" },
        { label: "Колесо кандидата", path: "candidate-wheel/", tags: "Колесо кандидата Структурирование самооценки и профессиональных целей. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["candidate_wheel_records_v1"], kind: "utility_app", category: "C_author_original" },
        { label: "Профиль ранних схем (Дж. Янг · 5 доменов)", path: "psychology/young-schemas/", tags: "Профиль ранних схем (Дж. Янг · 5 доменов) 25 пунктов · 5 доменов схема-терапии в % + карточка Здорового Взрослого · не диагноз. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_young_schemas_hist_v1"], draftKeys: ["psy_young_schemas_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Межличностный октант (Т. Лири · 8 стилей)", path: "psychology/leary-interpersonal/", tags: "Межличностный октант (Т. Лири · 8 стилей) 32 пункта · 8 октантов общения в % на круговой и радарной диаграмме + PNG/PDF. Личность и характер", cat: "psy", sub: "Личность и характер", keys: ["psy_leary_octant_hist_v1"], draftKeys: ["psy_leary_octant_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Формула темперамента Белова (классика)", path: "psychology/belov-temperament/", tags: "Формула темперамента Белова (классика) Классический расчёт формулы темперамента по методике А. Белова. Личность и характер", cat: "psy", sub: "Личность и характер", kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Психогеометрия (компактная)", path: "psychology/psychogeometry/", tags: "Психогеометрия (компактная) Быстрая версия психогеометрического профиля по 5 фигурам Деллингер. Личность и характер", cat: "psy", sub: "Личность и характер", kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { group: true, label: "— Эмоции и стресс (9)", path: "@group:\u042d\u043c\u043e\u0446\u0438\u0438 \u0438 \u0441\u0442\u0440\u0435\u0441\u0441", tags: "Эмоции и стресс", cat: "psy" },
        { label: "Баланс ресурсов и выгорания", path: "psychology/burnout-energy/", tags: "Баланс ресурсов и выгорания 24 пункта · модель JD-R · матрица «Нагрузка × Ресурс». Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_burnout_history_v1"], draftKeys: ["psy_burnout_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Эмоциональный компас", path: "psychology/emotional-compass/", tags: "Эмоциональный компас Самонаблюдение + 8 кейсов · словарь 36 оттенков чувств. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_emo_compass_hist_v1"], draftKeys: ["psy_emo_compass_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Копинг-стратегии в стрессе", path: "psychology/coping-strategies/", tags: "Копинг-стратегии в стрессе 32 пункта · 8 стратегий совладания · роза копинга. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_coping_hist_v1"], draftKeys: ["psy_coping_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Устойчивость и адаптивность", path: "psychology/resilience-adaptability/", tags: "Устойчивость и адаптивность 6 опор восстановления, Остаток и личный протокол опоры в шторм. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_resilience_hist_v1"], draftKeys: ["psy_resilience_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Ритм сна и восстановления", path: "psychology/sleep-recovery/", tags: "Ритм сна и восстановления Модель Ru-SATED, циркадный круг и мягкий 7-дневный эксперимент. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_sleep_recovery_hist_v1"], draftKeys: ["psy_sleep_recovery_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Карта триггеров стресса и тела", path: "psychology/stress-triggers/", tags: "Карта триггеров стресса и тела 4 канала стресса в %, круговая диаграмма и 3-минутный план стабилизации. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_stress_triggers_hist_v1"], draftKeys: ["psy_stress_triggers_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Руминация, тревожные циклы и выход в действие", path: "psychology/rumination-worry/", tags: "Руминация, тревожные циклы и выход в действие 20 пунктов · 4 контура мысленной жвачки в % · круговая диаграмма + радар · протокол «Стоп-цикл» Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_rumination_hist_v1"], draftKeys: ["psy_rumination_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Скрининг тревоги, настроения и стресса (GAD/PHQ/PSS)", path: "psychology/anxiety-mood-screening/", tags: "Скрининг тревоги, настроения и стресса (GAD/PHQ/PSS) 24 пункта за 2 недели · 3 шкалы в % · круговая диаграмма + радар · не диагноз. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_anxiety_mood_hist_v1"], draftKeys: ["psy_anxiety_mood_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Карта зависимостей и привычек (24 фактора)", path: "psychology/addictions-habits/", tags: "Карта зависимостей и привычек (24 фактора) Алкоголь, никотин, кофе, чай, сахар, мясо, соцсети, игры, секс и др. · 9 градаций частоты + тяга + PNG/PDF. Эмоции и стресс", cat: "psy", sub: "Эмоции и стресс", keys: ["psy_addictions_hist_v1"], draftKeys: ["psy_addictions_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { group: true, label: "— Мышление и решения (8)", path: "@group:\u041c\u044b\u0448\u043b\u0435\u043d\u0438\u0435 \u0438 \u0440\u0435\u0448\u0435\u043d\u0438\u044f", tags: "Мышление и решения", cat: "psy" },
        { label: "Когнитивные искажения и рефрейминг", path: "psychology/cognitive-traps/", tags: "Когнитивные искажения и рефрейминг 12 ловушек мышления КПТ и журнал «Мысль → Факты → Остаток». Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_cog_traps_hist_v1"], draftKeys: ["psy_cog_traps_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Прокрастинация и фокус", path: "psychology/procrastination-focus/", tags: "Прокрастинация и фокус 6 механизмов откладывания и встроенный 5-минутный таймер старта. Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_procrast_hist_v1"], draftKeys: ["psy_procrast_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Архитектура решений", path: "psychology/decision-biases/", tags: "Архитектура решений 12 поведенческих дилемм, 6 эвристик выбора и премортем-чеклист. Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_decision_biases_hist_v1"], draftKeys: ["psy_decision_biases_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Ригидность и гибкость мышления", path: "psychology/cognitive-rigidity/", tags: "Ригидность и гибкость мышления 30 утверждений + 4 мини-кейса, 5 измерений в % и тренажёр «Разморозка правила». Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_cog_rigidity_hist_v1"], draftKeys: ["psy_cog_rigidity_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Исполнительные функции и рабочая память", path: "psychology/attention-executive/", tags: "Исполнительные функции и рабочая память 20 пунктов · 5 контуров самоорганизации в % · круговая диаграмма + радар · тренажёр опоры внимания Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_exec_func_hist_v1"], draftKeys: ["psy_exec_func_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Критическое мышление и информационная гигиена", path: "psychology/critical-thinking/", tags: "Критическое мышление и информационная гигиена 20 пунктов · 5 опор критического анализа в % · круговая диаграмма + радар · протокол проверки новости Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_crit_think_hist_v1"], draftKeys: ["psy_crit_think_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Метапознание и стратегии обучения", path: "psychology/learning-styles/", tags: "Метапознание и стратегии обучения 20 пунктов · 4 научно-обоснованных контура обучения в % · круговая диаграмма + радар · план освоения навыка Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_learning_meta_hist_v1"], draftKeys: ["psy_learning_meta_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Творческий стиль и дивергентное мышление", path: "psychology/creativity-divergent/", tags: "Творческий стиль и дивергентное мышление 20 пунктов · 4 контура креативности в % · круговая диаграмма + радар · инкубатор одной идеи Мышление и решения", cat: "psy", sub: "Мышление и решения", keys: ["psy_creativity_hist_v1"], draftKeys: ["psy_creativity_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { group: true, label: "— Память и внимание (1)", path: "@group:\u041f\u0430\u043c\u044f\u0442\u044c \u0438 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435", tags: "Память и внимание", cat: "psy" },
        { label: "Пиктограмма А. Р. Лурии (холст + память)", path: "psychology/luria-pictogram/", tags: "Пиктограмма А. Р. Лурии (холст + память) Рисование символов для 12 понятий и фаза воспроизведения · опосредованная память в %. Память и внимание", cat: "psy", sub: "Память и внимание", keys: ["psy_luria_pictogram_v1"], kind: "projective", category: "D_educational_experimental" },
        { group: true, label: "— Мотивация и карьера (12)", path: "@group:\u041c\u043e\u0442\u0438\u0432\u0430\u0446\u0438\u044f \u0438 \u043a\u0430\u0440\u044c\u0435\u0440\u0430", tags: "Мотивация и карьера", cat: "psy" },
        { label: "Мотивация по Герчикову (совр., %)", path: "psychology/gerchikov-modern/", tags: "Мотивация по Герчикову (совр., %) 25 современных ситуаций, круговая диаграмма 100%, радар и PNG/PDF. Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_gerchikov_modern_hist_v1"], draftKeys: ["psy_gerchikov_modern_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Цифровая гигиена и дофаминовая нагрузка", path: "psychology/digital-wellbeing/", tags: "Цифровая гигиена и дофаминовая нагрузка 20 пунктов · 4 контура цифровой нагрузки в % · круговая диаграмма + радар · протокол офлайн-границ Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_digital_well_hist_v1"], draftKeys: ["psy_digital_well_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Архитектура привычек и автоматизмов", path: "psychology/habit-architecture/", tags: "Архитектура привычек и автоматизмов 20 пунктов · 4 опоры устойчивых привычек в % · круговая диаграмма + радар · конструктор петли привычки Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_habit_arch_hist_v1"], draftKeys: ["psy_habit_arch_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Хронотип и суточные окна продуктивности", path: "psychology/chronotype-energy/", tags: "Хронотип и суточные окна продуктивности 20 пунктов · 4 контура суточной энергии в % · круговая диаграмма + радар · карта дня по биоритму Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_chronotype_hist_v1"], draftKeys: ["psy_chronotype_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Поток и вовлечённость в деятельность", path: "psychology/flow-engagement/", tags: "Поток и вовлечённость в деятельность 20 пунктов · 4 условия состояния потока в % · круговая диаграмма + радар · рецепт входа в поток Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_flow_eng_hist_v1"], draftKeys: ["psy_flow_eng_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Якоря карьеры (Э. Шейн, современная редакция)", path: "psychology/career-anchors/", tags: "Якоря карьеры (Э. Шейн, современная редакция) 24 пункта · 6 карьерных якорей в % · круговая диаграмма + 6-осевой радар · фильтр вакансий и проектов Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_career_anchors_hist_v1"], draftKeys: ["psy_career_anchors_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Современные стили лидерства и влияния", path: "psychology/leadership-styles/", tags: "Современные стили лидерства и влияния 20 пунктов · 5 стилей лидерства в % · круговая диаграмма + 5-осевой радар · выбор стиля под контекст Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_leadership_hist_v1"], draftKeys: ["psy_leadership_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Командные роли (в традиции Белбина, совр.)", path: "psychology/team-roles/", tags: "Командные роли (в традиции Белбина, совр.) 24 пункта · 6 современных командных ролей в % · круговая диаграмма + 6-осевой радар · профиль роли Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_team_roles_hist_v1"], draftKeys: ["psy_team_roles_draft_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Готовность к переменам и навигация переходов", path: "psychology/change-readiness/", tags: "Готовность к переменам и навигация переходов 20 пунктов · 4 опоры в переменах в % · круговая диаграмма + радар · карта личного перехода Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_change_ready_hist_v1"], draftKeys: ["psy_change_ready_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Финансовая психология и денежные сценарии", path: "psychology/financial-psychology/", tags: "Финансовая психология и денежные сценарии 20 пунктов · 4 денежных паттерна в % · круговая диаграмма + радар · личное правило спокойных финансов Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["psy_fin_psy_hist_v1"], draftKeys: ["psy_fin_psy_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Мотивация по Герчикову", path: "gerchikov/", tags: "Мотивация по Герчикову Саморефлексия о трудовой мотивации. Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", keys: ["gerchikov_history_v1"], draftKeys: ["psyGerbV4"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Мотивация по Герчикову (30 п.)", path: "psychology/motivation-wheel/", tags: "Мотивация по Герчикову (30 п.) Колесо трудовой мотивации: 5 типов по методике В. И. Герчикова. Мотивация и карьера", cat: "psy", sub: "Мотивация и карьера", draftKeys: ["yugatneo-motivation-wheel-v2"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { group: true, label: "— Отношения и коммуникация (14)", path: "@group:\u041e\u0442\u043d\u043e\u0448\u0435\u043d\u0438\u044f \u0438 \u043a\u043e\u043c\u043c\u0443\u043d\u0438\u043a\u0430\u0446\u0438\u044f", tags: "Отношения и коммуникация", cat: "psy" },
        { label: "Стили поведения в конфликте", path: "psychology/conflict-styles/", tags: "Стили поведения в конфликте 30 дилемм · 5 стратегий · срез по 3 контекстам. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_conflict_history_v1"], draftKeys: ["psy_conflict_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Привязанность и личные границы", path: "psychology/attachment-boundaries/", tags: "Привязанность и личные границы Карта тревоги × избегания, 4 контура границ и формулы диалога. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_attach_bounds_hist_v1"], draftKeys: ["psy_attach_bounds_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Компас диалога и обратной связи", path: "psychology/communication-compass/", tags: "Компас диалога и обратной связи 16 пунктов + 8 кейсов и конструктор бережного сообщения. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_comm_compass_hist_v1"], draftKeys: ["psy_comm_compass_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Ассертивность и уверенная коммуникация", path: "psychology/assertiveness-rights/", tags: "Ассертивность и уверенная коммуникация 20 пунктов · 4 опоры ассертивности в % · круговая диаграмма + радар · тренажёр спокойного «нет» Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_assertiveness_hist_v1"], draftKeys: ["psy_assertiveness_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Психологическая безопасность и доверие в команде", path: "psychology/trust-safety/", tags: "Психологическая безопасность и доверие в команде 20 пунктов · 4 опоры безопасности в % · круговая диаграмма + радар · шаг укрепления доверия Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_trust_safety_hist_v1"], draftKeys: ["psy_trust_safety_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Контуры эмпатии и защита от эмоционального заражения", path: "psychology/empathy-contours/", tags: "Контуры эмпатии и защита от эмоционального заражения 20 пунктов · 4 контура эмпатии в % · круговая диаграмма + радар · практика «Моё / Чужое» Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_empathy_hist_v1"], draftKeys: ["psy_empathy_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Социальная батарейка и баланс интро-/экстраверсии", path: "psychology/social-energy/", tags: "Социальная батарейка и баланс интро-/экстраверсии 20 пунктов · 4 режима социальной энергии в % · круговая диаграмма + радар · расписание контактов Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_social_energy_hist_v1"], draftKeys: ["psy_social_energy_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Устойчивость к манипуляциям и газлайтингу", path: "psychology/manipulation-shield/", tags: "Устойчивость к манипуляциям и газлайтингу 20 пунктов · 4 опоры психологической защиты в % · круговая диаграмма + радар · протокол проверки фактов Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_manip_shield_hist_v1"], draftKeys: ["psy_manip_shield_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Языки заботы, поддержки и признания", path: "psychology/love-care-languages/", tags: "Языки заботы, поддержки и признания 20 пунктов · 5 каналов заботы в % · круговая диаграмма + радар · памятка для близких Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_care_lang_hist_v1"], draftKeys: ["psy_care_lang_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Переговорный профиль и поиск взаимовыгодных решений", path: "psychology/negotiation-style/", tags: "Переговорный профиль и поиск взаимовыгодных решений 20 пунктов · 4 опоры сильных переговоров в % · круговая диаграмма + радар · лист подготовки к переговорам Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_negotiation_hist_v1"], draftKeys: ["psy_negotiation_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Аудит 5 контуров личных границ", path: "psychology/boundary-audit/", tags: "Аудит 5 контуров личных границ 20 пунктов · 5 контуров границ в % · круговая диаграмма + 5-осевой радар · план защиты границ Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_boundary_audit_hist_v1"], draftKeys: ["psy_boundary_audit_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { label: "Социометрия Морено", path: "psychology/moreno-sociometry/", tags: "Социометрия Морено Социоматрица, интерактивная социограмма и сравнение волн. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Рабочие отношения", path: "work-relations/", tags: "Рабочие отношения Инструмент исследования профессионального взаимодействия. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["workRelationsWheelV1Journal", "workRelationsWheelV1Values"], kind: "utility_app", category: "C_author_original" },
        { label: "Эмоциональный интеллект (EQ · 5 компетенций)", path: "psychology/eq-intelligence/", tags: "Эмоциональный интеллект (EQ · 5 компетенций) 25 ситуаций · осознание, саморегуляция, мотивация, эмпатия и социальные навыки в %. Отношения и коммуникация", cat: "psy", sub: "Отношения и коммуникация", keys: ["psy_eq_intel_hist_v1"], draftKeys: ["psy_eq_intel_draft_v1"], kind: "questionnaire_selfreport", category: "C_author_original" },
        { group: true, label: "— Проективные методики (13)", path: "@group:\u041f\u0440\u043e\u0435\u043a\u0442\u0438\u0432\u043d\u044b\u0435 \u043c\u0435\u0442\u043e\u0434\u0438\u043a\u0438", tags: "Проективные методики", cat: "psy" },
        { label: "Психогеометрия Деллингер (v2)", path: "psychology/susan-dellinger/", tags: "Тест Сьюзен Деллингер (Психогеометрия) 5 геометрических фигур + 15 ситуаций · круговая диаграмма 100% · секундомер · PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_susan_dellinger_v1"], kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { label: "Проективный тест Роршаха (10 симметричных пятен)", path: "psychology/rorschach-inkblots/", tags: "Проективный тест Роршаха (10 симметричных пятен) 10 авторских пятен · латентность отклика · детерминанты и локализация (%) · секундомер · PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_rorschach_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Тематический апперцептивный тест (ТАТ — 8 сцен)", path: "psychology/tat-stories/", tags: "Тематический апперцептивный тест (ТАТ — 8 сцен) 8 сюжетных иллюстраций · карта мотивов и исходов (%) · секундомер · PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_tat_stories_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Проективный тест Сонди (симпатии и антипатии)", path: "psychology/szondi-portraits/", tags: "Проективный тест Сонди (симпатии и антипатии) 4 серии × 8 архетипических образов · 8-факторный баланс (+/−/±) · секундомер · PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_szondi_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Метафорические ассоциативные карты (МАК — 24 карты)", path: "psychology/metaphor-cards/", tags: "Метафорические ассоциативные карты (МАК — 24 карты) 24 художественные SVG-карты + слова-подсказки · 3 расклада в открытую/вслепую · секундомер · PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_metaphor_cards_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Проективный тест «Кактус» и «Дерево Коха» (Холст)", path: "psychology/cactus-tree-test/", tags: "Проективный тест «Кактус» и «Дерево Коха» (Холст) Встроенный холст для рисования + протокол признаков · секундомер · экспорт рисунка и отчёта PNG/PDF Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_cactus_tree_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Дом, дерево, человек (проективный протокол)", path: "psychology/house-tree-person/", tags: "Дом, дерево, человек (проективный протокол) 82 признака · первичная интерпретация · Остаток · экспорт Проективные методики", cat: "psy", sub: "Проективные методики", kind: "projective", category: "D_educational_experimental" },
        { label: "Несуществующее животное", path: "psychology/imaginary-animal/", tags: "Несуществующее животное 30 признаков рисунка · проективный разбор · экспорт Проективные методики", cat: "psy", sub: "Проективные методики", kind: "projective", category: "D_educational_experimental" },
        { label: "Человек под дождём", path: "psychology/person-in-rain/", tags: "Человек под дождём 30 признаков ресурса в стрессе · первичная интерпретация Проективные методики", cat: "psy", sub: "Проективные методики", kind: "projective", category: "D_educational_experimental" },
        { label: "Рисунок семьи", path: "psychology/family-drawing/", tags: "Рисунок семьи 30 признаков семейных ролей и дистанции · проективный протокол Проективные методики", cat: "psy", sub: "Проективные методики", kind: "projective", category: "D_educational_experimental" },
        { label: "Незаконченные предложения", path: "psychology/sentence-completion/", tags: "Незаконченные предложения 24 тематических импульса · письменная проективная рефлексия Проективные методики", cat: "psy", sub: "Проективные методики", kind: "projective", category: "D_educational_experimental" },
        { label: "Фрустрационный тест Розенцвейга (12 сцен)", path: "psychology/rosenzweig-frustration/", tags: "Фрустрационный тест Розенцвейга (12 сцен) 12 иллюстрированных SVG-ситуаций · матрица E/I/M × OD/ED/NP и индекс адаптации GCR. Проективные методики", cat: "psy", sub: "Проективные методики", keys: ["psy_rosenzweig_v1"], kind: "projective", category: "D_educational_experimental" },
        { label: "Цветовой тест Люшера", path: "psychology/luscher-color/", tags: "Цветовой тест Люшера Выбор цветовых предпочтений и проективный анализ эмоционального тонуса. Проективные методики", cat: "psy", sub: "Проективные методики", kind: "questionnaire_selfreport", category: "B_adapted_scientific_claimed" },
        { group: true, label: "— Тренажёры и практики (2)", path: "@group:\u0422\u0440\u0435\u043d\u0430\u0436\u0451\u0440\u044b \u0438 \u043f\u0440\u0430\u043a\u0442\u0438\u043a\u0438", tags: "Тренажёры и практики", cat: "psy" },
        { label: "Диалог с собой 2.0 — коучинг", path: "psychology/coaching/", tags: "Диалог с собой 2.0 — коучинг 242 коучинговых вопроса для спокойного самостоятельного разбора задач. Тренажёры и практики", cat: "psy", sub: "Тренажёры и практики", kind: "reflective_practice", category: "D_educational_experimental" },
        { label: "Письменная рефлексия", path: "psychology/therapy-reflection/", tags: "Письменная рефлексия 36 тем и 441 вопрос для дневниковой саморефлексии и проработки ситуаций. Тренажёры и практики", cat: "psy", sub: "Тренажёры и практики", kind: "reflective_practice", category: "D_educational_experimental" },
      ]
    },
    {
      id: "skills",
      num: "04",
      title: "04 · Развитие навыков",
      items: [
        { label: "Когнитивный тренажёр психолога", path: "psychology/psychologist-lab/", tags: "Когнитивный тренажёр психолога Учебные кейсы, консультации и саморефлексия на бумаге.", cat: "skills", kind: "educational_simulator", category: "D_educational_experimental" },
        { label: "Тренажер Югатна", path: "psychology/life-quest/", tags: "Тренажер Югатна Возрастная психология · 30 уровней · 6 мини-игр и рефлексия.", cat: "skills", keys: ["yugatna-life-quest-experiments-v1"], kind: "educational_simulator", category: "D_educational_experimental" },
        { label: "Гибкие навыки", path: "skills/", tags: "Гибкие навыки Практика навыков и наблюдение за развитием.", cat: "skills", keys: ["psyV6A", "psyV6"], kind: "utility_app", category: "D_educational_experimental" },
        { label: "Тренажёр", path: "trainer/", tags: "Тренажёр Упражнения для самостоятельной практики.", cat: "skills", kind: "educational_simulator", category: "D_educational_experimental" },
        { label: "Здоровье и активность", path: "activity-health/", tags: "Здоровье и активность Наблюдение за собственными привычками и активностью.", cat: "skills", keys: ["activityHealthWheelV1Journal", "activityHealthWheelV1Values"], kind: "utility_app", category: "C_author_original" },
      ]
    },
    {
      id: "trainers",
      num: "05",
      title: "05 · Тренажёры",
      items: [
        { label: "IQ-проба (32 задания)", path: "psychology/iq-test/", tags: "Тест на определение уровня IQ (32 задания + матрицы 3×3) Визуальные матрицы Равена, числа, вербалика, логика · шкала IQ 70–145 · секундомер · PNG/PDF", cat: "trainers", keys: ["psy_iq_test_v1"], kind: "cognitive_test", category: "D_educational_experimental" },
        { label: "Восприятие времени", path: "time-perception/", tags: "Восприятие времени Исследование субъективной оценки времени.", cat: "trainers", kind: "utility_app", category: "C_author_original" },
        { label: "Таблицы Шульте и Горбова–Шульте", path: "psychology/schulte-tables/", tags: "Таблицы Шульте и Горбова-Шульте (мс) 5×5 классика + красно-чёрная таблица · расчёт ЭР, ВР и ПУ с миллисекундным секундомером.", cat: "trainers", keys: ["psy_schulte_v1"], kind: "cognitive_test", category: "D_educational_experimental" },
        { label: "Проба Струпа", path: "psychology/stroop-test/", tags: "Тест Струпа (интерференция, мс) 3 этапа: нейтральные, конгруэнтные и конфликтные слова · индекс интерференции в мс.", cat: "trainers", keys: ["psy_stroop_v1"], kind: "cognitive_test", category: "D_educational_experimental" },
        { label: "Проба N-back", path: "psychology/n-back/", tags: "Тест N-back (рабочая память · Dual) 1-back / 2-back / 3-back (позиция 3×3 или Dual позиция+буква) · индекс d-prime и RT.", cat: "trainers", keys: ["psy_nback_v1"], kind: "cognitive_test", category: "D_educational_experimental" },
        { label: "IQ Lab — тест мышления", path: "psychology/iq-lab/", tags: "IQ Lab — тест мышления Логические задачи, последовательности и тренировка аналитического мышления.", cat: "trainers", keys: ["yugatneo-iq-v2-history"], draftKeys: ["yugatneo-iq-v2"], kind: "cognitive_test", category: "D_educational_experimental" },
        { label: "Мировые часы", path: "mini-apps/world-clock/", tags: "Мировые часы Сопоставление часовых поясов.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Песочные часы", path: "mini-apps/sand-clock/", tags: "Песочные часы Интервальный таймер.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Таймер упражнений", path: "mini-apps/exercise-timer/", tags: "Таймер упражнений Цели, интервалы, журнал упражнений.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Возраст и стаж", path: "mini-apps/age-tenure/", tags: "Возраст и стаж Календарный калькулятор трудовых периодов.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Квадрат Пифагора", path: "mini-apps/pythagoras/", tags: "Квадрат Пифагора Развлекательный инструмент, не научная диагностика.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Натальная карта", path: "mini-apps/natal-chart/", tags: "Натальная карта Астрологический инструмент, не научная диагностика.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Время и звонки · CRM", path: "mini-apps/client-desk/", tags: "Время и звонки · CRM Организация звонков и рабочего времени.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
        { label: "Конструктор сообщений · CRM", path: "mini-apps/message-builder/", tags: "Конструктор сообщений · CRM Модульные сообщения, шаблоны и отработка возражений.", cat: "trainers", kind: "utility_app", category: "NOT_A_METHODOLOGY" },
      ]
    },
    {
      id: "wheels",
      num: "06",
      title: "06 · Колёса баланса",
      items: [
        { label: "Основное колесо баланса", path: "wheel/", tags: "Основное колесо баланса Оценка 9 сфер жизни с целями, историей изменений и экспортом PNG/PDF.", cat: "wheels", keys: ["wheelBalanceV3Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Конструктор своего колеса", path: "wheel/custom/", tags: "Конструктор своего колеса Соберите индивидуальное колесо баланса со своими лучами и шкалами.", cat: "wheels", keys: ["wheelBalanceCustomV1"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Здоровье", path: "wheel/health/", tags: "Колесо: Здоровье Сон, питание, движение, энергия и телесное самочувствие по лучам.", cat: "wheels", keys: ["wheelNestedV2_health_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Работа и карьера", path: "wheel/work/", tags: "Колесо: Работа и карьера Нагрузка, смысл, рост, коллеги и профессиональный баланс.", cat: "wheels", keys: ["wheelNestedV2_work_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Финансы", path: "wheel/finance/", tags: "Колесо: Финансы Доходы, расходы, подушка безопасности и финансовая устойчивость.", cat: "wheels", keys: ["wheelNestedV2_finance_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Отношения и семья", path: "wheel/relationships/", tags: "Колесо: Отношения и семья Близость, доверие, поддержка, границы и совместное время.", cat: "wheels", keys: ["wheelNestedV2_relationships_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Друзья и общение", path: "wheel/social/", tags: "Колесо: Друзья и общение Круг общения, социальная опора, клубы и качество контактов.", cat: "wheels", keys: ["wheelNestedV2_social_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Личное развитие", path: "wheel/development/", tags: "Колесо: Личное развитие Обучение, навыки, книги, менторство и горизонт роста.", cat: "wheels", keys: ["wheelNestedV2_development_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Отдых и восстановление", path: "wheel/rest/", tags: "Колесо: Отдых и восстановление Паузы, досуг, переключение, отпуск и восполнение ресурса.", cat: "wheels", keys: ["wheelNestedV2_rest_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Творчество и самореализация", path: "wheel/creativity/", tags: "Колесо: Творчество и самореализация Идеи, проекты, самовыражение и творческий поток.", cat: "wheels", keys: ["wheelNestedV2_creativity_Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо: Самоосознание и рефлексия", path: "wheel/self_awareness/", tags: "Колесо: Самоосознание и рефлексия Ценности, внутренние опоры, внимание к состояниям и честность с собой.", cat: "wheels", keys: ["wheelBalanceSelfAwarenessValues"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо привычек и зависимостей", path: "wheel/dependencies/", tags: "Колесо привычек и зависимостей Спокойная фиксация частоты привычек, контроля и точек замены.", cat: "wheels", keys: ["psyToolsHabitFrequencyV1"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо добродетелей (этика и VIA)", path: "wheel/virtues/", tags: "Колесо добродетелей (этика и VIA) Оценка поступков и качеств через 5 философских моделей и VIA.", cat: "wheels", keys: ["wheelBalanceVirtuesV1"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Гибкие навыки детей (6–16 лет)", path: "wheel/soft-skills/", tags: "Гибкие навыки детей (6–16 лет) Возрастные колёса развития soft skills для детей и подростков.", cat: "wheels", keys: ["psyToolsSoftSkillsV1"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо страхов", path: "wheel/fear/", tags: "Колесо страхов Карта тревог, страхов, зоны выбора и внутренних опор.", cat: "wheels", keys: ["wheelFearV3Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо сексуальности", path: "wheel/sexuality/", tags: "Колесо сексуальности Близость, взаимность, телесный комфорт, согласие и личные границы.", cat: "wheels", keys: ["wheelSexualityV3Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колесо деструктивности", path: "wheel/destructiveness/", tags: "Колесо деструктивности Самонаблюдение импульсов, резких реакций и точек экологичной разрядки.", cat: "wheels", keys: ["wheelDestructivenessV3Values"], kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "Колёса баланса (18 инструментов)", path: "wheel/hub.html", tags: "Колёса баланса (18 инструментов) Основное колесо, конструктор, 9 сфер жизни, 6 тематических колёс, кабинет и экспорт PNG/PDF.", cat: "wheels", kind: "wheel", category: "NOT_A_METHODOLOGY" },
      ]
    },
    {
      id: "research",
      num: "07",
      title: "07 · Исследовательская лаборатория",
      items: [
        { label: "Матрица девяти потоков (КДИ-9)", path: "research/nine-streams/", tags: "Матрица девяти потоков Исследовательские материалы о субъективном восприятии.", cat: "research", kind: "academy_or_research", category: "NOT_A_METHODOLOGY" },
        { label: "Исследования · Сознание и восприятие", path: "research/", tags: "Исследования Каталог исследовательских материалов.", cat: "research", kind: "academy_or_research", category: "NOT_A_METHODOLOGY" },
      ]
    },
    {
      id: "cabinet",
      num: "08",
      title: "08 · Личный кабинет",
      items: [
        { label: "Кабинет самонаблюдения", path: "psychology/profile-hub.html", tags: "Кабинет самонаблюдения Единый локальный обзор методик («Модель + Остаток») и JSON-архив.", cat: "cabinet", kind: "navigation_or_service", category: "C_author_original" },
        { label: "Батареи и маршруты методик (6 пакетов)", path: "psychology/batteries.html", tags: "Батареи и маршруты методик (6 пакетов) Готовые подборки из 4–5 связанных тестов с автопрогрессом и общим PDF-отчётом.", cat: "cabinet", kind: "navigation_or_service", category: "C_author_original" },
        { label: "Личный кабинет колёс баланса", path: "wheel/cabinet.html", tags: "Личный кабинет колёс баланса Сводка всех заполненных колёс, история, сравнение и общий экспорт PDF.", cat: "cabinet", kind: "wheel", category: "NOT_A_METHODOLOGY" },
        { label: "QA-проверка публикации", path: "psychology/qa.html", tags: "QA-проверка публикации Самопроверка доступности и целостности всех страниц платформы.", cat: "cabinet", kind: "navigation_or_service", category: "C_author_original" },
      ]
    },
  ];

  const CATEGORY_CHIPS = [
    { id: "all", label: "Все" },
    { id: "wheels", label: "Колёса баланса" },
    { id: "energy", label: "Стресс и сон" },
    { id: "mind", label: "Мысли и решения" },
    { id: "relations", label: "Отношения и диалог" },
    { id: "identity", label: "Личность и карьера" },
    { id: "practice", label: "Проективные и тренажёры" }
  ];

  // Избранное и недавние хранятся локально; это не данные о человеке, а навигационные закладки.
  const FAV_KEY = "psy_menu_fav_v1";
  const RECENT_KEY = "psy_menu_recent_v1";

  function readStore(key) {
    if (typeof localStorage === "undefined") return [];
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(raw) ? raw.filter(function (x) { return typeof x === "string"; }) : [];
    } catch (e) { return []; }
  }
  function writeStore(key, list) {
    if (typeof localStorage === "undefined") return;
    try { localStorage.setItem(key, JSON.stringify(list.slice(0, 40))); } catch (e) {}
  }
  function toggleFavourite(path) {
    const cur = readStore(FAV_KEY);
    const i = cur.indexOf(path);
    if (i === -1) cur.unshift(path); else cur.splice(i, 1);
    writeStore(FAV_KEY, cur);
    return cur;
  }
  function rememberRecent(path) {
    if (!path) return;
    const cur = readStore(RECENT_KEY).filter(function (x) { return x !== path; });
    cur.unshift(path);
    writeStore(RECENT_KEY, cur);
  }
  function itemPathOf(it) { return (it.path || "").split("?")[0]; }
  function findItemByPath(path) {
    for (let s = 0; s < MENU_SECTIONS.length; s++) {
      for (let i = 0; i < MENU_SECTIONS[s].items.length; i++) {
        const it = MENU_SECTIONS[s].items[i];
        if (!it.group && itemPathOf(it) === path) return { item: it, section: MENU_SECTIONS[s] };
      }
    }
    return null;
  }
  function buildBreadcrumb(currentPath) {
    // currentPath — «сырой» путь вида "/YUGATNEO-ACADEMY/psychology/iq-test/"; ищем по хвосту,
    // чтобы не зависеть от базового URL (сайт живёт и в /psy-tools/, и в /YUGATNEO-ACADEMY/).
    let p = String(currentPath || "");
    try { p = new URL(p).pathname; } catch (e) {}
    const m = p.match(/(?:psychology|wheel|mini-apps|research|academy)\/.*$/) || p.match(/skills\/.*$/);
    let rel = m ? m[0] : "";
    if (rel.endsWith("/index.html")) rel = rel.slice(0, -10);
    if (rel && !rel.endsWith("/") && rel.indexOf(".") === -1) rel += "/";
    const crumbs = [];
    const found = findItemByPath(rel);
    if (found) {
      crumbs.push({ label: found.section.title, path: null });
      const sub = found.item.sub;
      if (sub) crumbs.push({ label: sub, path: null });
      crumbs.push({ label: found.item.label, path: rel });
    } else if (rel) {
      crumbs.push({ label: "PSY-TOOLS", path: "" });
    }
    return crumbs;
  }

  function detectBaseUrl() {
    if (typeof document === "undefined") return "./";
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const raw = scripts[i].getAttribute("src") || "";
      if (raw.indexOf("assets/psy-menu.js") !== -1) {
        try {
          const full = new URL(raw, location.href);
          return new URL("../", full).href;
        } catch (e) {}
      }
    }
    if (location.pathname.indexOf("/YUGATNEO-ACADEMY/") === 0) return location.origin + "/YUGATNEO-ACADEMY/";
    return location.pathname.indexOf("/psy-tools/") === 0 ? location.origin + "/psy-tools/" : location.origin + "/";
  }

  function hasMeaningfulValue(raw) {
    if (!raw || raw.length <= 2 || raw === "[]" || raw === "{}") return false;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.some(function (v) {
          return v !== null && v !== undefined && v !== "";
        });
      }
      if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.wheels)) {
          return parsed.wheels.some(function (w) {
            return w && Array.isArray(w.rays) && w.rays.some(function (r) { return r && r.value !== null && r.value !== undefined; });
          });
        }
        if (parsed.records && typeof parsed.records === "object") {
          return Object.keys(parsed.records).length > 0;
        }
        if (parsed.entries && typeof parsed.entries === "object") {
          return Object.keys(parsed.entries).length > 0;
        }
        return Object.keys(parsed).length > 0;
      }
      return Boolean(parsed);
    } catch (e) {
      return raw.length > 2;
    }
  }

  function itemLocalStatus(item) {
    if (typeof localStorage === "undefined") return "none";
    const keys = item.keys || [];
    for (let i = 0; i < keys.length; i++) {
      try {
        if (hasMeaningfulValue(localStorage.getItem(keys[i]))) return "done";
      } catch (e) {}
    }
    const dKeys = item.draftKeys || [];
    for (let i = 0; i < dKeys.length; i++) {
      try {
        if (hasMeaningfulValue(localStorage.getItem(dKeys[i]))) return "draft";
      } catch (e) {}
    }
    return "none";
  }

  let cachedSearchEngine = null;
  function getSearchEngine() {
    if (root && root.PsySearch && typeof root.PsySearch.scoreMatch === "function") {
      return root.PsySearch;
    }
    if (cachedSearchEngine) return cachedSearchEngine;
    if (typeof require === "function") {
      try {
        cachedSearchEngine = require("./psy-search.js");
        return cachedSearchEngine;
      } catch (e) {}
    }
    return null;
  }

  function fallbackNormalize(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/([а-яa-z])\1+/g, "$1")
      .replace(/[^a-zа-я0-9]+/g, " ")
      .trim();
  }

  function scoreItem(query, item) {
    const eng = getSearchEngine();
    if (eng) {
      return eng.scoreMatch(query, {
        title: item.label || "",
        tags: item.tags || "",
        path: item.path || ""
      });
    }
    const qTokens = fallbackNormalize(query).split(" ").filter(Boolean);
    if (!qTokens.length) return 1;
    const hay = fallbackNormalize((item.label || "") + " " + (item.tags || "") + " " + (item.path || ""));
    for (let i = 0; i < qTokens.length; i++) {
      if (hay.indexOf(qTokens[i]) === -1) return 0;
    }
    return fallbackNormalize(item.label || "").indexOf(qTokens[0]) !== -1 ? 100 : 50;
  }

  function filterSections(query, cat) {
    const q = String(query || "").trim();
    const activeCat = cat || "all";
    const out = [];
    for (let s = 0; s < MENU_SECTIONS.length; s++) {
      const sec = MENU_SECTIONS[s];
      const scored = [];
      for (let i = 0; i < sec.items.length; i++) {
        const it = sec.items[i];
        if (q.length > 0 && it.group) continue; // заголовки подразделов при поиске не показываем
        // When typing a search query, search across ALL categories so nothing gets hidden by a chip lock
        const catOk = q.length > 0 || activeCat === "all" || it.cat === activeCat || sec.id === "nav";
        if (!catOk) continue;
        const sc = q.length > 0 ? scoreItem(q, it) : 1;
        if (sc > 0) scored.push({ item: it, score: sc, idx: i });
      }
      if (scored.length) {
        if (q.length > 0) {
          scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
        }
        out.push({
          id: sec.id,
          title: sec.title,
          topScore: scored[0].score,
          items: scored.map(function (x) { return x.item; })
        });
      }
    }
    if (q.length > 0) {
      out.sort(function (a, b) { return b.topScore - a.topScore; });
    }
    return out;
  }

  function normalizePath(href) {
    try {
      const u = new URL(href, location.href);
      return u.pathname.replace(/index\.html$/, "");
    } catch (e) {
      return href;
    }
  }

  function mount() {
    if (typeof document === "undefined" || document.getElementById("psyMethodMenu")) return;
    const baseHref = detectBaseUrl();
    const currentPath = normalizePath(location.href);

    const style = document.createElement("style");
    style.textContent = [
      "#psyMethodMenu{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));right:14px;z-index:2147480500;font:14px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#eef6f1}",
      "#psyMethodMenu *{box-sizing:border-box}",
      "#psyMethodMenu .pm-toggle{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:10px 16px;background:#19422a;color:#fff;border:2px solid #83e9a5;border-radius:999px;box-shadow:0 8px 26px rgba(0,0,0,.55);font:inherit;font-weight:700;cursor:pointer}",
      "#psyMethodMenu .pm-toggle:hover{background:#215838}",
      "#psyMethodMenu .pm-toggle:focus-visible,#psyMethodMenu a:focus-visible,#psyMethodMenu button:focus-visible,#psyMethodMenu input:focus-visible{outline:3px solid #83e9a5;outline-offset:2px}",
      "#psyMethodMenu .pm-drawer{position:fixed;bottom:calc(70px + env(safe-area-inset-bottom,0px));right:14px;width:min(390px,calc(100vw - 28px));max-height:min(78vh,680px);display:flex;flex-direction:column;background:#0d1410;border:1px solid #3c6d4d;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.78);overflow:hidden}",
      "#psyMethodMenu .pm-drawer[hidden]{display:none!important}",
      "#psyMethodMenu .pm-head{padding:13px 14px 10px;border-bottom:1px solid #264230;background:#101b14}",
      "#psyMethodMenu .pm-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
      "#psyMethodMenu .pm-title{font-size:14.5px;font-weight:800;color:#83e9a5;letter-spacing:.03em}",
      "#psyMethodMenu .pm-close{background:#18271e;border:1px solid #31583e;color:#dcebe2;border-radius:8px;min-height:30px;padding:2px 9px;font:inherit;font-size:13px;cursor:pointer}",
      "#psyMethodMenu .pm-search-wrap{position:relative;display:flex;align-items:center}",
      "#psyMethodMenu .pm-search{width:100%;padding:8px 32px 8px 11px;border-radius:10px;border:1px solid #31583e;background:#080d0a;color:#eef6f1;font:inherit;font-size:13.5px}",
      "#psyMethodMenu .pm-clear{position:absolute;right:6px;background:#1a2d22;border:1px solid #31583e;color:#cfe7d8;border-radius:7px;width:22px;height:22px;padding:0;line-height:1;font-size:12px;cursor:pointer;display:grid;place-items:center}",
      "#psyMethodMenu .pm-clear[hidden]{display:none!important}",
      "#psyMethodMenu .pm-hint{margin-top:6px;font-size:11.5px;color:#83e9a5}",
      "#psyMethodMenu .pm-hint[hidden]{display:none!important}",
      "#psyMethodMenu .pm-empty-btn{margin-top:8px;padding:7px 11px;border-radius:9px;border:1px solid #83e9a5;background:#19422a;color:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}",
      "#psyMethodMenu .pm-chips{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}",
      "#psyMethodMenu .pm-chip{padding:4px 9px;border-radius:999px;border:1px solid #2b4a36;background:#142019;color:#a7bcc0;font:inherit;font-size:11.5px;cursor:pointer}",
      "#psyMethodMenu .pm-chip[aria-pressed=true]{background:#204b30;color:#fff;border-color:#83e9a5;font-weight:700}",
      "#psyMethodMenu .pm-body{overflow:auto;overscroll-behavior:contain;padding:8px 12px 14px;flex:1}",
      "#psyMethodMenu .pm-sec-title{margin:11px 4px 5px!important;font:700 11px/1.25 system-ui,sans-serif!important;text-transform:uppercase!important;letter-spacing:.06em!important;color:#83e9a5!important}",
      "#psyMethodMenu .pm-sec-title:first-child{margin-top:3px!important}",
      "#psyMethodMenu .pm-sec-head{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;margin:11px 0 5px;padding:6px 8px;border-radius:9px;border:1px solid #2b4a36;background:#12201a;color:#83e9a5;font:700 11px/1.25 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}",
      "#psyMethodMenu .pm-sec-head[aria-expanded=true]{background:#17301f}",
      "#psyMethodMenu .pm-sec-head .pm-sec-count{font-weight:600;color:#9db9a8;letter-spacing:0}",
      "#psyMethodMenu .pm-group-title{margin:9px 4px 3px!important;font:700 11.5px/1.3 system-ui,sans-serif!important;color:#9fc7ac!important;border-top:1px dashed #264230;padding-top:6px}",
      "#psyMethodMenu .pm-fav-btn{flex:0 0 auto;width:26px;height:26px;padding:0;border:1px solid #2b4a36;border-radius:7px;background:#142019;color:#8fa89b;font-size:13px;line-height:1;cursor:pointer}",
      "#psyMethodMenu .pm-fav-btn[aria-pressed=true]{color:#ffd36e;border-color:#8a6b1f;background:#2a2210}",
      "#psyMethodMenu .pm-pinned{margin:2px 0 6px}",
      "#psyMethodMenu .pm-breadcrumb{font-size:11.5px;color:#93a89d;padding:6px 12px 0}",
      "#psyMethodMenu .pm-breadcrumb a{color:#83e9a5;text-decoration:none}",
      "#psyMethodMenu .pm-link{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:8px 10px!important;border-radius:10px!important;text-decoration:none!important;color:#e8f3ec!important;font:13.5px/1.35 system-ui,sans-serif!important;background:transparent!important;border:0!important;margin:1px 0!important}",
      "#psyMethodMenu .pm-link:hover{background:#192d21!important;color:#fff!important}",
      "#psyMethodMenu .pm-link[aria-current=page]{background:#204b30!important;color:#fff!important;font-weight:700!important}",
      "#psyMethodMenu .pm-dot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}",
      "#psyMethodMenu .pm-dot.done{background:#83e9a5}",
      "#psyMethodMenu .pm-dot.draft{background:#f5c57a}",
      "#psyMethodMenu .pm-dot.none{background:#304238}",
      "#psyMethodMenu .pm-foot{padding:8px 12px;border-top:1px solid #223b2b;background:#0b110d;font-size:11.5px;color:#93a89d;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}",
      "@media print{#psyMethodMenu{display:none!important}}"
    ].join("\n");
    document.head.appendChild(style);

    const wrap = document.createElement("nav");
    wrap.id = "psyMethodMenu";
    wrap.setAttribute("aria-label", "Меню выбора психологической методики и колёс баланса");

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "pm-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "psyMethodDrawer");
    toggle.innerHTML = '<span aria-hidden="true">☰</span><span>Меню методик</span>';

    const drawer = document.createElement("div");
    drawer.id = "psyMethodDrawer";
    drawer.className = "pm-drawer";
    drawer.hidden = true;

    const head = document.createElement("div");
    head.className = "pm-head";
    head.innerHTML =
      '<div class="pm-head-row"><span class="pm-title">Выбор методики · YUGATNEO / PSY-TOOLS</span><button type="button" class="pm-close" aria-label="Закрыть меню">✕</button></div>' +
      '<div class="pm-search-wrap"><input type="search" class="pm-search" placeholder="Поиск: IQ, Деллингер, Герчиков, Белов, Роршах, МАК, колесо..." aria-label="Поиск методики" autocomplete="off"><button type="button" class="pm-clear" aria-label="Очистить поиск" hidden>✕</button></div>' +
      '<div class="pm-hint" hidden>Поиск идёт по всем методикам (с учётом опечаток, ё/е и синонимов)</div>' +
      '<div class="pm-chips" role="group" aria-label="Фильтр по теме"></div>';

    const crumb = document.createElement("div");
    crumb.className = "pm-breadcrumb";
    crumb.setAttribute("aria-label", "Текущий раздел");
    try {
      const crumbs = buildBreadcrumb(currentPath);
      if (crumbs.length) {
        crumb.innerHTML = crumbs.map(function (c, i) {
          const txt = escHtml(c.label);
          const part = (i > 0 && c.path !== null) ? '<a href="' + escHtml(new URL(c.path, baseHref).href) + '">' + txt + "</a>" : txt;
          return (i ? " › " : "") + part;
        }).join("");
      } else {
        crumb.hidden = true;
      }
    } catch (e) { crumb.hidden = true; }

    const body = document.createElement("div");
    body.className = "pm-body";

    const foot = document.createElement("div");
    foot.className = "pm-foot";
    foot.innerHTML = '<span>● есть замеры · ◐ черновик · Alt+M</span><span id="psyMenuCount"></span>';

    head.appendChild(crumb);
    drawer.appendChild(head);
    drawer.appendChild(body);
    drawer.appendChild(foot);
    wrap.appendChild(drawer);
    wrap.appendChild(toggle);
    document.body.appendChild(wrap);

    const searchInput = head.querySelector(".pm-search");
    const clearBtn = head.querySelector(".pm-clear");
    const hintEl = head.querySelector(".pm-hint");
    const chipsBox = head.querySelector(".pm-chips");
    const closeBtn = head.querySelector(".pm-close");
    const countEl = foot.querySelector("#psyMenuCount");

    let activeCat = "all";
    let openSections = [];

    function escHtml(v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    CATEGORY_CHIPS.forEach(function (ch) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pm-chip";
      btn.textContent = ch.label;
      btn.setAttribute("aria-pressed", String(ch.id === activeCat));
      btn.addEventListener("click", function () {
        activeCat = ch.id;
        if (searchInput.value) searchInput.value = "";
        chipsBox.querySelectorAll(".pm-chip").forEach(function (b, idx) {
          b.setAttribute("aria-pressed", String(CATEGORY_CHIPS[idx].id === activeCat));
        });
        renderList();
      });
      chipsBox.appendChild(btn);
    });

    function renderList() {
      body.replaceChildren();
      const qVal = (searchInput.value || "").trim();
      clearBtn.hidden = !qVal;
      hintEl.hidden = !qVal;
      const filtered = filterSections(qVal, activeCat);
      let totalShown = 0;
      if (!filtered.length) {
        const emptyWrap = document.createElement("div");
        emptyWrap.style.cssText = "color:#9da9bb;font-size:13px;padding:12px 6px";
        const empty = document.createElement("p");
        empty.style.margin = "0";
        empty.textContent = "По запросу «" + qVal + "» ничего не найдено. Попробуйте другое слово или сбросьте поиск.";
        const resetB = document.createElement("button");
        resetB.type = "button";
        resetB.className = "pm-empty-btn";
        resetB.textContent = "Показать все методики";
        resetB.addEventListener("click", function () {
          searchInput.value = "";
          activeCat = "all";
          chipsBox.querySelectorAll(".pm-chip").forEach(function (b, idx) {
            b.setAttribute("aria-pressed", String(CATEGORY_CHIPS[idx].id === "all"));
          });
          renderList();
          searchInput.focus();
        });
        emptyWrap.appendChild(empty);
        emptyWrap.appendChild(resetB);
        body.appendChild(emptyWrap);
        countEl.textContent = "0 найдено";
        return;
      }
      function makeLink(it) {
        totalShown++;
        const row = document.createElement("div");
        row.className = "pm-row";
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "4px";
        const a = document.createElement("a");
        a.className = "pm-link";
        a.style.flex = "1 1 auto";
        const targetUrl = new URL(it.path, baseHref).href;
        a.href = targetUrl;
        if (normalizePath(targetUrl) === currentPath) {
          a.setAttribute("aria-current", "page");
        }
        const span = document.createElement("span");
        span.textContent = it.label;
        a.appendChild(span);
        if (it.keys || it.draftKeys) {
          const st = itemLocalStatus(it);
          const dot = document.createElement("span");
          dot.className = "pm-dot " + st;
          dot.title = st === "done" ? "Есть локальные замеры" : (st === "draft" ? "Есть черновик" : "Ещё не пройдено (Остаток)");
          a.appendChild(dot);
        }
        a.addEventListener("click", function () { rememberRecent(itemPathOf(it)); });
        row.appendChild(a);

        const fav = document.createElement("button");
        fav.type = "button";
        fav.className = "pm-fav-btn";
        fav.setAttribute("aria-label", "В избранное: " + it.label);
        fav.title = "В избранное";
        const favOn = readStore(FAV_KEY).indexOf(itemPathOf(it)) !== -1;
        fav.setAttribute("aria-pressed", String(favOn));
        fav.textContent = favOn ? "★" : "☆";
        fav.addEventListener("click", function (ev) {
          ev.preventDefault();
          toggleFavourite(itemPathOf(it));
          renderList();
        });
        row.appendChild(fav);
        return row;
      }

      function makeSection(sec) {
        const items = sec.items;
        const real = items.filter(function (i) { return !i.group; });
        const head = document.createElement("button");
        head.type = "button";
        head.className = "pm-sec-head";
        const collapsed = !qVal && openSections.indexOf(sec.id) === -1;
        head.setAttribute("aria-expanded", String(!collapsed));
        head.innerHTML = "<span>" + escHtml(sec.title) + "</span><span class=\"pm-sec-count\">" + real.length + "</span>";
        head.addEventListener("click", function () {
          const wasOpen = openSections.indexOf(sec.id) !== -1;
          if (wasOpen) openSections = openSections.filter(function (x) { return x !== sec.id; });
          else openSections.push(sec.id);
          renderList();
        });
        body.appendChild(head);
        if (collapsed) return;

        let groupOpen = false;
        items.forEach(function (it) {
          if (it.group) {
            const g = document.createElement("div");
            g.className = "pm-group-title";
            g.textContent = it.label;
            body.appendChild(g);
            groupOpen = true;
            return;
          }
          body.appendChild(makeLink(it));
        });
      }

      // Избранное и недавние показываем только при пустом поиске
      if (!qVal) {
        const favs = readStore(FAV_KEY);
        const favItems = favs.map(function (p) { const f = findItemByPath(p); return f ? f.item : null; }).filter(Boolean);
        if (favItems.length) {
          const box = document.createElement("div");
          box.className = "pm-pinned";
          const t = document.createElement("div");
          t.className = "pm-sec-title";
          t.textContent = "Избранное";
          box.appendChild(t);
          favItems.forEach(function (it) { box.appendChild(makeLink(it)); });
          body.appendChild(box);
        }
        const recents = readStore(RECENT_KEY);
        const recentItems = recents.map(function (p) { const f = findItemByPath(p); return f ? f.item : null; }).filter(Boolean);
        if (recentItems.length) {
          const box2 = document.createElement("div");
          box2.className = "pm-pinned";
          const t2 = document.createElement("div");
          t2.className = "pm-sec-title";
          t2.textContent = "Недавние";
          box2.appendChild(t2);
          recentItems.slice(0, 5).forEach(function (it) { box2.appendChild(makeLink(it)); });
          body.appendChild(box2);
        }
      }
      filtered.forEach(function (sec) { makeSection(sec); });
      countEl.textContent = totalShown + " пунктов";
    }

    // при первом рендере поднимаем раздел, где находится открытая страница
    (function initOpenSection() {
      MENU_SECTIONS.forEach(function (sec) {
        sec.items.forEach(function (it) {
          if (it.group) return;
          try {
            if (normalizePath(new URL(it.path, baseHref).href) === currentPath) {
              if (openSections.indexOf(sec.id) === -1) openSections.push(sec.id);
            }
          } catch (e) {}
        });
      });
    })();

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) {
        renderList();
        const cur = body.querySelector('[aria-current="page"]');
        if (cur && cur.scrollIntoView) {
          try { cur.scrollIntoView({ block: "nearest" }); } catch (e) {}
        }
        searchInput.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(drawer.hidden);
    });
    closeBtn.addEventListener("click", function () {
      setOpen(false);
      toggle.focus();
    });
    searchInput.addEventListener("input", renderList);
    searchInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        const firstLink = body.querySelector("a.pm-link");
        if (firstLink) {
          ev.preventDefault();
          location.href = firstLink.href;
        }
      }
    });
    clearBtn.addEventListener("click", function () {
      searchInput.value = "";
      renderList();
      searchInput.focus();
    });

    if (!root.PsyShell && !document.getElementById("psy-shell-loader")) {
      const shs = document.createElement("script");
      shs.id = "psy-shell-loader";
      shs.src = new URL("assets/psy-shell.js?v=1", baseHref).href;
      document.head.appendChild(shs);
    } else if (root.PsyShell && typeof root.PsyShell.mountShellControlsIntoMenu === "function") {
      root.PsyShell.mountShellControlsIntoMenu();
    }

    if (!root.PsySearch && !document.getElementById("psy-search-loader")) {
      const ss = document.createElement("script");
      ss.id = "psy-search-loader";
      ss.src = new URL("assets/psy-search.js?v=1", baseHref).href;
      ss.onload = function () {
        if (searchInput.value) renderList();
      };
      document.head.appendChild(ss);
    }

    document.addEventListener("pointerdown", function (ev) {
      if (!drawer.hidden && !wrap.contains(ev.target)) {
        setOpen(false);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) {
        setOpen(false);
        toggle.focus();
      } else if (ev.altKey && (ev.key === "m" || ev.key === "M" || ev.key === "ь" || ev.key === "Ь")) {
        ev.preventDefault();
        setOpen(drawer.hidden);
      }
    });

    if (typeof document !== "undefined" && document.documentElement.getAttribute("data-psy-native-timer") !== "true") {
      if (root.PsyTimer && typeof root.PsyTimer.autoMount === "function") {
        root.PsyTimer.autoMount();
      } else if (!document.getElementById("psy-timer-loader")) {
        var ts = document.createElement("script");
        ts.id = "psy-timer-loader";
        ts.src = new URL("assets/psy-timer.js?v=1", baseHref).href;
        ts.onload = function () {
          if (root.PsyTimer && typeof root.PsyTimer.autoMount === "function") {
            root.PsyTimer.autoMount();
          }
        };
        document.head.appendChild(ts);
      }
    }

    root.PsyMethodMenu = {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      toggle: function () { setOpen(drawer.hidden); },
      sections: MENU_SECTIONS,
      filterSections: filterSections
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      MENU_SECTIONS: MENU_SECTIONS,
      CATEGORY_CHIPS: CATEGORY_CHIPS,
      filterSections: filterSections,
      hasMeaningfulValue: hasMeaningfulValue
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
