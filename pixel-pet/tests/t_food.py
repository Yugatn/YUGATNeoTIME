#!/usr/bin/env python3
# t_food.py — Кухня+: каши, салаты, мультиварка, пароварка (docs/PROMPT-FOOD-EXT.md)
# Запуск: python3 t_food.py  →  «FOOD TEST OK»
import os, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("PP_URL", "http://127.0.0.1:8000/")
SHOTS = os.environ.get("PP_SHOTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots"))
os.makedirs(SHOTS, exist_ok=True)

SEED = """() => { const bad=['tama_pet_v1','tama_planner_v2','tama_planner_v1','tama_planner_hist_v1',
  'tama_planner_bak_v1','tama_active_pet_v1','tama_pet_backup_v1','pixelpet_seen_birth'];
  for (const k of bad) try { localStorage.removeItem(k); } catch(e) {}
  localStorage.setItem('tama_pet_v1', JSON.stringify({ ver:1, name:'Кухарка', species:'cat',
    born: Date.now() - 8*36e5, gen: 1, created: true })); }"""

STOCK = """() => { const p = TamaHooks.getPet();
  p.pantry = { buckwheat:5, hercules:5, milk:5, fruit:5, honey:5, butter:5, veg:5, greens:5, berries:5,
    egg:5, bread:5, cheese:5, rice:5, fish:5, sugar:5 }; }"""

def s(cond, msg):
    if not cond:
        raise AssertionError(msg)

def run():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(2500)
        page.evaluate(SEED)
        page.reload()
        page.wait_for_timeout(2500)
        page.evaluate("() => { try { if (window.Passing) Passing.stop(); } catch(e){} const m=document.getElementById('modal'); if(m) m.classList.remove('on'); if (window.Badges) Badges.check = () => {}; }")
        if page.locator("#birthOverlay.on").count():
            page.evaluate("() => { try { Birth.close(); } catch(e){} }")
        page.wait_for_timeout(300)

        def close_modal():
            page.evaluate("() => { const m=document.getElementById('modal'); if(m) m.classList.remove('on'); }")

        def cook(ids, tech):
            page.evaluate(STOCK)
            page.evaluate("() => Food.openCook()")
            page.wait_for_timeout(250)
            page.click(f"#cookBody [data-tech='{tech}']")
            page.wait_for_timeout(120)
            for i in ids:
                page.click(f"#cookBody [data-ing='{i}']")
            page.click("#cookGo")
            page.wait_for_timeout(400)
            # достижения могут перезаписать окно блюда — собираем и берём не-«Достижение»
            titles = []
            for _ in range(3):
                if not page.locator("#modal.on").count():
                    break
                tt = page.locator("#modalTitle").inner_text()
                tx = page.locator("#modalText").inner_text().replace("\n", " ")
                titles.append((tt, tx))
                close_modal()
                page.wait_for_timeout(250)
            dish = next(((t, x) for t, x in titles if "Достижение" not in t), (None, None))
            page.wait_for_timeout(150)
            return dish

        # A. Гречка: плита и мультиварка (бонус +2 здоровья)
        t, x = cook(['buckwheat'], 'stove')
        s(t and 'Гречка' in t, f"A1: гречка на плите: {t}")
        s('Здоровье +4' in x, f"A1: без бонуса плиты: {x}")
        t, x = cook(['buckwheat'], 'multicooker')
        s(t and 'Гречка' in t, f"A2: гречка в мультиварке: {t}")
        s('Здоровье +6' in x and 'мультиварке' in x, f"A2: бонус мультиварки: {x}")
        print("A. Гречка: плита (+4❤️) и мультиварка (+6❤️) ✓")

        # B. Геркулес: добавки фрукты/мёд/масло — любые и сразу несколько
        t, x = cook(['hercules', 'milk', 'fruit', 'honey'], 'multicooker')
        s(t == '🥣 Геркулесовая каша с фруктами и мёдом', f"B1: имя с добавками: {t}")
        t, x = cook(['hercules', 'milk', 'butter'], 'stove')
        s(t == '🥣 Геркулесовая каша с маслом', f"B2: с маслом: {t}")
        t, x = cook(['hercules', 'milk', 'fruit', 'honey', 'butter'], 'multicooker')
        s(t == '🥣 Геркулесовая каша с фруктами, мёдом и маслом', f"B3: все добавки: {t}")
        s('Здоровье +10' in x, f"B3: эффекты сложены: {x}")
        print("B. Геркулес: с фруктами, мёдом, маслом и всем сразу ✓")

        # C. Салаты: овощной и фруктовый
        t, x = cook(['veg', 'greens'], 'stove')
        s(t == '🥗 Овощной салат', f"C1: овощной салат: {t}")
        t, x = cook(['fruit', 'berries'], 'stove')
        s(t == '🍓 Фруктовый салат', f"C2: фруктовый салат: {t}")
        print("C. Овощной и фруктовый салаты ✓")

        # D. Овощи на пару: ТОЛЬКО пароварка; на плите отказ БЕЗ списания
        veg0 = page.evaluate("() => TamaHooks.getPet().pantry.veg")
        t, x = cook(['veg'], 'stove')
        veg1 = page.evaluate("() => TamaHooks.getPet().pantry.veg")
        s(t is None, f"D1: на плите не готовится: {t}")
        s(veg0 == veg1, f"D1: продукты не списаны: {veg0} -> {veg1}")
        s('нужна' in page.evaluate("() => document.getElementById('toast').textContent"), "D1: подсказка о технике")
        t, x = cook(['veg'], 'steam')
        s(t == '♨️ Овощи на пару', f"D2: овощи на пару: {t}")
        print("D. Овощи на пару: только «На пару», на плите отказ без списания ✓")

        # E. Старые рецепты живы + магазин знает новые продукты
        t, x = cook(['egg', 'milk'], 'stove')
        s(t == '🍳 Омлет', f"E1: старый рецепт цел: {t}")
        page.evaluate("() => Food.openShop()")
        page.wait_for_timeout(250)
        names = page.evaluate("() => [...document.querySelectorAll('#cookBody [data-buy]')].map(b => b.textContent)")
        joined = ' '.join(names)
        for w in ['Гречка', 'Геркулес', 'Мёд', 'Масло', 'Зелень', 'Ягоды']:
            s(w in joined, f"E2: продукт в магазине: {w}")
        print("E. Старые рецепты и магазин (6 новых продуктов) ✓")

        s(not errors, f"консольные ошибки: {errors[:3]}")
        page.screenshot(path=os.path.join(SHOTS, "50-food.png"))
        browser.close()
    print("=== FOOD TEST OK ===")

if __name__ == "__main__":
    try:
        run()
    except Exception as e:
        print("FAIL:", e)
        sys.exit(1)
