// Genera _site/ para GitHub Pages: copia los mods y crea mods.json con el hash SHA-256 de cada main.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const OUT = '_site', out = [];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'mods'), { recursive: true });
for (const id of fs.existsSync('mods') ? fs.readdirSync('mods') : []) {
  const man = path.join('mods', id, 'mod.json'), js = path.join('mods', id, 'main.js');
  if (!/^[a-z0-9_-]+$/i.test(id) || !fs.existsSync(man) || !fs.existsSync(js)) { console.warn('Ignorado:', id); continue; }
  const m = JSON.parse(fs.readFileSync(man, 'utf8'));
  if (m.id !== id) { console.warn('El id no coincide con la carpeta:', id); continue; }
  m.sha256 = crypto.createHash('sha256').update(fs.readFileSync(js)).digest('hex');
  fs.mkdirSync(path.join(OUT, 'mods', id), { recursive: true });
  fs.copyFileSync(man, path.join(OUT, 'mods', id, 'mod.json'));
  fs.copyFileSync(js, path.join(OUT, 'mods', id, 'main.js'));
  out.push(m);
}
fs.writeFileSync(path.join(OUT, 'mods.json'), JSON.stringify(out));
fs.writeFileSync(path.join(OUT, 'index.html'), '<!doctype html><meta charset="utf-8"><title>JolafGD Mods</title><body style="font-family:system-ui;background:#12061f;color:#f5e9ff;padding:24px"><h1>JolafGD Mod Store</h1><p>' + out.length + ' mods publicados.</p>');
console.log('Mods publicados:', out.map(m => m.id).join(', ') || '(ninguno)');
