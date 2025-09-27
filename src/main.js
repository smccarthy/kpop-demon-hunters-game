// Main game configuration and startup
window.addEventListener('load', () => {
  const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 800,
    height: 600,
    backgroundColor: '#121829',
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [BootScene, PlayScene]
  };
  const game = new Phaser.Game(config);
  window.__GAME__ = game; // for quick debugging
});
