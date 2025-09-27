# K-Pop Demon Hunters (Rhythm Action RPG Prototype)

Browser-based rhythm combat prototype built with Phaser 3. You play a K-pop idol channeling musical energy to defeat demons by hitting notes in time with the music. Combos build Fan Energy that unleashes a powerful Special Attack.

## Features (Prototype)
- Falling 4-lane note chart (arrows/WASD input)
- Timing judgement (Perfect / Great / Good / Miss)
- Player vs Demon HP bars
- Fan Energy meter and Special (Space when full)
- Combo & feedback text
- Swappable music + chart JSON structure
- Simple placeholder graphics ready to be replaced by art assets
- Runtime speed control (+ / - to change fall speed multiplier)
- Pause/Resume with P (audio + timing preserved)

## Quick Start
1. Place (or replace) an audio file at `assets/audio/song1.mp3` (an `.ogg` version optional for wider support).
2. Open `index.html` directly in a modern desktop browser (Chrome/Firefox/Edge). For best audio timing, serve via a local web server instead of `file://`.

### Launch with a lightweight local server (recommended)
PowerShell (Windows):
```powershell
python -m http.server 8000
```
Then visit: http://localhost:8000/

You should see the lanes and falling notes. Hit them with Arrow Keys or WASD. Build Fan Energy and press Space when full.

### Controls
| Action | Keys |
|--------|------|
| Hit Notes | Arrow Keys / WASD |
| Special Attack | Space (when Fan Energy full) |
| Increase Note Speed | + or = (also Numpad +) |
| Decrease Note Speed | - (also Numpad -) |
| Pause / Resume | P |

Speed changes scale the base `NOTE_SPEED` dynamically (displayed bottom-left). Pausing freezes logic and audio; resume keeps note timing aligned.

## Project Structure
```
index.html                # Bootstraps Phaser & loads scenes
src/constants.js          # Tunable gameplay constants
src/scenes/BootScene.js   # Loads chart & audio then transitions to PlayScene
src/scenes/PlayScene.js   # Core rhythm + combat logic
assets/audio/             # Music files (mp3/ogg)
assets/charts/            # JSON note charts
assets/images/            # (Future) demon/player art assets
```

## Chart JSON Format
Example: `assets/charts/song1.json`
```json
{
	"title": "Starfall Showdown",
	"artist": "Idol Unit β",
	"bpm": 120,
	"offsetMs": 0,
	"characterImage": "assets/images/character1.png",
	"notes": [ { "t": 1000, "lane": 0 }, { "t": 1500, "lane": 1 } ]
}
```
Fields:
- `t`: time in milliseconds from song start (after optional `offsetMs`).
- `lane`: 0–3 (left to right). Lanes map to `LEFT/DOWN/UP/RIGHT` (and WASD equivalents) per `constants.js`.
- `characterImage`: (optional) path to a PNG/JPG static character backdrop. If present it is auto-loaded and rendered faintly behind lanes.

### Adding a New Song
1. Add audio: `assets/audio/mySong.mp3` (and/or `.ogg`).
2. Create `assets/charts/mySong.json` with the same schema.
	- Optionally include `"characterImage": "assets/images/myCharacter.png"`.
3. Edit `BootScene.js` to load your chart + audio (or extend BootScene to select dynamically).
4. Update `index.html` to reference any new script if you modularize further.

### Timing & Offsets
If the chart seems early/late compared to audio, adjust `offsetMs` in the chart JSON (positive delays notes; negative makes them earlier).

## Gameplay Tuning
Edit `src/constants.js`:
- `HIT_WINDOWS` (Perfect/Great/Good in ms)
- `DAMAGE_VALUES` & `SPECIAL_DAMAGE`
- `FAN_ENERGY_*` & `FAN_ENERGY_THRESHOLD`
- `NOTE_SPEED`, `HIT_LINE_Y`, `NOTE_RADIUS`, `LANE_WIDTH`

## Roadmap / Future Ideas
- Hold / long notes & simultaneous chords
- Multiple demons / phases
- Scoring system & accuracy percentage
- Chart difficulty selection & dynamic loader UI
- Beat-synced particle & camera effects
- Mobile touch input (tap lanes)
- Web Audio API latency calibration
- Modular asset pipeline (preload pack manifest)

## Replacing Visuals
Current shapes (rectangles, circles, text) can be swapped:
- Replace lane & note drawing with sprites (load in `BootScene` and use `this.add.sprite`).
- Replace demon placeholder container with animated sprite(s).
- Add per-song character art by dropping an image into `assets/images/` and referencing it via the chart's `characterImage` field (no code changes needed beyond adding the path).

## License / Assets
Prototype code is for educational/demo purposes. Ensure any music you add is licensed for your usage.

---
Happy idol demon hunting! ✨