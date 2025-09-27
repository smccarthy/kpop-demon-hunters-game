// Core configuration & constants for easy tuning
// Extension Points:
// - Add HOLD_HIT_WINDOWS for long/hold notes
// - Add SCORE_WEIGHTS for graded scoring system
// - Introduce multiple difficulty charts referencing same audio
const LANES = [0,1,2,3];
const LANE_KEYS = {
  0: ['LEFT','A'],
  1: ['DOWN','S'],
  2: ['UP','W'],
  3: ['RIGHT','D']
};

const NOTE_COLORS = ['#ff66c4','#66d9ff','#a383ff','#ffdb4d'];

const HIT_WINDOWS = {
  perfect: 60, // ms
  great: 110,
  good: 160
};

const DAMAGE_VALUES = {
  perfect: 15,
  great: 10,
  good: 5,
  miss: 0
};

const DEMON_ATTACK_DAMAGE = 8; // damage to player on miss
const PLAYER_MAX_HP = 100;
const DEMON_MAX_HP = 300;

const FAN_ENERGY_PERFECT = 6;
const FAN_ENERGY_GREAT = 4;
const FAN_ENERGY_GOOD = 2;
const FAN_ENERGY_THRESHOLD = 100; // when reached, can trigger special
const SPECIAL_DAMAGE = 80;

// Adjusted default note speed (lower = slower fall); was 300
const NOTE_SPEED = 220; // pixels per second downward
const HIT_LINE_Y = 500; // y coordinate of judgement line
const LANE_WIDTH = 120;
const NOTE_RADIUS = 26;

// Export to global namespace since using script tags
window.GameConstants = {
  LANES, LANE_KEYS, NOTE_COLORS, HIT_WINDOWS, DAMAGE_VALUES, DEMON_ATTACK_DAMAGE,
  PLAYER_MAX_HP, DEMON_MAX_HP, FAN_ENERGY_PERFECT, FAN_ENERGY_GREAT, FAN_ENERGY_GOOD,
  FAN_ENERGY_THRESHOLD, SPECIAL_DAMAGE, NOTE_SPEED, HIT_LINE_Y, LANE_WIDTH, NOTE_RADIUS
};
