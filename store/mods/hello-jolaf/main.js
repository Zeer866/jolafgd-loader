// `mod` = API del mod, `Mods` = cargador, `game` = objeto del juego
mod.log('Hola desde un mod!');
mod.on('level:start', lvl => mod.log('Nivel iniciado:', lvl));
// Ejemplo de hook (estilo Geode): mod.patch(game, 'jump', (orig, ...a) => { mod.log('salto'); return orig(...a); });
