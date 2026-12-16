/* JolafGD Mod Loader v1 — incluir en index.html ANTES del código del juego */
(() => {
  const STORE = window.JOLAF_STORE_URL || 'https://TU-USUARIO.github.io/TU-REPO';
  const KEY = 'jolaf.mods';
  const listeners = {};
  const running = {};

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = d => localStorage.setItem(KEY, JSON.stringify(d));
  const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map(b => b.toString(16).padStart(2, '0')).join('');

  const Mods = {
    // eventos: el juego llama Mods.emit('level:start', {...}) y los mods escuchan con mod.on(...)
    emit(ev, data) { (listeners[ev] || []).slice().forEach(f => { try { f.fn(data); } catch (e) { console.error('[mod]', ev, e); } }); },

    async fetchList() { const r = await fetch(STORE + '/mods.json'); if (!r.ok) throw new Error('Tienda no disponible'); return r.json(); },

    async install(info) {
      const code = await (await fetch(`${STORE}/mods/${info.id}/main.js`)).text();
      if (info.sha256 && await sha256(code) !== info.sha256) throw new Error('Hash incorrecto: mod corrupto o modificado');
      const d = read(); d[info.id] = { ...info, code, enabled: true }; write(d);
      Mods.load(info.id);
    },

    uninstall(id) { Mods.unload(id); const d = read(); delete d[id]; write(d); },

    setEnabled(id, on) { const d = read(); if (!d[id]) return; d[id].enabled = on; write(d); on ? Mods.load(id) : Mods.unload(id); },

    load(id) {
      const m = read()[id]; if (!m || !m.enabled || running[id]) return;
      const undo = [];
      const api = {
        id, version: m.version,
        log: (...a) => console.log(`[${id}]`, ...a),
        on(ev, fn) { const l = { fn }; (listeners[ev] ||= []).push(l); undo.push(() => listeners[ev].splice(listeners[ev].indexOf(l), 1)); },
        patch(obj, name, wrapper) { // hook estilo Geode: wrapper(original, ...args)
          const orig = obj[name];
          obj[name] = function (...a) { return wrapper.call(this, orig.bind(this), ...a); };
          undo.push(() => { obj[name] = orig; });
        },
        save: (k, v) => localStorage.setItem(`jolaf.mod.${id}.${k}`, JSON.stringify(v)),
        load: (k, def) => { try { return JSON.parse(localStorage.getItem(`jolaf.mod.${id}.${k}`)) ?? def; } catch { return def; } },
        onUnload: null,
      };
      try { new Function('mod', 'Mods', 'game', m.code)(api, Mods, window.game); running[id] = { api, undo }; }
      catch (e) { console.error(`[mod:${id}] error al cargar`, e); undo.forEach(u => u()); }
    },

    unload(id) { const r = running[id]; if (!r) return; try { r.api.onUnload && r.api.onUnload(); } catch {} r.undo.forEach(u => u()); delete running[id]; },

    loadAll() { Object.keys(read()).forEach(Mods.load); },
    installed: read,
  };
  window.Mods = Mods;

  /* ---------- UI: botón MOD + tienda ---------- */
  const css = `
  #modBtn{position:fixed;top:12px;right:12px;z-index:99998;padding:10px 18px;border:0;border-radius:10px;font:700 15px system-ui;color:#fff;background:linear-gradient(135deg,#7c3aed,#ec4899);box-shadow:0 4px 14px #0006}
  #modPanel{position:fixed;inset:0;z-index:99999;background:#12061fee;display:none;flex-direction:column;font-family:system-ui;color:#f5e9ff}
  #modPanel header{display:flex;align-items:center;gap:8px;padding:14px;background:#1d0b30}
  #modPanel header h2{flex:1;margin:0;font-size:18px}
  #modPanel button{border:0;border-radius:8px;padding:8px 12px;font-weight:600;color:#fff;background:#7c3aed}
  #modPanel button.pink{background:#ec4899}#modPanel button.gray{background:#4b3a63}
  #modList{overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
  .modCard{background:#2a1245;border-radius:12px;padding:12px;display:flex;gap:10px;align-items:center}
  .modCard div{flex:1}.modCard small{opacity:.7;display:block}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement('button'); btn.id = 'modBtn'; btn.textContent = 'MOD';
  const panel = document.createElement('div'); panel.id = 'modPanel';
  panel.innerHTML = `<header><h2>Mods</h2><button id="tabStore">Tienda</button><button id="tabInst" class="gray">Instalados</button><button id="modClose" class="pink">✕</button></header><div id="modList"></div>`;
  document.addEventListener('DOMContentLoaded', () => { document.body.append(btn, panel); });
  if (document.body) document.body.append(btn, panel);

  const list = () => panel.querySelector('#modList');
  const card = (m, actions) => { const c = document.createElement('div'); c.className = 'modCard';
    c.innerHTML = `<div><b>${esc(m.name)}</b> <small>v${esc(m.version)} · ${esc(m.author || '')}</small><small>${esc(m.description || '')}</small></div>`;
    actions.forEach(([t, cls, fn]) => { const b = document.createElement('button'); b.textContent = t; if (cls) b.className = cls; b.onclick = fn; c.appendChild(b); });
    return c; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function showStore() {
    list().innerHTML = 'Cargando…';
    try {
      const mods = await Mods.fetchList(), inst = read(); list().innerHTML = '';
      if (!mods.length) list().textContent = 'Aún no hay mods en la tienda.';
      mods.forEach(m => list().appendChild(card(m, inst[m.id]
        ? [['Instalado', 'gray', () => {}]]
        : [['Instalar', 'pink', async e => { e.target.textContent = '…'; try { await Mods.install(m); showStore(); } catch (err) { alert(err.message); showStore(); } }]])));
    } catch (e) { list().textContent = 'No se pudo conectar con la tienda.'; }
  }
  function showInstalled() {
    const inst = read(); list().innerHTML = '';
    if (!Object.keys(inst).length) list().textContent = 'No tienes mods instalados.';
    Object.values(inst).forEach(m => list().appendChild(card(m, [
      [m.enabled ? 'Desactivar' : 'Activar', 'gray', () => { Mods.setEnabled(m.id, !m.enabled); showInstalled(); }],
      ['Borrar', 'pink', () => { Mods.uninstall(m.id); showInstalled(); }]])));
  }
  btn.onclick = () => { panel.style.display = 'flex'; showStore(); };
  panel.querySelector('#modClose').onclick = () => panel.style.display = 'none';
  panel.querySelector('#tabStore').onclick = showStore;
  panel.querySelector('#tabInst').onclick = showInstalled;

  window.addEventListener('load', () => Mods.loadAll());
})();
