(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  function CurlingGame() {
    this.canvas = document.getElementById('rink-canvas');
    this.renderer = new App.RinkRenderer(this.canvas);
    this.sound = new App.SoundEngine();

    // Match settings
    this.settings = {
      mode: 'ai', // 'ai' | 'pvp'
      difficulty: 'pro', // 'casual' | 'pro' | 'olympic'
      ends: 4,
      stonesPerTeam: 6
    };

    // Game state
    this.phase = 'title'; // 'title' | 'aiming' | 'ai_aiming' | 'sliding' | 'end_wait' | 'end_summary' | 'match_over'
    this.paused = false;
    this.helpOpen = false;

    this.currentEnd = 1;
    this.isExtraEnd = false;
    this.hammerTeam = 'yellow'; // Red throws first in End 1, Yellow holds Hammer
    this.currentTeam = 'red';
    this.stonesRemaining = { red: 6, yellow: 6 };
    this.scores = { red: 0, yellow: 0 };
    this.endHistory = []; // [{ end, red, yellow }]

    this.stones = [];
    this.activeStone = null;
    this.houseEval = App.Physics.evaluateHouse([]);

    // Aim & sweep controls
    this.aimAngle = -0.045;
    this.aimPower = 0.46;
    this.curlDir = 1; // +1 CW, -1 CCW
    this.preview = null;
    this.pointerDown = false;
    this.keys = {};

    this.sweepEnergy = 1.0;
    this.sweepIntensity = 0;
    this.endWaitTimer = 0;

    // AI turn animation state
    this.aiPlan = null;
    this.aiTimer = 0;
    this.aiStartAngle = 0;
    this.aiStartPower = 0.45;

    // Visual effects
    this.particles = [];
    this.rings = [];
    this.callouts = [];
    this.shake = 0;
    this.timeSec = 0;
    this.lastFrameTs = 0;
    this.shotCollisionsCount = 0;

    this._cacheDom();
    this._bindEvents();
    this._setupTitleShowcase();
    this._syncHud();

    var self = this;
    requestAnimationFrame(function (ts) {
      self._loop(ts);
    });
  }

  CurlingGame.prototype._cacheDom = function () {
    this.dom = {
      cardRed: document.getElementById('card-red'),
      cardYellow: document.getElementById('card-yellow'),
      nameRed: document.getElementById('name-red'),
      nameYellow: document.getElementById('name-yellow'),
      hammerRed: document.getElementById('hammer-red'),
      hammerYellow: document.getElementById('hammer-yellow'),
      rackRed: document.getElementById('rack-red'),
      rackYellow: document.getElementById('rack-yellow'),
      scoreRed: document.getElementById('score-red'),
      scoreYellow: document.getElementById('score-yellow'),
      modePill: document.getElementById('mode-pill'),
      endLabel: document.getElementById('end-label'),
      shotIndicator: document.getElementById('shot-indicator'),
      turnBanner: document.getElementById('turn-banner'),
      turnDot: document.getElementById('turn-dot'),
      turnText: document.getElementById('turn-text'),

      powerFill: document.getElementById('power-fill'),
      powerReadout: document.getElementById('power-readout'),
      sweepFill: document.getElementById('sweep-fill'),
      sweepReadout: document.getElementById('sweep-readout'),
      btnCurlToggle: document.getElementById('btn-curl-toggle'),
      curlIcon: document.getElementById('curl-icon'),
      curlLabel: document.getElementById('curl-label'),
      dynamicHint: document.getElementById('dynamic-hint'),

      btnSound: document.getElementById('btn-sound'),
      iconSoundOn: document.getElementById('icon-sound-on'),
      iconSoundOff: document.getElementById('icon-sound-off'),
      btnHelp: document.getElementById('btn-help'),
      btnPause: document.getElementById('btn-pause'),

      overlayTitle: document.getElementById('overlay-title'),
      overlayEnd: document.getElementById('overlay-end'),
      overlayMatch: document.getElementById('overlay-match'),
      overlayPause: document.getElementById('overlay-pause'),
      overlayHelp: document.getElementById('overlay-help'),

      aiSkillGroup: document.getElementById('ai-skill-group'),
      btnStartMatch: document.getElementById('btn-start-match'),
      btnTitleHelp: document.getElementById('btn-title-help'),

      endSummaryEyebrow: document.getElementById('end-summary-eyebrow'),
      endSummaryHeadline: document.getElementById('end-summary-headline'),
      endSummaryHammer: document.getElementById('end-summary-hammer'),
      endScoreboardTable: document.getElementById('end-scoreboard-table'),
      btnNextEnd: document.getElementById('btn-next-end'),

      matchEyebrow: document.getElementById('match-eyebrow'),
      matchHeadline: document.getElementById('match-headline'),
      matchSubline: document.getElementById('match-subline'),
      matchScoreboardTable: document.getElementById('match-scoreboard-table'),
      btnRematch: document.getElementById('btn-rematch'),
      btnBackTitle: document.getElementById('btn-back-title'),

      pauseScoreboardTable: document.getElementById('pause-scoreboard-table'),
      btnResume: document.getElementById('btn-resume'),
      btnPauseHelp: document.getElementById('btn-pause-help'),
      btnRestart: document.getElementById('btn-restart'),
      btnQuitTitle: document.getElementById('btn-quit-title'),

      btnCloseHelp: document.getElementById('btn-close-help')
    };
  };

  CurlingGame.prototype._bindEvents = function () {
    var self = this;

    // Segmented settings on title screen
    var segGroups = document.querySelectorAll('.segmented');
    for (var i = 0; i < segGroups.length; i++) {
      (function (group) {
        var key = group.getAttribute('data-setting');
        group.addEventListener('click', function (ev) {
          var btn = ev.target.closest('.seg-btn');
          if (!btn) return;
          self.sound.unlock();
          self.sound.playClick();
          var val = btn.getAttribute('data-value');
          if (key === 'ends' || key === 'stonesPerTeam') {
            self.settings[key] = parseInt(val, 10);
          } else {
            self.settings[key] = val;
          }
          var siblings = group.querySelectorAll('.seg-btn');
          for (var s = 0; s < siblings.length; s++) {
            siblings[s].classList.toggle('active', siblings[s] === btn);
          }
          self.dom.aiSkillGroup.classList.toggle('disabled', self.settings.mode !== 'ai');
          self._syncHud();
        });
      })(segGroups[i]);
    }

    // Buttons
    this.dom.btnStartMatch.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.startNewMatch();
    });

    this.dom.btnTitleHelp.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.setHelpOpen(true);
    });

    this.dom.btnNextEnd.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.startNextEnd();
    });

    this.dom.btnRematch.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.startNewMatch();
    });

    this.dom.btnBackTitle.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.returnToTitle();
    });

    this.dom.btnSound.addEventListener('click', function () {
      self.sound.unlock();
      var muted = self.sound.toggleMute();
      self.dom.iconSoundOn.classList.toggle('hidden', muted);
      self.dom.iconSoundOff.classList.toggle('hidden', !muted);
      if (!muted) self.sound.playClick();
    });

    this.dom.btnHelp.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.setHelpOpen(!self.helpOpen);
    });

    this.dom.btnCloseHelp.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.setHelpOpen(false);
    });

    this.dom.btnPause.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      if (self.phase !== 'title' && self.phase !== 'match_over') {
        self.setPaused(!self.paused);
      }
    });

    this.dom.btnResume.addEventListener('click', function () {
      self.sound.playClick();
      self.setPaused(false);
    });

    this.dom.btnPauseHelp.addEventListener('click', function () {
      self.sound.playClick();
      self.setHelpOpen(true);
    });

    this.dom.btnRestart.addEventListener('click', function () {
      self.sound.playClick();
      self.setPaused(false);
      self.startNewMatch();
    });

    this.dom.btnQuitTitle.addEventListener('click', function () {
      self.sound.playClick();
      self.setPaused(false);
      self.returnToTitle();
    });

    this.dom.btnCurlToggle.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      if (self.phase === 'aiming' && !self.paused && !self.helpOpen) {
        self.toggleCurl();
      }
    });

    // Canvas mouse controls
    this.canvas.addEventListener('mousemove', function (ev) {
      if (self.phase !== 'aiming' || self.paused || self.helpOpen) return;
      self._updateAimFromPointer(ev);
    });

    this.canvas.addEventListener('mousedown', function (ev) {
      self.sound.unlock();
      if (self.paused || self.helpOpen) return;
      if (ev.button === 2) {
        if (self.phase === 'aiming') {
          self.toggleCurl();
          self.sound.playClick();
        }
        return;
      }
      if (ev.button !== 0) return;

      self.pointerDown = true;
      if (self.phase === 'aiming') {
        self._updateAimFromPointer(ev);
      }
    });

    window.addEventListener('mouseup', function (ev) {
      if (ev.button !== 0) return;
      var wasDown = self.pointerDown;
      self.pointerDown = false;
      if (wasDown && self.phase === 'aiming' && !self.paused && !self.helpOpen) {
        self._deliverCurrentStone();
      }
    });

    this.canvas.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
    });

    this.canvas.addEventListener(
      'wheel',
      function (ev) {
        if (self.phase !== 'aiming' || self.paused || self.helpOpen) return;
        ev.preventDefault();
        self.toggleCurl();
        self.sound.playClick();
      },
      { passive: false }
    );

    // Keyboard controls
    window.addEventListener('keydown', function (ev) {
      self.sound.unlock();
      var code = ev.code;

      if (!ev.repeat) {
        if (code === 'KeyM') {
          var muted = self.sound.toggleMute();
          self.dom.iconSoundOn.classList.toggle('hidden', muted);
          self.dom.iconSoundOff.classList.toggle('hidden', !muted);
          return;
        }

        if (code === 'KeyH' || ev.key === '?') {
          self.setHelpOpen(!self.helpOpen);
          return;
        }

        if (code === 'Escape' || code === 'KeyP') {
          if (self.helpOpen) {
            self.setHelpOpen(false);
          } else if (self.phase !== 'title' && self.phase !== 'match_over') {
            self.setPaused(!self.paused);
          }
          return;
        }

        if (self.helpOpen || self.paused) return;

        if (self.phase === 'title' && (code === 'Enter' || code === 'Space')) {
          ev.preventDefault();
          self.startNewMatch();
          return;
        }

        if (self.phase === 'end_summary' && (code === 'Enter' || code === 'Space')) {
          ev.preventDefault();
          self.startNextEnd();
          return;
        }

        if (self.phase === 'match_over' && (code === 'Enter' || code === 'Space')) {
          ev.preventDefault();
          self.startNewMatch();
          return;
        }

        if (self.phase === 'aiming') {
          if (code === 'KeyQ') {
            self.setCurl(-1);
            self.sound.playClick();
          } else if (code === 'KeyE') {
            self.setCurl(1);
            self.sound.playClick();
          } else if (code === 'Space' || code === 'Enter') {
            ev.preventDefault();
            self._deliverCurrentStone();
          }
        }
      }

      if (self.helpOpen || self.paused) return;

      if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        ev.preventDefault();
      }
      self.keys[code] = true;
    });

    window.addEventListener('keyup', function (ev) {
      self.keys[ev.code] = false;
    });

    window.addEventListener('resize', function () {
      self.renderer.resize();
    });
  };

  CurlingGame.prototype._setupTitleShowcase = function () {
    var C = App.CONFIG;
    this.phase = 'title';
    this.stones = [
      App.Physics.createStone('red', C.TEE_X - 10, C.CENTER_Y - 12, 0, 0, 1),
      App.Physics.createStone('yellow', C.TEE_X + 38, C.CENTER_Y + 26, 0, 0, -1),
      App.Physics.createStone('red', C.TEE_X - 42, C.CENTER_Y + 54, 0, 0, 1),
      App.Physics.createStone('yellow', C.TEE_X + 82, C.CENTER_Y - 68, 0, 0, -1),
      App.Physics.createStone('red', 882, C.CENTER_Y - 18, 0, 0, 1),
      App.Physics.createStone('yellow', 930, C.CENTER_Y + 74, 0, 0, -1)
    ];
    for (var i = 0; i < this.stones.length; i++) {
      this.stones[i].angle = i * 1.15;
    }
    this.renderer.clearSweepTrails();
    // Draw decorative swept frost paths leading into the showcase house
    for (var step = 0; step < 36; step++) {
      var t = step / 36;
      var sx = 460 + t * 590;
      var sy = C.CENTER_Y - 45 + Math.pow(t, 1.8) * 34;
      this.renderer.addSweepMark(sx, sy, 320, 18, 0.72, step * 0.2);
    }
    this.houseEval = App.Physics.evaluateHouse(this.stones);
    this.dom.overlayTitle.classList.remove('hidden');
    this.dom.overlayEnd.classList.add('hidden');
    this.dom.overlayMatch.classList.add('hidden');
    this.dom.overlayPause.classList.add('hidden');
    this.dom.turnBanner.classList.add('hidden');
  };

  CurlingGame.prototype.returnToTitle = function () {
    this.paused = false;
    this.helpOpen = false;
    this.dom.overlayHelp.classList.add('hidden');
    this.sound.updateContinuous(0, 0, this.timeSec);
    this._setupTitleShowcase();
    this._syncHud();
  };

  CurlingGame.prototype.setPaused = function (flag) {
    this.paused = !!flag;
    if (this.paused) {
      this.dom.pauseScoreboardTable.innerHTML = this._buildScoreboardHtml();
      this.dom.overlayPause.classList.remove('hidden');
      this.sound.updateContinuous(0, 0, this.timeSec);
    } else {
      this.dom.overlayPause.classList.add('hidden');
    }
  };

  CurlingGame.prototype.setHelpOpen = function (flag) {
    this.helpOpen = !!flag;
    this.dom.overlayHelp.classList.toggle('hidden', !this.helpOpen);
  };

  CurlingGame.prototype.startNewMatch = function () {
    this.currentEnd = 1;
    this.isExtraEnd = false;
    this.scores = { red: 0, yellow: 0 };
    this.endHistory = [];
    // Yellow gets Hammer in End 1 (Red leads off)
    this.hammerTeam = 'yellow';
    this.paused = false;
    this.helpOpen = false;

    this.dom.overlayTitle.classList.add('hidden');
    this.dom.overlayEnd.classList.add('hidden');
    this.dom.overlayMatch.classList.add('hidden');
    this.dom.overlayPause.classList.add('hidden');
    this.dom.overlayHelp.classList.add('hidden');

    this._beginEnd();
  };

  CurlingGame.prototype.startNextEnd = function () {
    this.dom.overlayEnd.classList.add('hidden');
    this.currentEnd += 1;
    if (this.currentEnd > this.settings.ends) {
      this.isExtraEnd = true;
    }
    this._beginEnd();
  };

  CurlingGame.prototype._beginEnd = function () {
    this.stones = [];
    this.activeStone = null;
    this.particles = [];
    this.rings = [];
    this.callouts = [];
    this.renderer.clearSweepTrails();

    this.stonesRemaining = {
      red: this.settings.stonesPerTeam,
      yellow: this.settings.stonesPerTeam
    };
    // Non-hammer team throws first so Hammer team gets last rock!
    this.currentTeam = this.hammerTeam === 'red' ? 'yellow' : 'red';
    this.houseEval = App.Physics.evaluateHouse(this.stones);

    this._spawnCallout(
      this.isExtraEnd ? 'EXTRA END — SUDDEN DEATH!' : 'END ' + this.currentEnd + ' · PLAY!',
      App.CONFIG.WORLD_W * 0.5,
      155,
      '#67e8f9'
    );
    this._prepareTurn();
  };

  CurlingGame.prototype._prepareTurn = function () {
    this.activeStone = null;
    this.sweepEnergy = 1.0;
    this.sweepIntensity = 0;
    this.pointerDown = false;
    this.shotCollisionsCount = 0;

    // Reset sensible default draw aim
    this.curlDir = this.currentTeam === 'red' ? 1 : -1;
    this.aimAngle = this.curlDir > 0 ? -0.058 : 0.058;
    this.aimPower = 0.455;

    var isAiTurn = this.settings.mode === 'ai' && this.currentTeam === 'yellow';
    if (isAiTurn) {
      this.phase = 'ai_aiming';
      this.aiStartAngle = this.aimAngle;
      this.aiStartPower = 0.35;
      this.aiTimer = 0;
      this.aiPlan = App.AI.chooseShot(
        this.stones,
        'yellow',
        this.settings.difficulty,
        this.hammerTeam === 'yellow',
        this.stonesRemaining.yellow
      );
      this.curlDir = this.aiPlan.curlDir;
    } else {
      this.phase = 'aiming';
      this.aiPlan = null;
    }

    this._refreshPreview();
    this._syncHud();
  };

  CurlingGame.prototype._isHumanTurn = function () {
    return !(this.settings.mode === 'ai' && this.currentTeam === 'yellow');
  };

  CurlingGame.prototype.toggleCurl = function () {
    this.setCurl(this.curlDir > 0 ? -1 : 1);
  };

  CurlingGame.prototype.setCurl = function (dir) {
    this.curlDir = dir >= 0 ? 1 : -1;
    this._refreshPreview();
    this._syncBottomHud();
  };

  CurlingGame.prototype._updateAimFromPointer = function (ev) {
    var rect = this.canvas.getBoundingClientRect();
    var wx = ((ev.clientX - rect.left) / rect.width) * App.CONFIG.WORLD_W;
    var wy = ((ev.clientY - rect.top) / rect.height) * App.CONFIG.WORLD_H;
    var C = App.CONFIG;

    var dx = Math.max(110, wx - C.HACK_X);
    var dy = wy - C.CENTER_Y;
    this.aimAngle = Math.max(-C.MAX_AIM_ANGLE, Math.min(C.MAX_AIM_ANGLE, Math.atan2(dy, dx)));

    // Calibrated mapping so pointing near button = draw weight, past back line = takeout weight
    var p;
    if (wx <= C.TEE_X) {
      // Smoothly map from near hog (0.06) to button (0.46)
      var t1 = Math.max(0, Math.min(1, (wx - 500) / (C.TEE_X - 500)));
      p = 0.08 + t1 * 0.38;
    } else {
      // Map button (0.46) through back line (0.72) up to right rail (0.98)
      var t2 = Math.max(0, Math.min(1, (wx - C.TEE_X) / (C.ICE_RIGHT - C.TEE_X)));
      p = 0.46 + t2 * 0.54;
    }
    this.aimPower = Math.max(C.MIN_POWER, Math.min(C.MAX_POWER, p));
    this._refreshPreview();
    this._syncBottomHud();
  };

  CurlingGame.prototype._refreshPreview = function () {
    this.preview = App.Physics.simulatePreview(
      this.stones,
      this.aimAngle,
      this.aimPower,
      this.curlDir
    );
  };

  CurlingGame.prototype._deliverCurrentStone = function () {
    var C = App.CONFIG;
    if (this.stonesRemaining[this.currentTeam] <= 0) return;

    var speed = App.powerToSpeed(this.aimPower);
    var st = App.Physics.createStone(
      this.currentTeam,
      C.HACK_X,
      C.CENTER_Y,
      Math.cos(this.aimAngle) * speed,
      Math.sin(this.aimAngle) * speed,
      this.curlDir
    );
    st.isThrown = true;
    this.stones.push(st);
    this.activeStone = st;
    this.stonesRemaining[this.currentTeam] -= 1;
    this.phase = 'sliding';
    this.preview = null;
    this.sound.playRelease();
    this._syncHud();
  };

  CurlingGame.prototype._finishSlideTurn = function () {
    var C = App.CONFIG;
    // Check hog line violation on the thrown stone; let it fade smoothly before advancing turn
    if (this.activeStone && App.Physics.checkHogLineViolation(this.activeStone)) {
      this.activeStone.removing = true;
      this.activeStone.outReason = 'HOGGED';
      this.sound.playOut();
      this._spawnCallout('HOGGED — SHORT OF HOG LINE', this.activeStone.x, Math.max(130, this.activeStone.y - 42), '#ff7a84');
      return;
    }

    this.houseEval = App.Physics.evaluateHouse(this.stones);

    // Celebratory callout when a clean draw takes shot rock near the button
    if (
      this.activeStone &&
      this.activeStone.inPlay &&
      !this.activeStone.removing &&
      this.houseEval.scoringStones.length > 0 &&
      this.houseEval.scoringStones[0].stone.id === this.activeStone.id
    ) {
      var distBtn = this.houseEval.scoringStones[0].dist;
      if (distBtn <= C.HOUSE_BUTTON + 6) {
        this._spawnCallout('ON THE BUTTON!', this.activeStone.x, this.activeStone.y - 44, '#ffd166');
      } else if (distBtn <= C.HOUSE_R4 && this.shotCollisionsCount === 0) {
        this._spawnCallout('SHOT ROCK!', this.activeStone.x, this.activeStone.y - 44, '#67e8f9');
      }
    }

    this._syncHud();

    // Check if end is finished (both teams threw all stones)
    if (this.stonesRemaining.red <= 0 && this.stonesRemaining.yellow <= 0) {
      this.phase = 'end_wait';
      this.endWaitTimer = 0.95;
      return;
    }

    // Alternate turn
    var nextTeam = this.currentTeam === 'red' ? 'yellow' : 'red';
    if (this.stonesRemaining[nextTeam] > 0) {
      this.currentTeam = nextTeam;
    }
    this._prepareTurn();
  };

  CurlingGame.prototype._completeEnd = function () {
    // Remove any stones still mid-fade
    for (var i = 0; i < this.stones.length; i++) {
      if (this.stones[i].removing) this.stones[i].inPlay = false;
    }
    this.houseEval = App.Physics.evaluateHouse(this.stones);

    var redPts = this.houseEval.scoringTeam === 'red' ? this.houseEval.points : 0;
    var yellowPts = this.houseEval.scoringTeam === 'yellow' ? this.houseEval.points : 0;

    this.scores.red += redPts;
    this.scores.yellow += yellowPts;
    this.endHistory.push({
      end: this.isExtraEnd ? 'EE' : String(this.currentEnd),
      red: redPts,
      yellow: yellowPts
    });

    // Official Hammer rule: scoring team hands Hammer to opponent; Blank End retains Hammer!
    var hammerNote = '';
    var redName = this._teamDisplayName('red');
    var yellowName = this._teamDisplayName('yellow');

    if (redPts > 0) {
      this.hammerTeam = 'yellow';
      hammerNote = yellowName + ' receives the Hammer for the next end.';
    } else if (yellowPts > 0) {
      this.hammerTeam = 'red';
      hammerNote = redName + ' receives the Hammer for the next end.';
    } else {
      hammerNote = 'Blank End (0–0) — ' + this._teamDisplayName(this.hammerTeam) + ' retains the Hammer.';
    }

    this._syncHud();

    // Check if match is over
    var regulationDone = this.currentEnd >= this.settings.ends;
    var tied = this.scores.red === this.scores.yellow;

    if (regulationDone && !tied) {
      this.phase = 'match_over';
      this.sound.playVictoryFanfare();
      var winner = this.scores.red > this.scores.yellow ? 'red' : 'yellow';
      this.dom.matchEyebrow.textContent =
        'FINAL SCORE · ' + this.endHistory.length + (this.endHistory.length === 1 ? ' END' : ' ENDS');
      this.dom.matchHeadline.textContent = this._teamDisplayName(winner) + ' WINS!';
      this.dom.matchSubline.textContent =
        redName + ' ' + this.scores.red + ' – ' + this.scores.yellow + ' ' + yellowName;
      this.dom.matchScoreboardTable.innerHTML = this._buildScoreboardHtml();
      this.dom.overlayMatch.classList.remove('hidden');
      return;
    }

    // Show End Summary overlay
    this.phase = 'end_summary';
    this.sound.playScoreChime(redPts + yellowPts);

    var endTitle = this.isExtraEnd ? 'EXTRA END COMPLETE' : 'END ' + this.currentEnd + ' COMPLETE';
    this.dom.endSummaryEyebrow.textContent = endTitle;
    if (redPts > 0) {
      this.dom.endSummaryHeadline.textContent = redName + ' SCORES +' + redPts;
    } else if (yellowPts > 0) {
      this.dom.endSummaryHeadline.textContent = yellowName + ' SCORES +' + yellowPts;
    } else {
      this.dom.endSummaryHeadline.textContent = 'BLANK END · NO SCORE';
    }

    if (regulationDone && tied) {
      this.dom.endSummaryHammer.textContent =
        'Tied after regulation! ' + hammerNote + ' Sudden-death Extra End next.';
      this.dom.btnNextEnd.textContent = 'Begin Extra End';
    } else {
      this.dom.endSummaryHammer.textContent = hammerNote;
      this.dom.btnNextEnd.textContent = 'Begin End ' + (this.currentEnd + 1);
    }

    this.dom.endScoreboardTable.innerHTML = this._buildScoreboardHtml();
    this.dom.overlayEnd.classList.remove('hidden');
  };

  CurlingGame.prototype._teamDisplayName = function (team) {
    if (team === 'red') return 'TEAM RED';
    return this.settings.mode === 'ai' ? 'AI GOLD' : 'TEAM GOLD';
  };

  CurlingGame.prototype._buildScoreboardHtml = function () {
    var totalCols = Math.max(this.settings.ends, this.endHistory.length);
    var headCells = '<th>TEAM</th>';
    var redCells = '<td class="team-col tag-red">' + this._teamDisplayName('red') + '</td>';
    var yelCells = '<td class="team-col tag-yellow">' + this._teamDisplayName('yellow') + '</td>';

    for (var i = 0; i < totalCols; i++) {
      var rec = this.endHistory[i];
      var lbl = rec ? rec.end : String(i + 1);
      headCells += '<th>' + lbl + '</th>';
      redCells += '<td>' + (rec ? rec.red : '–') + '</td>';
      yelCells += '<td>' + (rec ? rec.yellow : '–') + '</td>';
    }
    headCells += '<th>TOT</th>';
    redCells += '<td class="total-col">' + this.scores.red + '</td>';
    yelCells += '<td class="total-col">' + this.scores.yellow + '</td>';

    return (
      '<table class="linescore"><thead><tr>' +
      headCells +
      '</tr></thead><tbody><tr>' +
      redCells +
      '</tr><tr>' +
      yelCells +
      '</tr></tbody></table>'
    );
  };

  CurlingGame.prototype._spawnCollisionFx = function (col) {
    this.rings.push({
      x: col.x,
      y: col.y,
      radius: 8,
      maxRadius: 28 + col.intensity * 32,
      alpha: 0.85
    });

    var count = 7 + Math.floor(col.intensity * 10);
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 45 + Math.random() * (140 * col.intensity + 40);
      this.particles.push({
        x: col.x,
        y: col.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.4 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#ffe680' : '#e8f7ff',
        alpha: 0.95,
        decay: 2.1 + Math.random() * 1.4
      });
    }
  };

  CurlingGame.prototype._spawnSweepParticles = function (stone, intensity) {
    var speed = Math.hypot(stone.vx, stone.vy);
    if (speed < 12) return;
    var ux = stone.vx / speed;
    var uy = stone.vy / speed;
    var nx = -uy;
    var ny = ux;
    var side = Math.sin(this.timeSec * 38);

    for (var i = 0; i < 2; i++) {
      this.particles.push({
        x: stone.x + ux * 31 + nx * side * 12 + (Math.random() - 0.5) * 6,
        y: stone.y + uy * 31 + ny * side * 12 + (Math.random() - 0.5) * 6,
        vx: nx * side * (45 + Math.random() * 55) - ux * 20,
        vy: ny * side * (45 + Math.random() * 55) - uy * 20,
        size: 1.2 + Math.random() * 1.7,
        color: i === 0 ? '#ffffff' : '#9be8ff',
        alpha: 0.78 * intensity,
        decay: 2.6 + Math.random() * 1.2
      });
    }
  };

  CurlingGame.prototype._spawnCallout = function (text, x, y, color) {
    var cx = Math.max(150, Math.min(App.CONFIG.WORLD_W - 150, x));
    var cy = Math.max(105, Math.min(App.CONFIG.WORLD_H - 95, y));
    this.callouts.push({
      text: text,
      x: cx,
      y: cy,
      vy: -22,
      alpha: 1.35,
      color: color || '#67e8f9'
    });
  };

  CurlingGame.prototype._update = function (dt) {
    var C = App.CONFIG;
    this.timeSec += dt;

    // Decay camera shake
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 18);
    }

    // Update particles, rings & floating callouts
    for (var p = this.particles.length - 1; p >= 0; p--) {
      var pt = this.particles[p];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.alpha -= pt.decay * dt;
      if (pt.alpha <= 0) this.particles.splice(p, 1);
    }

    for (var r = this.rings.length - 1; r >= 0; r--) {
      var rg = this.rings[r];
      rg.radius += (rg.maxRadius - rg.radius) * Math.min(1, dt * 12);
      rg.alpha -= dt * 2.5;
      if (rg.alpha <= 0) this.rings.splice(r, 1);
    }

    for (var c = this.callouts.length - 1; c >= 0; c--) {
      var cl = this.callouts[c];
      cl.y += cl.vy * dt;
      cl.vy *= 0.96;
      cl.alpha -= dt * 0.72;
      if (cl.alpha <= 0) this.callouts.splice(c, 1);
    }

    if (this.paused || this.helpOpen) {
      this.sound.updateContinuous(0, 0, this.timeSec);
      return;
    }

    // Keyboard fine aiming
    if (this.phase === 'aiming') {
      var changed = false;
      var angRate = 0.28 * dt;
      var pwrRate = 0.45 * dt;
      if (this.keys.ArrowUp || this.keys.KeyW) {
        this.aimAngle = Math.max(-C.MAX_AIM_ANGLE, this.aimAngle - angRate);
        changed = true;
      }
      if (this.keys.ArrowDown || this.keys.KeyS) {
        this.aimAngle = Math.min(C.MAX_AIM_ANGLE, this.aimAngle + angRate);
        changed = true;
      }
      if (this.keys.ArrowLeft || this.keys.KeyA) {
        this.aimPower = Math.max(C.MIN_POWER, this.aimPower - pwrRate);
        changed = true;
      }
      if (this.keys.ArrowRight || this.keys.KeyD) {
        this.aimPower = Math.min(C.MAX_POWER, this.aimPower + pwrRate);
        changed = true;
      }
      if (changed) {
        this._refreshPreview();
        this._syncBottomHud();
      }
      this.sound.updateContinuous(0, 0, this.timeSec);
      return;
    }

    // AI aiming animation before delivery
    if (this.phase === 'ai_aiming' && this.aiPlan) {
      this.aiTimer += dt;
      var dur = 0.88;
      var t = Math.min(1, this.aiTimer / dur);
      var ease = 1 - Math.pow(1 - t, 3);
      this.aimAngle = this.aiStartAngle + (this.aiPlan.angle - this.aiStartAngle) * ease;
      this.aimPower = this.aiStartPower + (this.aiPlan.power - this.aiStartPower) * ease;
      this._refreshPreview();
      this._syncBottomHud();

      if (t >= 1) {
        this._deliverCurrentStone();
      }
      this.sound.updateContinuous(0, 0, this.timeSec);
      return;
    }

    // Active sliding & sweeping physics
    if (this.phase === 'sliding') {
      var st = this.activeStone;
      var wantsSweep = false;

      if (st && st.inPlay && !st.removing && st.x > C.NEAR_HOG_X && Math.hypot(st.vx, st.vy) > C.SWEEP_MIN_SPEED) {
        if (this._isHumanTurn()) {
          wantsSweep = !!(this.pointerDown || this.keys.Space || this.keys.KeyW || this.keys.ArrowUp);
        } else if (this.aiPlan && this.aiPlan.shouldSweep) {
          wantsSweep = st.x >= this.aiPlan.sweepStartX && st.x <= this.aiPlan.sweepEndX;
        }
      }

      if (wantsSweep && this.sweepEnergy > 0.01) {
        this.sweepIntensity = Math.min(1, this.sweepIntensity + dt * 7.5);
        this.sweepEnergy = Math.max(0, this.sweepEnergy - C.SWEEP_DRAIN_PER_SEC * dt * this.sweepIntensity);
      } else {
        this.sweepIntensity = Math.max(0, this.sweepIntensity - dt * 8.5);
      }

      var sweepId = st ? st.id : -1;
      var stepRes = App.Physics.stepPhysics(this.stones, dt, sweepId, this.sweepIntensity);

      // Trails & sweep visuals
      if (st && st.inPlay && !st.removing) {
        if (this.sweepIntensity > 0.08) {
          this.renderer.addSweepMark(st.x, st.y, st.vx, st.vy, this.sweepIntensity, this.timeSec);
          if (Math.random() < 0.72) {
            this._spawnSweepParticles(st, this.sweepIntensity);
          }
        } else {
          this.renderer.addGlideTrack(st.x, st.y, st.vx, st.vy);
        }
      }

      // Collisions SFX & FX
      if (stepRes.collisions.length > 0) {
        for (var ci = 0; ci < stepRes.collisions.length; ci++) {
          var col = stepRes.collisions[ci];
          this.shotCollisionsCount += 1;
          this.sound.playClack(col.intensity);
          this._spawnCollisionFx(col);
          this.shake = Math.max(this.shake, col.intensity * 6.5);
        }
      }

      // Out-of-bounds notifications
      if (stepRes.removed.length > 0) {
        for (var ri = 0; ri < stepRes.removed.length; ri++) {
          var rem = stepRes.removed[ri];
          this.sound.playOut();
          var lbl = rem.reason === 'SIDEBOARD' ? 'OUT — SIDEBOARD' : 'THROUGH HOUSE';
          if (st && rem.stone.id !== st.id && rem.stone.team !== st.team) {
            lbl = this.shotCollisionsCount >= 2 ? 'DOUBLE TAKEOUT!' : 'TAKEOUT!';
          }
          this._spawnCallout(
            lbl,
            Math.min(rem.stone.x, C.ICE_RIGHT - 90),
            Math.max(120, Math.min(C.ICE_BOTTOM - 60, rem.stone.y)),
            lbl.indexOf('TAKEOUT') >= 0 ? '#ffd166' : '#ff8c94'
          );
        }
      }

      // Continuous audio modulation
      var maxSpeed = 0;
      for (var sIdx = 0; sIdx < this.stones.length; sIdx++) {
        var s = this.stones[sIdx];
        if (!s.inPlay || s.removing) continue;
        var sp = Math.hypot(s.vx, s.vy);
        if (sp > maxSpeed) maxSpeed = sp;
      }
      this.sound.updateContinuous(maxSpeed, this.sweepIntensity, this.timeSec);

      this.houseEval = App.Physics.evaluateHouse(this.stones);
      this._syncBottomHud();
      this._syncShotIndicator();

      if (!App.Physics.anyStoneMoving(this.stones)) {
        this.sound.updateContinuous(0, 0, this.timeSec);
        this._finishSlideTurn();
      }
      return;
    }

    if (this.phase === 'end_wait') {
      this.endWaitTimer -= dt;
      if (this.endWaitTimer <= 0) {
        this._completeEnd();
      }
    }
  };

  CurlingGame.prototype._syncHud = function () {
    this.dom.nameRed.textContent = this._teamDisplayName('red');
    this.dom.nameYellow.textContent = this._teamDisplayName('yellow');
    this.dom.scoreRed.textContent = String(this.scores.red);
    this.dom.scoreYellow.textContent = String(this.scores.yellow);

    var diffLabel = (App.CONFIG.DIFFICULTIES[this.settings.difficulty] || App.CONFIG.DIFFICULTIES.pro).label;
    this.dom.modePill.textContent =
      this.settings.mode === 'ai' ? 'VS AI · ' + diffLabel : '2P LOCAL';

    this.dom.endLabel.textContent = this.isExtraEnd
      ? 'EXTRA END'
      : 'END ' + this.currentEnd + ' / ' + this.settings.ends;

    this.dom.hammerRed.classList.toggle('hidden', this.hammerTeam !== 'red');
    this.dom.hammerYellow.classList.toggle('hidden', this.hammerTeam !== 'yellow');

    var inPlayPhase =
      this.phase === 'aiming' || this.phase === 'ai_aiming' || this.phase === 'sliding';
    this.dom.cardRed.classList.toggle('active-turn', inPlayPhase && this.currentTeam === 'red');
    this.dom.cardYellow.classList.toggle('active-turn', inPlayPhase && this.currentTeam === 'yellow');

    // Remaining stone pips
    this._renderRack(this.dom.rackRed, 'red', this.stonesRemaining.red);
    this._renderRack(this.dom.rackYellow, 'yellow', this.stonesRemaining.yellow);

    // Floating turn banner
    if (inPlayPhase) {
      this.dom.turnBanner.classList.remove('hidden');
      this.dom.turnDot.className = 'turn-dot ' + this.currentTeam;
      if (this.phase === 'ai_aiming') {
        this.dom.turnText.textContent = 'AI GOLD READING THE ICE...';
      } else if (this.phase === 'sliding') {
        this.dom.turnText.textContent = this._teamDisplayName(this.currentTeam) + ' · STONE IN PLAY';
      } else {
        this.dom.turnText.textContent = this._teamDisplayName(this.currentTeam) + ' TO DELIVER';
      }
    } else {
      this.dom.turnBanner.classList.add('hidden');
    }

    this._syncShotIndicator();
    this._syncBottomHud();
  };

  CurlingGame.prototype._renderRack = function (el, team, remaining) {
    var total = this.settings.stonesPerTeam;
    var html = '';
    for (var i = 0; i < total; i++) {
      var spent = i >= remaining;
      html += '<span class="rack-dot ' + team + (spent ? ' spent' : '') + '"></span>';
    }
    el.innerHTML = html;
  };

  CurlingGame.prototype._syncShotIndicator = function () {
    var el = this.dom.shotIndicator;
    if (!this.houseEval || !this.houseEval.scoringTeam) {
      el.className = 'shot-badge neutral';
      el.textContent = 'OPEN HOUSE';
    } else if (this.houseEval.scoringTeam === 'red') {
      el.className = 'shot-badge red';
      el.textContent = 'SHOT: RED +' + this.houseEval.points;
    } else {
      el.className = 'shot-badge yellow';
      el.textContent = 'SHOT: GOLD +' + this.houseEval.points;
    }
  };

  CurlingGame.prototype._syncBottomHud = function () {
    var pct = Math.round(this.aimPower * 100);
    this.dom.powerFill.style.width = pct + '%';
    this.dom.powerReadout.textContent = App.weightZoneName(this.aimPower) + ' · ' + pct + '%';

    var cw = this.curlDir > 0;
    this.dom.btnCurlToggle.className = 'curl-toggle ' + (cw ? 'cw' : 'ccw');
    this.dom.curlIcon.textContent = cw ? '↻' : '↺';
    this.dom.curlLabel.textContent = cw ? 'IN-TURN · CW' : 'OUT-TURN · CCW';

    var sweepPct = Math.round(this.sweepEnergy * 100);
    this.dom.sweepFill.style.width = sweepPct + '%';
    this.dom.sweepFill.classList.toggle('sweeping', this.sweepIntensity > 0.1);

    if (this.phase === 'sliding' && this.sweepIntensity > 0.1) {
      this.dom.sweepReadout.textContent = 'SWEEPING · ' + sweepPct + '%';
    } else if (this.phase === 'sliding') {
      var pastHog = this.activeStone && this.activeStone.x > App.CONFIG.NEAR_HOG_X;
      this.dom.sweepReadout.textContent = pastHog ? 'HOLD SPACE / CLICK' : 'WAIT HOG LINE';
    } else {
      this.dom.sweepReadout.textContent = 'READY · 100%';
    }

    if (this.phase === 'sliding' && this._isHumanTurn()) {
      this.dom.dynamicHint.innerHTML =
        'Hold <strong>Space</strong> or <strong>Left Click</strong> to sweep ice (reduces friction &amp; straightens curl)';
    } else if (this.phase === 'ai_aiming') {
      this.dom.dynamicHint.innerHTML = '<strong>AI Gold</strong> is lining up its shot...';
    } else {
      this.dom.dynamicHint.innerHTML =
        'Move cursor to aim &amp; <strong>Click / Space</strong> to throw · <strong>Q/E</strong> or <strong>Right-Click</strong> Curl';
    }
  };

  CurlingGame.prototype._loop = function (ts) {
    if (!this.lastFrameTs) this.lastFrameTs = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;

    this._update(dt);
    this.renderer.render(this);

    var self = this;
    requestAnimationFrame(function (nextTs) {
      self._loop(nextTs);
    });
  };

  window.addEventListener('DOMContentLoaded', function () {
    App.instance = new CurlingGame();
  });
})(typeof window !== 'undefined' ? window : globalThis);
