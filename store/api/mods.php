<?php
// Lista los mods de ../mods/*/mod.json y añade el hash SHA-256 de main.js
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
$out = [];
foreach (glob(__DIR__ . '/../mods/*/mod.json') as $f) {
  $dir = dirname($f);
  $m = json_decode(file_get_contents($f), true);
  if (!$m || !isset($m['id']) || !file_exists("$dir/main.js")) continue;
  if ($m['id'] !== basename($dir)) continue;               // el id debe coincidir con la carpeta
  $m['sha256'] = hash_file('sha256', "$dir/main.js");
  $out[] = $m;
}
echo json_encode($out, JSON_UNESCAPED_UNICODE);
