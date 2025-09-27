class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }
  preload() {
    // Load chart first so we can inspect for character art
    this.load.json('song1Chart', 'assets/charts/song1.json');
    // Only load formats that actually exist to avoid 404s in the dev server.
    // If you later add an .ogg for better cross-browser support, re-introduce it conditionally:
    // const audioSources = [];
    // if (this.sys.game.device.audio.ogg) audioSources.push('assets/audio/song1.ogg');
    // if (this.sys.game.device.audio.mp3) audioSources.push('assets/audio/song1.mp3');
    // this.load.audio('song1', audioSources);
    // For now, we only have the mp3 asset in the repo:
    this.load.audio('song1', 'assets/audio/song1.mp3');
  }
  create() {
    const chart = this.cache.json.get('song1Chart');
    if (!chart) {
      this.add.text(20,20,'Chart missing: assets/charts/song1.json', { fontSize: '16px', color: '#ff6666' });
      return;
    }
    chart.notes = chart.notes || [];

    // If character image defined and not yet in texture cache, queue a second phase load
    if (chart.characterImage && !this.textures.exists('characterImage')) {
      this.load.image('characterImage', chart.characterImage);
      this.load.once(Phaser.Loader.Events.COMPLETE, () => {
        this.scene.start('PlayScene', { chartKey: 'song1Chart', audioKey: 'song1', characterKey: 'characterImage' });
      });
      this.load.start();
    } else {
      this.scene.start('PlayScene', { chartKey: 'song1Chart', audioKey: 'song1', characterKey: chart.characterImage ? 'characterImage' : null });
    }
  }
}
