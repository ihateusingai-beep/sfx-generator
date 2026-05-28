#!/usr/bin/env node
/**
 * SFX Generator — FFmpeg lavfi hybrid
 * Uses aevalsrc (tones) + anoisesrc (noise) + amix
 * Usage: node sfx-generator.js [category] [count]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUT_DIR   = path.join(__dirname, 'output');
const MANIFEST = path.join(__dirname, 'sfx-manifest.json');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── SFX Library ────────────────────────────────────────────────────────────
// Each entry: { type, freq?, noise?, decay?, offset? }
// type: 'sine' | 'noise'
// freq: Hz for sine
// noise: 'white' | 'brown' | 'pink'
// decay: exponential falloff rate (higher = faster fade)
// offset: start time delay (seconds)
const SFX_TEMPLATES = {
  game: [
    { name: 'coin',          tones: [{ type: 'sine', freq: 880, decay: 10 }, { type: 'sine', freq: 1760, decay: 10, offset: 0.08 }] },
    { name: 'menu_select',   tones: [{ type: 'sine', freq: 440, decay: 20 }] },
    { name: 'menu_confirm',  tones: [{ type: 'sine', freq: 660, decay: 8 }, { type: 'sine', freq: 880, decay: 8, offset: 0.06 }] },
    { name: 'menu_back',     tones: [{ type: 'sine', freq: 330, decay: 15 }] },
    { name: 'menu_error',    tones: [{ type: 'sine', freq: 200, decay: 5 }] },
    { name: 'victory',       tones: [{ type: 'sine', freq: 523, decay: 6 }, { type: 'sine', freq: 659, decay: 6, offset: 0.1 }, { type: 'sine', freq: 784, decay: 6, offset: 0.2 }, { type: 'sine', freq: 1047, decay: 4, offset: 0.3 }] },
    { name: 'game_over',     tones: [{ type: 'sine', freq: 400, decay: 3 }, { type: 'sine', freq: 300, decay: 3, offset: 0.25 }, { type: 'sine', freq: 200, decay: 2.5, offset: 0.5 }] },
    { name: 'countdown',     tones: [{ type: 'sine', freq: 1000, decay: 30 }] },
    { name: 'level_up',      tones: [{ type: 'sine', freq: 523, decay: 6 }, { type: 'sine', freq: 784, decay: 6, offset: 0.1 }, { type: 'sine', freq: 1047, decay: 5, offset: 0.2 }, { type: 'sine', freq: 1568, decay: 4, offset: 0.3 }] },
    { name: 'click',         tones: [{ type: 'sine', freq: 600, decay: 50 }] },
    { name: 'achievement',   tones: [{ type: 'sine', freq: 880, decay: 7 }, { type: 'sine', freq: 1100, decay: 7, offset: 0.08 }, { type: 'sine', freq: 1320, decay: 6, offset: 0.16 }] },
    { name: 'success',       tones: [{ type: 'sine', freq: 523, decay: 7 }, { type: 'sine', freq: 659, decay: 6, offset: 0.1 }, { type: 'sine', freq: 784, decay: 5, offset: 0.18 }] },
    { name: 'fail',          tones: [{ type: 'sine', freq: 350, decay: 4 }, { type: 'sine', freq: 250, decay: 3, offset: 0.18 }] },
    { name: 'power_up',      tones: [{ type: 'sine', freq: 200, decay: 8 }, { type: 'sine', freq: 400, decay: 8, offset: 0.08 }, { type: 'sine', freq: 800, decay: 6, offset: 0.16 }] },
    { name: 'power_down',    tones: [{ type: 'sine', freq: 800, decay: 8 }, { type: 'sine', freq: 400, decay: 8, offset: 0.08 }, { type: 'sine', freq: 200, decay: 6, offset: 0.16 }] },
  ],

  combat: [
    { name: 'sword_slash',   noise: 'white', dur: 0.08, hp: 2000, lp: 8000 },
    { name: 'sword_hit',      noise: 'white', dur: 0.1,  hp: 1000, lp: 8000, vol: 2 },
    { name: 'punch',         noise: 'white', dur: 0.06, hp: 500 },
    { name: 'kick',          noise: 'white', dur: 0.08, hp: 300, vol: 2 },
    { name: 'arrow_shoot',   tones: [{ type: 'sine', freq: 800, decay: 15 }], noise: 'white', dur: 0.04, hp: 3000 },
    { name: 'arrow_hit',     noise: 'white', dur: 0.06 },
    { name: 'fireball',      tones: [{ type: 'sine', freq: 400, decay: 6 }], noise: 'white', dur: 0.2, hp: 2000 },
    { name: 'ice_cast',      tones: [{ type: 'sine', freq: 2000, decay: 4 }], noise: 'white', dur: 0.25, hp: 4000 },
    { name: 'lightning',     noise: 'white', dur: 0.12, hp: 5000, vol: 2 },
    { name: 'explosion',     noise: 'white', dur: 0.5, lp: 2000, vol: 3 },
    { name: 'shield_block',  tones: [{ type: 'sine', freq: 150, decay: 10 }, { type: 'sine', freq: 100, decay: 12, offset: 0.1 }] },
    { name: 'dodge',         noise: 'white', dur: 0.06, hp: 5000 },
    { name: 'critical_hit',  noise: 'white', dur: 0.12, hp: 2000, vol: 3, tones: [{ type: 'sine', freq: 1200, decay: 5 }] },
  ],

  arpg: [
    { name: 'warrior_cleave',   noise: 'white', dur: 0.12, hp: 1500, vol: 2, tones: [{ type: 'sine', freq: 100, decay: 8 }] },
    { name: 'mage_fireball',    tones: [{ type: 'sine', freq: 600, decay: 5 }], noise: 'white', dur: 0.2, hp: 2000 },
    { name: 'ranger_shot',      noise: 'white', dur: 0.05, hp: 4000, tones: [{ type: 'sine', freq: 1000, decay: 20 }] },
    { name: 'paladin_heal',     tones: [{ type: 'sine', freq: 528, decay: 4 }, { type: 'sine', freq: 396, decay: 4, offset: 0.2 }, { type: 'sine', freq: 432, decay: 3, offset: 0.4 }] },
    { name: 'paladin_holy',     tones: [{ type: 'sine', freq: 1200, decay: 3 }], noise: 'white', dur: 0.4, hp: 3000 },
    { name: 'rogue_stab',       noise: 'white', dur: 0.06, hp: 3000, vol: 2 },
    { name: 'rogue_poison',     tones: [{ type: 'sine', freq: 100, decay: 5 }], noise: 'white', dur: 0.3, lp: 500 },
    { name: 'druid_transform',  tones: [{ type: 'sine', freq: 200, decay: 6 }, { type: 'sine', freq: 400, decay: 6, offset: 0.15 }, { type: 'sine', freq: 600, decay: 5, offset: 0.3 }] },
    { name: 'druid_nature',     tones: [{ type: 'sine', freq: 300, decay: 5 }], noise: 'white', dur: 0.35, lp: 3000 },
    { name: 'viking_charge',    noise: 'white', dur: 0.25, hp: 500, vol: 3, tones: [{ type: 'sine', freq: 80, decay: 5 }] },
    { name: 'viking_roar',     tones: [{ type: 'sine', freq: 80, decay: 3 }, { type: 'sine', freq: 60, decay: 3, offset: 0.2 }], vol: 3 },
    { name: 'necromancer_summon', tones: [{ type: 'sine', freq: 50, decay: 3 }], noise: 'white', dur: 0.5, lp: 500, vol: 2 },
    { name: 'necromancer_curse', tones: [{ type: 'sine', freq: 150, decay: 4 }], noise: 'white', dur: 0.35, hp: 1000, vol: 2 },
    { name: 'assassin_backstab', noise: 'white', dur: 0.05, hp: 5000, vol: 3 },
    { name: 'boss_roar',        tones: [{ type: 'sine', freq: 60, decay: 2 }, { type: 'sine', freq: 50, decay: 2, offset: 0.2 }], vol: 4 },
    { name: 'boss_death',       noise: 'white', dur: 1.0, lp: 1000, tones: [{ type: 'sine', freq: 40, decay: 2 }] },
    { name: 'item_pickup',      tones: [{ type: 'sine', freq: 880, decay: 15 }, { type: 'sine', freq: 1320, decay: 10, offset: 0.06 }] },
    { name: 'chest_open',       tones: [{ type: 'sine', freq: 440, decay: 8 }, { type: 'sine', freq: 660, decay: 7, offset: 0.08 }, { type: 'sine', freq: 880, decay: 6, offset: 0.16 }] },
    { name: 'door_open',        noise: 'white', dur: 0.25, lp: 2000, vol: 2 },
    { name: 'door_close',       noise: 'white', dur: 0.2, lp: 1500, vol: 2 },
  ],

  ui: [
    { name: 'notification',  tones: [{ type: 'sine', freq: 800, decay: 10 }, { type: 'sine', freq: 1000, decay: 10, offset: 0.06 }] },
    { name: 'popup_open',    tones: [{ type: 'sine', freq: 400, decay: 20 }, { type: 'sine', freq: 600, decay: 18, offset: 0.04 }] },
    { name: 'popup_close',   tones: [{ type: 'sine', freq: 600, decay: 20 }, { type: 'sine', freq: 400, decay: 20, offset: 0.04 }] },
    { name: 'tab_switch',    tones: [{ type: 'sine', freq: 500, decay: 30 }] },
    { name: 'toggle_on',      tones: [{ type: 'sine', freq: 660, decay: 15 }] },
    { name: 'toggle_off',     tones: [{ type: 'sine', freq: 440, decay: 15 }] },
    { name: 'slider_tick',   tones: [{ type: 'sine', freq: 1000, decay: 40 }] },
    { name: 'keyboard_tick', tones: [{ type: 'sine', freq: 800, decay: 80 }], vol: 0.5 },
    { name: 'success_chime', tones: [{ type: 'sine', freq: 523, decay: 8 }, { type: 'sine', freq: 784, decay: 6, offset: 0.1 }] },
    { name: 'warning',       tones: [{ type: 'sine', freq: 440, decay: 8 }, { type: 'sine', freq: 440, decay: 8, offset: 0.15 }, { type: 'sine', freq: 440, decay: 8, offset: 0.3 }] },
    { name: 'error_beep',    tones: [{ type: 'sine', freq: 200, decay: 5 }, { type: 'sine', freq: 150, decay: 4, offset: 0.12 }] },
  ],

  ambient: [
    { name: 'wind',           noise: 'brown', dur: 2.0, lp: 500 },
    { name: 'rain',           noise: 'white', dur: 2.0, lp: 3000 },
    { name: 'thunder',        noise: 'white', dur: 0.6, lp: 500, vol: 3, tones: [{ type: 'sine', freq: 50, decay: 2 }] },
    { name: 'footstep_grass', noise: 'brown', dur: 0.12, lp: 2000 },
    { name: 'footstep_stone', noise: 'brown', dur: 0.08, lp: 3000 },
    { name: 'footstep_wood',  noise: 'brown', dur: 0.12, lp: 2500 },
    { name: 'fire_crackle',   noise: 'brown', dur: 1.0, lp: 3000 },
    { name: 'water_splash',   noise: 'white', dur: 0.4, hp: 2000, vol: 2 },
    { name: 'cave_drip',      tones: [{ type: 'sine', freq: 1500, decay: 12 }, { type: 'sine', freq: 1200, decay: 10, offset: 0.06 }], vol: 0.4 },
    { name: 'wind_howl',      noise: 'brown', dur: 2.0, bp: [400, 200] },
  ],

  character: [
    { name: 'hero_hurt',    tones: [{ type: 'sine', freq: 300, decay: 6 }, { type: 'sine', freq: 250, decay: 6, offset: 0.12 }] },
    { name: 'hero_die',     tones: [{ type: 'sine', freq: 200, decay: 4 }, { type: 'sine', freq: 150, decay: 3, offset: 0.25 }], vol: 2 },
    { name: 'enemy_hurt',   tones: [{ type: 'sine', freq: 200, decay: 7 }, { type: 'sine', freq: 180, decay: 7, offset: 0.08 }] },
    { name: 'enemy_die',    noise: 'white', dur: 0.25, lp: 2000 },
    { name: 'jump',         tones: [{ type: 'sine', freq: 400, decay: 10 }, { type: 'sine', freq: 600, decay: 12, offset: 0.06 }] },
    { name: 'land',         noise: 'brown', dur: 0.08, tones: [{ type: 'sine', freq: 80, decay: 20 }] },
    { name: 'breathe',      tones: [{ type: 'sine', freq: 100, decay: 4 }], vol: 0.3 },
    { name: 'shout',        noise: 'white', dur: 0.2, hp: 1000, vol: 2, tones: [{ type: 'sine', freq: 400, decay: 5 }] },
    { name: 'whisper',      noise: 'white', dur: 0.35, hp: 5000, vol: 0.3 },
  ],
};

// ─── FFmpeg command builder ─────────────────────────────────────────────────
function buildFFmpegCmd(entry, outFile) {
  const parts = [];
  let duration = 0;
  let vol = entry.vol || 1;

  // Collect all tmp files needed
  const tmpFiles = [];
  let toneCount = 0;

  // Tones → aevalsrc
  if (entry.tones && entry.tones.length > 0) {
    const exprs = [];
    for (const t of entry.tones) {
      const amp   = vol * 0.7;
      const decay = t.decay || 8;
      const off   = t.offset || 0;
      exprs.push(`${amp}*sin(2*PI*${t.freq}*t)*exp(-${decay}*(t-${off}))`);
    }
    const srcFile = path.join(OUT_DIR, `__t_${Date.now()}_${toneCount++}.wav`);
    const aevalsrcExpr = exprs.join(';');
    // Total duration = max offset + ~3/decay
    const maxOffset = Math.max(...entry.tones.map(t => (t.offset || 0) + 3 / (t.decay || 8)));
    duration = Math.max(duration, maxOffset);
    const cmd = `ffmpeg -y -f lavfi -i "aevalsrc='${aevalsrcExpr}':d=${duration}" -acodec pcm_s16le ${srcFile} 2>/dev/null`;
    execSync(cmd, { stdio: 'pipe' });
    if (fs.existsSync(srcFile)) tmpFiles.push({ file: srcFile, delay: 0 });
  }

  // Noise → anoisesrc
  // Noise → anoisesrc (color keyword: white/pink/brown/blue/violet/velvet)
  if (entry.noise) {
    const noiseDur = entry.dur || 0.3;
    duration = Math.max(duration, noiseDur);
    const srcFile = path.join(OUT_DIR, `__n_${Date.now()}.wav`);
    const filterParts = [`volume=${vol * (entry.vol || 1)}`];
    if (entry.hp)  filterParts.push(`highpass=f=${entry.hp}`);
    if (entry.lp)  filterParts.push(`lowpass=f=${entry.lp}`);
    if (entry.bp)  filterParts.push(`bandpass=f=${entry.bp[0]}:width=${entry.bp[1]}`);
    const af = `-af "${filterParts.join(',')}"`;
    // anoisesrc: d=N, color=NAME (keyword, not single-letter)
    const cmd = `ffmpeg -y -f lavfi -i "anoisesrc=d=${noiseDur}:color=${entry.noise}" ${af} ${srcFile} 2>/dev/null`;
    execSync(cmd, { stdio: 'pipe' });
    if (fs.existsSync(srcFile)) tmpFiles.push({ file: srcFile, delay: 0 });
  }

  if (tmpFiles.length === 0) return null;

  // Mix
  if (tmpFiles.length === 1) {
    execSync(`ffmpeg -y -i "${tmpFiles[0].file}" -acodec pcm_s16le ${outFile} 2>/dev/null`);
  } else {
    const inputs = tmpFiles.map(t => `-i "${t.file}"`).join(' ');
    execSync(`ffmpeg -y ${inputs} -filter_complex "amix=inputs=${tmpFiles.length}:duration=longest" -acodec pcm_s16le ${outFile} 2>/dev/null`);
  }

  // Cleanup
  tmpFiles.forEach(t => { try { fs.unlinkSync(t.file); } catch {} });

  return outFile;
}

// ─── Manifest helpers ───────────────────────────────────────────────────────
function loadManifest() {
  return fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { generated: [], categories: {} };
}

function saveManifest(m) {
  fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2));
}

// ─── Per-entry generator ────────────────────────────────────────────────────
function generateEntry(category, entry) {
  const outFile = path.join(OUT_DIR, `${category}_${entry.name}.wav`);
  try {
    const result = buildFFmpegCmd(entry, outFile);
    if (result && fs.existsSync(result)) {
      const stats = fs.statSync(result);
      console.log(`✅ ${category}_${entry.name} (${(stats.size/1024).toFixed(1)}KB)`);
      return { ok: true, file: path.basename(result) };
    }
  } catch (e) {
    // silent fallback
  }
  console.log(`⚠️  ${category}/${entry.name} — skipped`);
  return { ok: false };
}

// ─── Category generator ──────────────────────────────────────────────────────
function generateCategory(category, count) {
  const templates = SFX_TEMPLATES[category];
  if (!templates) {
    console.log(`Unknown: ${category}. Options: ${Object.keys(SFX_TEMPLATES).join(' | ')}`);
    return;
  }
  const manifest = loadManifest();
  manifest.categories[category] = manifest.categories[category] || [];
  for (const entry of templates.slice(0, count)) {
    const result = generateEntry(category, entry);
    if (result.ok) {
      manifest.generated.push({ category, name: entry.name, file: result.file, method: 'ffmpeg_lavfi' });
      manifest.categories[category].push(entry.name);
    }
  }
  saveManifest(manifest);
}

function generateAll(countPer = 999) {
  for (const cat of Object.keys(SFX_TEMPLATES)) generateCategory(cat, countPer);
  console.log(`\n📦 ${OUT_DIR}`);
  console.log(`📋 ${MANIFEST}`);
}

// ─── CLI ────────────────────────────────────────────────────────────────────
const [,, cat, countArg] = process.argv;
const count = parseInt(countArg) || 999;

if (!cat || cat === 'all') generateAll(count);
else if (cat === 'list') {
  for (const [c, entries] of Object.entries(SFX_TEMPLATES))
    console.log(`${c}: ${entries.length} sounds`);
} else generateCategory(cat, count);
