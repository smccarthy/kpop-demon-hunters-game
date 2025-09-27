class PlayScene extends Phaser.Scene {
  constructor() { super({ key: 'PlayScene' }); }

  init(data) {
    this.chartKey = data.chartKey;
    this.audioKey = data.audioKey;
    this.characterKey = data.characterKey || null;
    this.constants = window.GameConstants;
  }

  create() {
    this.chart = this.cache.json.get(this.chartKey);
    if (!this.chart) {
      this.add.text(40,40,'Chart not loaded', { color: '#ff6666' });
      return;
    }

    // Gameplay state
  // Future: support multiple demons -> store array of enemy objects with patterns
  // Future: implement damage scaling by combo tiers or accuracy ratio
    this.playerHP = this.constants.PLAYER_MAX_HP;
    this.demonHP = this.constants.DEMON_MAX_HP;
    this.fanEnergy = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastJudgement = '';
    this.pendingNotes = [...this.chart.notes].sort((a,b)=>a.t-b.t); // ms times
    this.activeNotes = this.add.group();
    this.missWindowMs = 200; // beyond good window considered miss
    this.songStartTime = null; // will set when audio actually starts

    this.createLanes();
  this.addCharacterBackground();
    this.createInput();
    this.createUI();
    this.spawnTimer = 0;

  // Dynamic speed (modifiable via + / -). Start with constant default.
  this.noteSpeed = this.constants.NOTE_SPEED;

    // Start music slightly delayed to ensure ready state
    this.music = this.sound.add(this.audioKey, { volume: 0.6 });
    if (this.music) {
      this.time.delayedCall(300, () => {
        this.music.play();
        this.songStartTime = performance.now() - (this.chart.offsetMs || 0);
      });
    } else {
      this.songStartTime = performance.now();
    }
  }

  createLanes() {
    const { LANES, LANE_WIDTH, HIT_LINE_Y, NOTE_COLORS, NOTE_RADIUS } = this.constants;
    const startX = (this.scale.width - (LANES.length * LANE_WIDTH)) / 2;
    this.hitLineY = HIT_LINE_Y;
    this.laneX = lane => startX + lane * LANE_WIDTH + LANE_WIDTH/2;

    // Draw lanes & hit line
    LANES.forEach(lane => {
      const x = this.laneX(lane);
      const laneRect = this.add.rectangle(x, this.scale.height/2, LANE_WIDTH-8, this.scale.height, 0x141a30, 0.18);
      laneRect.setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(NOTE_COLORS[lane]).color, 0.35);
      // Hit circle area
      this.add.circle(x, this.hitLineY, NOTE_RADIUS+4, 0xffffff, 0.05);
      // Direction label beneath hit line
      const keyList = this.constants.LANE_KEYS[lane];
      // Prefer arrow name (LEFT/DOWN/UP/RIGHT) show once
      const primary = keyList[0];
      const label = this.add.text(x, this.hitLineY + NOTE_RADIUS + 12, primary, { fontSize:'14px', color: NOTE_COLORS[lane] })
        .setOrigin(0.5, 0);
      label.setStroke('#111111', 2).setShadow(0,1,'#000000',4, false, true);
      // Sub-keys hint (e.g., A,S,W,D) smaller under primary
      if (keyList.length > 1) {
        const alt = this.add.text(x, label.y + 16, keyList[1], { fontSize:'11px', color:'#dddddd' }).setOrigin(0.5,0);
        alt.setStroke('#000000', 2).setShadow(0,1,'#000000',3,false,true);
      }
    });
    this.add.line(0,0, 0, this.hitLineY, this.scale.width, this.hitLineY, 0xffffff, 0.15).setOrigin(0,0);
  }

  addCharacterBackground() {
    if (!this.characterKey || !this.textures.exists(this.characterKey)) return;
    const img = this.add.image(this.scale.width/2, this.scale.height/2, this.characterKey);
    // Scale to fit height while preserving aspect
    const scale = (this.scale.height * 0.95) / img.height;
    img.setScale(scale).setAlpha(0.18);
    img.setDepth(-10); // behind everything
    // Removed floating tween to keep background image stationary
  }

  createInput() {
    this.keys = this.input.keyboard.addKeys({
      left: 'LEFT', right:'RIGHT', up:'UP', down:'DOWN',
      w:'W', a:'A', s:'S', d:'D', space:'SPACE',
      plus: 'PLUS', equals: 'EQUALS', numAdd: 'NUMPAD_ADD',
      minus: 'MINUS', numSub: 'NUMPAD_SUBTRACT',
      pause: 'P'
    });
  }

  createUI() {
    // Basic HP bars & fan energy bars (will refine in UI todo step)
    this.ui = {};
    const w = this.scale.width - 80;
    const barX = 40;
    this.ui.playerBarBG = this.add.rectangle(barX, 20, w, 16, 0x333344).setOrigin(0,0);
    this.ui.playerBar = this.add.rectangle(barX, 20, w, 16, 0x66d9ff).setOrigin(0,0);
    this.ui.demonBarBG = this.add.rectangle(barX, 44, w, 16, 0x442222).setOrigin(0,0);
    this.ui.demonBar = this.add.rectangle(barX, 44, w, 16, 0xff66c4).setOrigin(0,0);
    this.ui.fanBarBG = this.add.rectangle(barX, 72, w, 10, 0x2a2a3d).setOrigin(0,0);
    this.ui.fanBar = this.add.rectangle(barX, 72, 0, 10, 0xffdb4d).setOrigin(0,0);
    this.ui.comboText = this.add.text(barX, 94, 'Combo: 0', { fontSize: '16px', color:'#ffffff' });
    this.ui.judgeText = this.add.text(barX + w - 160, 94, '', { fontSize: '16px', color:'#ffffff' });
    this.ui.specialHint = this.add.text(barX, 112, 'Build Fan Energy for SPECIAL (Space)', { fontSize:'14px', color:'#999' });
    // Top-left three labels (previously hard to read) – increase size, add stroke & shadow
    const labelStyle = (color) => ({ fontSize:'13px', color, fontFamily:'Arial' });
    this.ui.labelIdol = this.add.text(barX - 4, 20, 'IDOL HP', labelStyle('#9fdfff'))
      .setStroke('#000000', 3).setShadow(0,2,'#000000',4,false,true).setDepth(50);
    this.ui.labelDemon = this.add.text(barX - 4, 44, 'DEMON HP', labelStyle('#ff9fdc'))
      .setStroke('#000000', 3).setShadow(0,2,'#000000',4,false,true).setDepth(50);
    this.ui.labelFan = this.add.text(barX - 4, 72, 'FAN ENERGY', labelStyle('#ffe28a'))
      .setStroke('#000000', 3).setShadow(0,2,'#000000',4,false,true).setDepth(50);

    // Optional: press F1 to briefly flash label backgrounds for visibility debugging
    this.input.keyboard.once('keydown-F1', () => {
      [this.ui.labelIdol, this.ui.labelDemon, this.ui.labelFan].forEach(t => {
        const r = this.add.rectangle(t.x + t.width/2, t.y + t.height/2, t.width + 8, t.height + 4, 0xffffff, 0.08)
          .setDepth(t.depth - 1);
        this.tweens.add({ targets: r, alpha:0, duration: 800, onComplete: ()=>r.destroy() });
      });
    });

    // Placeholder demon sprite (simple rectangle + text) for visual feedback
    const demonContainer = this.add.container(this.scale.width/2, 150);
    const body = this.add.rectangle(0,0, 140, 180, 0x3b0d28, 0.6).setStrokeStyle(3,0xff66c4,0.8);
    const face = this.add.circle(0,-50,30,0x661f47,0.9).setStrokeStyle(2,0xff66c4);
    const eyes = this.add.text(-22,-60,'≖≖',{ fontSize:'20px', color:'#ff66c4'});
    const title = this.add.text(0,48,'Demon Idol', { fontSize:'14px', color:'#ff66c4' }).setOrigin(0.5);
    demonContainer.add([body, face, eyes, title]);
    this.ui.demonVisual = demonContainer;
    this.tweens.add({ targets: demonContainer, scale: { from:1, to:1.05 }, yoyo:true, duration: 900, repeat:-1, ease:'sine.inOut' });

    // Speed display (bottom-left)
    this.ui.speedText = this.add.text(12, this.scale.height - 24, 'Speed: 1.00x', { fontSize:'14px', color:'#66d9ff' })
      .setStroke('#000',3).setShadow(0,1,'#000',3,false,true);

    this.ui.controlHint = this.add.text(this.scale.width - 12, this.scale.height - 24, '+/-: Speed  P: Pause', { fontSize:'12px', color:'#cccccc' })
      .setOrigin(1,1).setStroke('#000',3).setShadow(0,1,'#000',2,false,true).setAlpha(0.8);

    // Pause overlay (hidden initially)
    this.ui.pauseOverlay = this.add.container(this.scale.width/2, this.scale.height/2)
      .setVisible(false).setDepth(2000);
    const dim = this.add.rectangle(0,0,this.scale.width,this.scale.height,0x000000,0.55).setInteractive();
    const pauseText = this.add.text(0,-20,'PAUSED',{ fontSize:'48px', color:'#ffdb4d'}).setOrigin(0.5)
      .setStroke('#000',6).setShadow(0,3,'#000',6,false,true);
    const hintText = this.add.text(0,40,'Press P to Resume',{ fontSize:'20px', color:'#ffffff'}).setOrigin(0.5);
    this.ui.pauseOverlay.add([dim, pauseText, hintText]);
  }

  currentSongTimeMs() {
    if (this.songStartTime == null) return 0;
    return performance.now() - this.songStartTime;
  }

  update(time, delta) {
    if (this.isPaused) return; // freeze logic
    if (!this.pendingNotes || !this.constants) return;
    const songTime = this.currentSongTimeMs();
    this.spawnDueNotes(songTime);
    this.updateActiveNotes(delta, songTime);
    this.checkInput(songTime);
    this.updateUI();
    this.checkEndConditions(songTime);
  }

  spawnDueNotes(songTime) {
    // Spawn notes slightly early so they fall into hit line at scheduled time
    const leadTime = (this.noteSpeed !== 0) ? ( (this.hitLineY / this.noteSpeed) * 1000 ) : 0; // ms
    while (this.pendingNotes.length && this.pendingNotes[0].t - leadTime <= songTime) {
      const noteData = this.pendingNotes.shift();
      this.spawnNote(noteData);
    }
  }

  spawnNote(noteData) {
    const { NOTE_COLORS, NOTE_RADIUS } = this.constants;
    const x = this.laneX(noteData.lane);
    const y = -NOTE_RADIUS;
    const g = this.add.circle(x, y, NOTE_RADIUS, Phaser.Display.Color.HexStringToColor(NOTE_COLORS[noteData.lane]).color, 1);
    g.noteTime = noteData.t; // ms target
    g.lane = noteData.lane;
    g.hit = false;
    this.activeNotes.add(g);
  }

  updateActiveNotes(delta, songTime) {
    const speed = this.noteSpeed; // px/sec (dynamic)
    const dy = speed * (delta/1000);
    this.activeNotes.getChildren().forEach(note => {
      if (note.hit) return;
      note.y += dy;
      // If too late => miss
      const diff = songTime - note.noteTime;
      if (diff > this.constants.HIT_WINDOWS.good + this.missWindowMs) {
        this.registerMiss(note);
      }
    });
  }

  laneFromKey(keyCode) {
    const { LANE_KEYS } = this.constants;
    for (let lane in LANE_KEYS) {
      if (LANE_KEYS[lane].includes(keyCode)) return parseInt(lane,10);
    }
    return null;
  }

  checkInput(songTime) {
    // Poll keys for simplicity; could use keydown events for more precise timing
    const pressed = [];
    if (Phaser.Input.Keyboard.JustDown(this.keys.left) || Phaser.Input.Keyboard.JustDown(this.keys.a)) pressed.push('LEFT');
    if (Phaser.Input.Keyboard.JustDown(this.keys.down) || Phaser.Input.Keyboard.JustDown(this.keys.s)) pressed.push('DOWN');
    if (Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.w)) pressed.push('UP');
    if (Phaser.Input.Keyboard.JustDown(this.keys.right) || Phaser.Input.Keyboard.JustDown(this.keys.d)) pressed.push('RIGHT');

    pressed.forEach(k => {
      const lane = this.laneFromKey(k);
      if (lane == null) return;
      this.judgeLane(lane, songTime);
    });

    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      if (this.fanEnergy >= this.constants.FAN_ENERGY_THRESHOLD) {
        this.triggerSpecial();
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.pause)) {
      this.togglePause();
    }

    // Speed adjustments: treat + / = / numpad add equivalently
    if (Phaser.Input.Keyboard.JustDown(this.keys.plus) || Phaser.Input.Keyboard.JustDown(this.keys.equals) || Phaser.Input.Keyboard.JustDown(this.keys.numAdd)) {
      this.adjustSpeed(1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.minus) || Phaser.Input.Keyboard.JustDown(this.keys.numSub)) {
      this.adjustSpeed(-1);
    }
  }

  adjustSpeed(dir) {
    // dir: +1 faster, -1 slower. Modify a multiplier relative to base constant.
    if (this.speedMultiplier == null) this.speedMultiplier = 1;
    this.speedMultiplier += dir * 0.1; // step 0.1x
    this.speedMultiplier = Phaser.Math.Clamp(this.speedMultiplier, 0.4, 2.5);
    this.noteSpeed = this.constants.NOTE_SPEED * this.speedMultiplier;
    if (this.ui && this.ui.speedText) {
      this.ui.speedText.setText('Speed: ' + this.speedMultiplier.toFixed(2) + 'x');
      this.ui.speedText.setColor(dir > 0 ? '#a6ffb8' : '#ffdb4d');
      this.tweens.add({ targets: this.ui.speedText, alpha: { from:1, to:0.35 }, yoyo:true, duration:220 });
    }
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      // Record when paused to adjust timeline later
      this.pauseStartTime = performance.now();
      if (this.music && this.music.isPlaying) this.music.pause();
      if (this.ui && this.ui.pauseOverlay) this.ui.pauseOverlay.setVisible(true);
    } else {
      // Shift songStartTime forward by pause duration so note timing stays aligned
      const pausedFor = performance.now() - (this.pauseStartTime || performance.now());
      this.songStartTime += pausedFor;
      if (this.music && this.music.isPaused) this.music.resume();
      if (this.ui && this.ui.pauseOverlay) this.ui.pauseOverlay.setVisible(false);
    }
  }

  judgeLane(lane, songTime) {
    // Find closest active note in that lane not yet hit
    const windowGood = this.constants.HIT_WINDOWS.good + this.missWindowMs; // just for search radius
    let best = null;
    let bestDiff = Infinity;
    this.activeNotes.getChildren().forEach(note => {
      if (note.lane === lane && !note.hit) {
        const diff = Math.abs(songTime - note.noteTime);
        if (diff < bestDiff && diff < windowGood) {
          bestDiff = diff; best = note;
        }
      }
    });
    if (!best) {
      // empty hit (could optionally penalize)
      return;
    }
    this.scoreHit(best, bestDiff, songTime);
  }

  scoreHit(note, diff, songTime) {
    const { HIT_WINDOWS, DAMAGE_VALUES, FAN_ENERGY_PERFECT, FAN_ENERGY_GREAT, FAN_ENERGY_GOOD } = this.constants;
    let result;
    if (diff <= HIT_WINDOWS.perfect) result = 'PERFECT';
    else if (diff <= HIT_WINDOWS.great) result = 'GREAT';
    else if (diff <= HIT_WINDOWS.good) result = 'GOOD';
    else { this.registerMiss(note); return; }

    note.hit = true;
    note.setFillStyle(0xffffff, 0.15);
    this.time.delayedCall(120, () => note.destroy());

    // Combo & damage
    this.combo += 1;
    this.maxCombo = Math.max(this.combo, this.maxCombo);
    const dmg = DAMAGE_VALUES[result.toLowerCase()];
    this.demonHP = Math.max(0, this.demonHP - dmg);
    // Fan energy
    if (result === 'PERFECT') this.fanEnergy = Math.min(this.constants.FAN_ENERGY_THRESHOLD, this.fanEnergy + FAN_ENERGY_PERFECT);
    else if (result === 'GREAT') this.fanEnergy = Math.min(this.constants.FAN_ENERGY_THRESHOLD, this.fanEnergy + FAN_ENERGY_GREAT);
    else if (result === 'GOOD') this.fanEnergy = Math.min(this.constants.FAN_ENERGY_THRESHOLD, this.fanEnergy + FAN_ENERGY_GOOD);

    this.flashJudge(result, '#66ffb3');
  }

  registerMiss(note) {
    if (note.hit) return;
    note.hit = true;
    this.combo = 0;
    this.playerHP = Math.max(0, this.playerHP - this.constants.DEMON_ATTACK_DAMAGE);
    note.setFillStyle(0xff0000, 0.35);
    this.time.delayedCall(180, () => note.destroy());
    this.flashJudge('MISS', '#ff4d4d');
  }

  flashJudge(text, color) {
    this.lastJudgement = text;
    if (this.ui && this.ui.judgeText) {
      this.ui.judgeText.setText(text);
      this.ui.judgeText.setColor(color);
      this.tweens.add({ targets: this.ui.judgeText, alpha: { from:1, to:0.2 }, duration: 220, yoyo:true });
    }
    if (this.ui && this.ui.comboText) this.ui.comboText.setText('Combo: ' + this.combo);
  }

  triggerSpecial() {
    this.fanEnergy = 0;
    this.demonHP = Math.max(0, this.demonHP - this.constants.SPECIAL_DAMAGE);
    // Simple flash effect
    const flash = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width, this.scale.height, 0xff66c4, 0.4);
    this.tweens.add({ targets: flash, alpha:0, duration: 400, onComplete: ()=>flash.destroy() });
    this.flashJudge('SPECIAL!', '#ff66c4');
  }

  updateUI() {
    if (!this.ui) return;
    const w = this.ui.playerBarBG.width;
    this.ui.playerBar.width = w * (this.playerHP / this.constants.PLAYER_MAX_HP);
    this.ui.demonBar.width = w * (this.demonHP / this.constants.DEMON_MAX_HP);
    this.ui.fanBar.width = w * (this.fanEnergy / this.constants.FAN_ENERGY_THRESHOLD);
    if (this.fanEnergy >= this.constants.FAN_ENERGY_THRESHOLD) {
      this.ui.specialHint.setText('SPECIAL READY! Press Space');
      this.ui.specialHint.setColor('#ffdb4d');
    } else {
      this.ui.specialHint.setText('Build Fan Energy for SPECIAL (Space)');
      this.ui.specialHint.setColor('#999');
    }
  }

  checkEndConditions(songTime) {
    if (this.demonHP <= 0) {
      this.endSong(true);
    } else if (this.playerHP <= 0) {
      this.endSong(false);
    } else if (this.pendingNotes.length === 0 && this.activeNotes.countActive() === 0) {
      // song done
      if (!this.endTriggered) this.endSong(this.demonHP <= 0);
    }
  }

  endSong(victory) {
    this.endTriggered = true;
    if (this.music && this.music.isPlaying) this.music.stop();
    const msg = victory ? 'VICTORY! Demon defeated' : 'DEFEAT... The demon persists';
    const c = victory ? '#66ffb3' : '#ff4d4d';
    this.add.text(this.scale.width/2, this.scale.height/2 - 40, msg, { fontSize:'28px', color:c }).setOrigin(0.5);
    this.add.text(this.scale.width/2, this.scale.height/2 + 10, 'Max Combo: ' + this.maxCombo, { fontSize:'18px', color:'#ffffff' }).setOrigin(0.5);
    this.add.text(this.scale.width/2, this.scale.height/2 + 40, 'Refresh page to play again', { fontSize:'14px', color:'#cccccc' }).setOrigin(0.5);
  }
}
