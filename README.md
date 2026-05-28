# SFX Generator

FFmpeg lavfi + MiniMax mmx hybrid SFX generator for games.

## Quick Start

```bash
cd ~/workspace/sfx-generator
node sfx-generator.js all
```

## Categories

| Category | Description | # Sounds |
|----------|-------------|----------|
| `game` | UI feedback, 8-bit style sounds | 15 |
| `combat` | Hits, slashes, magic | 14 |
| `arpg` | Class-specific actions (Warrior, Mage, Ranger...) | 20 |
| `ui` | Menus, notifications, toggles | 12 |
| `ambient` | Environmental (wind, rain, footsteps) | 10 |
| `character` | Vocal-style synth beeps | 10 |

## Usage

```bash
# Generate all categories (5 per category)
node sfx-generator.js all

# Generate specific category
node sfx-generator.js arpg

# Generate with custom count
node sfx-generator.js combat 10

# List all available sounds
node sfx-generator.js list

# Output directory
ls output/
```

## Architecture

- **FFmpeg lavfi**: Fast procedural audio synthesis (no API needed)
- **MiniMax mmx CLI**: High-quality SFX via `mmx music generate --sfx`
- **Manifest**: `sfx-manifest.json` tracks all generated files

## Integration (ARPG Game)

```javascript
// In your game
const sfx = {
  sword_slash: new Audio('output/combat_sword_slash.wav'),
  victory: new Audio('output/game_victory.wav'),
  // ...
};
sfx.sword_slash.play();
```

## Dependencies

- FFmpeg (for lavfi synthesis)
  ```bash
  brew install ffmpeg
  ```

- MiniMax mmx CLI (for high-quality SFX)
  ```bash
  npm install -g @minimax/mmx
  ```

## Roadmap

- [ ] MiniMax mmx CLI integration for complex SFX
- [ ] Cron job: daily new SFX generation
- [ ] ARPG-specific character voice lines (張鈞保 priority)
- [ ] Door/open-close sounds for 祝卓鋐 interest
