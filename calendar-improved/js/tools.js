/**
 * Side tools: stopwatch/countdown, simple FX rates, weather snapshot.
 * Network features degrade gracefully offline.
 */
(function (global) {
  'use strict';

  const timerState = {
    sw: { running: false, started: 0, elapsed: 0, tick: null },
    cd: { running: false, ends: 0, left: 0, tick: null, targetMs: 5 * 60 * 1000 }
  };

  function formatMs(ms) {
    ms = Math.max(0, Math.floor(ms));
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
    return [m, sec].map((n) => String(n).padStart(2, '0')).join(':') + '.' + String(Math.floor((ms % 1000) / 100));
  }

  function swStart(onTick) {
    const t = timerState.sw;
    if (t.running) return;
    t.running = true;
    t.started = Date.now() - t.elapsed;
    t.tick = setInterval(() => {
      t.elapsed = Date.now() - t.started;
      if (onTick) onTick(formatMs(t.elapsed));
    }, 100);
  }
  function swStop(onTick) {
    const t = timerState.sw;
    if (!t.running) return;
    t.running = false;
    clearInterval(t.tick);
    t.elapsed = Date.now() - t.started;
    if (onTick) onTick(formatMs(t.elapsed));
  }
  function swReset(onTick) {
    const t = timerState.sw;
    t.running = false;
    clearInterval(t.tick);
    t.elapsed = 0;
    if (onTick) onTick(formatMs(0));
  }

  function cdSetMinutes(min) {
    timerState.cd.targetMs = Math.max(1, Number(min) || 1) * 60 * 1000;
    if (!timerState.cd.running) timerState.cd.left = timerState.cd.targetMs;
  }
  function cdStart(onTick, onEnd) {
    const t = timerState.cd;
    if (t.running) return;
    if (!t.left) t.left = t.targetMs;
    t.running = true;
    t.ends = Date.now() + t.left;
    t.tick = setInterval(() => {
      t.left = Math.max(0, t.ends - Date.now());
      if (onTick) onTick(formatMs(t.left));
      if (t.left <= 0) {
        cdStop();
        if (onEnd) onEnd();
        try {
          if (Notification.permission === 'granted') {
            new Notification('Таймер', { body: 'Время вышло', tag: 'yt-countdown' });
          }
        } catch {}
      }
    }, 200);
  }
  function cdStop() {
    const t = timerState.cd;
    t.running = false;
    clearInterval(t.tick);
    if (t.ends) t.left = Math.max(0, t.ends - Date.now());
  }
  function cdReset(onTick) {
    cdStop();
    timerState.cd.left = timerState.cd.targetMs;
    if (onTick) onTick(formatMs(timerState.cd.left));
  }

  async function fetchFx(base = 'USD', symbols = ['RUB', 'EUR', 'CNY']) {
    const cacheKey = 'yugatneotime.calendar.fx.cache.v1';
    try {
      const url = 'https://open.er-api.com/v6/latest/' + encodeURIComponent(base);
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('fx http');
      const data = await res.json();
      if (!data || !data.rates) throw new Error('fx shape');
      const rates = {};
      symbols.forEach((s) => {
        if (data.rates[s] != null) rates[s] = data.rates[s];
      });
      const payload = {
        base: data.base_code || base,
        date: data.time_last_update_utc || new Date().toISOString(),
        rates,
        source: 'open.er-api.com'
      };
      try {
        if (global.YTStorage && YTStorage.cacheSet) await YTStorage.cacheSet('fx:' + base, payload, 6 * 3600 * 1000);
        else localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), payload }));
      } catch {}
      return payload;
    } catch (e) {
      try {
        if (global.YTStorage && YTStorage.cacheGet) {
          const c = await YTStorage.cacheGet('fx:' + base);
          if (c) return { ...c, stale: true };
        }
        const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (cached && cached.payload) return { ...cached.payload, stale: true };
      } catch {}
      return { base, date: null, rates: { RUB: null, EUR: null, CNY: null }, offline: true, error: String(e.message || e) };
    }
  }

  async function fetchWeather(city = 'Moscow') {
    const cacheKey = 'yugatneotime.calendar.weather.cache.v1';
    const cities = {
      Moscow: { lat: 55.75, lon: 37.62, label: 'Москва' },
      SaintPetersburg: { lat: 59.93, lon: 30.33, label: 'Санкт-Петербург' },
      Ulyanovsk: { lat: 54.31, lon: 48.4, label: 'Ульяновск' },
      Minsk: { lat: 53.9, lon: 27.57, label: 'Минск' },
      Kyiv: { lat: 50.45, lon: 30.52, label: 'Киев' }
    };
    const c = cities[city] || cities.Moscow;
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto';
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('weather http');
      const data = await res.json();
      const cur = data.current || {};
      const payload = {
        city: c.label, cityKey: city,
        temperature: cur.temperature_2m, wind: cur.wind_speed_10m,
        code: cur.weather_code, time: cur.time, source: 'open-meteo.com'
      };
      try {
        if (global.YTStorage && YTStorage.cacheSet) await YTStorage.cacheSet('weather:' + city, payload, 30 * 60 * 1000);
        else localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), payload }));
      } catch {}
      return payload;
    } catch (e) {
      try {
        if (global.YTStorage && YTStorage.cacheGet) {
          const c2 = await YTStorage.cacheGet('weather:' + city);
          if (c2) return { ...c2, stale: true };
        }
        const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (cached && cached.payload) return { ...cached.payload, stale: true };
      } catch {}
      return { city: c.label, offline: true, error: String(e.message || e) };
    }
  }

  function weatherLabel(code) {
    const map = {
      0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно',
      45: 'Туман', 48: 'Изморозь', 51: 'Морось', 61: 'Дождь', 71: 'Снег',
      80: 'Ливень', 95: 'Гроза'
    };
    return map[code] || 'Код ' + code;
  }

  global.YTTools = {
    formatMs, swStart, swStop, swReset,
    cdSetMinutes, cdStart, cdStop, cdReset,
    fetchFx, fetchWeather, weatherLabel, timerState
  };
})(window);
