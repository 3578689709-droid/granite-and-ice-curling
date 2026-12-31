(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  App.CONFIG = {
    WORLD_W: 1400,
    WORLD_H: 680,

    // Ice sheet playable bounds
    ICE_LEFT: 48,
    ICE_RIGHT: 1352,
    ICE_TOP: 64,
    ICE_BOTTOM: 616,
    CENTER_Y: 340,

    // Official curling lines (left-to-right sheet)
    HACK_X: 132,
    NEAR_HOG_X: 292,
    FAR_HOG_X: 760,
    TEE_X: 1105,
    BACK_X: 1300,

    // House radii (centered at TEE_X, CENTER_Y)
    HOUSE_R12: 195,
    HOUSE_R8: 130,
    HOUSE_R4: 65,
    HOUSE_BUTTON: 18,

    // Stone geometry
    STONE_R: 21,

    // Physics constants (px, sec)
    SUBSTEPS: 6,
    BASE_DECEL: 148,
    LOW_SPEED_BITE: 0.24,
    LOW_SPEED_REF: 62,
    SWEEP_FRICTION_CUT: 0.24,
    SWEEP_CURL_CUT: 0.45,
    CURL_STRENGTH: 34.0,
    CURL_SPEED_REF: 215,
    RESTITUTION: 0.87,
    TANGENTIAL_FRICTION: 0.08,
    STOP_SPEED: 3.4,

    // Delivery aiming limits
    MAX_AIM_ANGLE: 0.235,
    MIN_POWER: 0.06,
    MAX_POWER: 1.0,
    SWEEP_DRAIN_PER_SEC: 0.36,
    SWEEP_MIN_SPEED: 14,

    // Teams
    TEAMS: {
      red: {
        id: 'red',
        label: 'TEAM RED',
        short: 'RED',
        primary: '#e02938',
        light: '#ff7d87',
        dark: '#8a121c',
        glow: 'rgba(230, 57, 70, 0.55)',
        broom: '#e63946'
      },
      yellow: {
        id: 'yellow',
        label: 'TEAM GOLD',
        aiLabel: 'AI GOLD',
        short: 'GOLD',
        primary: '#f2b100',
        light: '#ffe680',
        dark: '#9b6b00',
        glow: 'rgba(245, 183, 0, 0.55)',
        broom: '#f5b700'
      }
    },

    DIFFICULTIES: {
      casual: { label: 'CASUAL', angleNoise: 0.015, powerNoise: 0.048, sweepSkill: 0.45 },
      pro: { label: 'PRO', angleNoise: 0.0075, powerNoise: 0.023, sweepSkill: 0.78 },
      olympic: { label: 'OLYMPIC', angleNoise: 0.0032, powerNoise: 0.011, sweepSkill: 0.96 }
    }
  };

  App.powerToSpeed = function (power) {
    var p = Math.max(0, Math.min(1, power));
    return 398 + 280 * p + 98 * p * p;
  };

  App.weightZoneName = function (power) {
    if (power < 0.16) return 'SHORT';
    if (power < 0.34) return 'GUARD';
    if (power < 0.54) return 'BUTTON';
    if (power < 0.72) return 'BACK HOUSE';
    if (power < 0.88) return 'TAKEOUT';
    return 'PEEL';
  };
})(typeof window !== 'undefined' ? window : globalThis);
