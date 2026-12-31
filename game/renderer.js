(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function RinkRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Offscreen pre-baked ice surface for crisp 60fps rendering
    this.iceCanvas = document.createElement('canvas');
    this.iceCanvas.width = App.CONFIG.WORLD_W;
    this.iceCanvas.height = App.CONFIG.WORLD_H;
    this.iceCtx = this.iceCanvas.getContext('2d');

    // Offscreen persistent sweeping frost trail layer (cleared each end)
    this.trailCanvas = document.createElement('canvas');
    this.trailCanvas.width = App.CONFIG.WORLD_W;
    this.trailCanvas.height = App.CONFIG.WORLD_H;
    this.trailCtx = this.trailCanvas.getContext('2d');

    // Pre-rendered granite stone textures (base granite body)
    this.graniteSprite = this._createGraniteSprite();

    this.resize();
    this._bakeIceSurface();
  }

  RinkRenderer.prototype.resize = function () {
    var C = App.CONFIG;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(C.WORLD_W * this.dpr);
    this.canvas.height = Math.round(C.WORLD_H * this.dpr);
  };

  RinkRenderer.prototype.clearSweepTrails = function () {
    this.trailCtx.clearRect(0, 0, this.trailCanvas.width, this.trailCanvas.height);
  };

  RinkRenderer.prototype.addSweepMark = function (x, y, vx, vy, intensity, timeSec) {
    var speed = Math.hypot(vx, vy);
    if (speed < 10) return;
    var ux = vx / speed;
    var uy = vy / speed;
    var nx = -uy;
    var ny = ux;
    var ctx = this.trailCtx;

    // Swept ice looks like glossy polished translucent streaks ahead of the stone
    var leadX = x + ux * 26;
    var leadY = y + uy * 26;
    var osc = Math.sin(timeSec * 36) * 14;

    ctx.save();
    ctx.translate(leadX + nx * osc * 0.45, leadY + ny * osc * 0.45);
    ctx.rotate(Math.atan2(uy, ux));

    var grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, ' + (0.24 * intensity).toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(145, 224, 255, ' + (0.14 * intensity).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(145, 224, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine bristle scratch lines
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.16 * intensity).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -5 + osc * 0.2);
    ctx.lineTo(6, 5 + osc * 0.2);
    ctx.stroke();

    ctx.restore();
  };

  RinkRenderer.prototype.addGlideTrack = function (x, y, vx, vy) {
    var speed = Math.hypot(vx, vy);
    if (speed < 25) return;
    var ctx = this.trailCtx;
    ctx.save();
    ctx.fillStyle = 'rgba(120, 178, 218, 0.045)';
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  RinkRenderer.prototype._createGraniteSprite = function () {
    var R = App.CONFIG.STONE_R;
    var size = (R + 6) * 2;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    var cx = size * 0.5;
    var cy = size * 0.5;

    // Outer dark polished granite bevel
    var bodyGrad = ctx.createRadialGradient(cx - 5, cy - 6, 3, cx, cy, R);
    bodyGrad.addColorStop(0, '#96a2ad');
    bodyGrad.addColorStop(0.55, '#68737f');
    bodyGrad.addColorStop(0.84, '#47515c');
    bodyGrad.addColorStop(1, '#262d36');

    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Frosted Scottish granite striking band
    ctx.beginPath();
    ctx.arc(cx, cy, R - 2.3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(218, 229, 238, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Deterministic mineral granite speckles
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
    ctx.clip();
    var seed = 4217;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var i = 0; i < 165; i++) {
      var a = rand() * Math.PI * 2;
      var rad = Math.sqrt(rand()) * (R - 1.5);
      var px = cx + Math.cos(a) * rad;
      var py = cy + Math.sin(a) * rad;
      var bright = rand() > 0.52;
      ctx.fillStyle = bright
        ? 'rgba(240, 246, 252, ' + (0.12 + rand() * 0.2).toFixed(2) + ')'
        : 'rgba(18, 24, 30, ' + (0.16 + rand() * 0.25).toFixed(2) + ')';
      ctx.fillRect(px, py, 1.5, 1.5);
    }
    ctx.restore();

    // Rim highlight
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.8, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(15, 22, 30, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    return c;
  };

  RinkRenderer.prototype._bakeIceSurface = function () {
    var C = App.CONFIG;
    var ctx = this.iceCtx;
    var W = C.WORLD_W;
    var H = C.WORLD_H;

    // 1. Arena deck surrounding sideboards
    var deckGrad = ctx.createLinearGradient(0, 0, 0, H);
    deckGrad.addColorStop(0, '#0c1a2c');
    deckGrad.addColorStop(0.5, '#13273f');
    deckGrad.addColorStop(1, '#0b1829');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle wooden / brushed-slate arena trim rail around the ice
    ctx.fillStyle = '#1d344e';
    ctx.fillRect(C.ICE_LEFT - 14, C.ICE_TOP - 14, C.ICE_RIGHT - C.ICE_LEFT + 28, C.ICE_BOTTOM - C.ICE_TOP + 28);

    // Warm championship rail top edge
    var railGrad = ctx.createLinearGradient(0, C.ICE_TOP - 12, 0, C.ICE_BOTTOM + 12);
    railGrad.addColorStop(0, '#365678');
    railGrad.addColorStop(0.06, '#1a2f47');
    railGrad.addColorStop(0.94, '#1a2f47');
    railGrad.addColorStop(1, '#365678');
    ctx.fillStyle = railGrad;
    ctx.fillRect(C.ICE_LEFT - 10, C.ICE_TOP - 10, C.ICE_RIGHT - C.ICE_LEFT + 20, C.ICE_BOTTOM - C.ICE_TOP + 20);

    // Sideboard distance hash marks & arena labels
    ctx.fillStyle = 'rgba(186, 218, 245, 0.42)';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HACK', C.HACK_X, C.ICE_TOP - 22);
    ctx.fillText('HOG LINE', C.NEAR_HOG_X, C.ICE_TOP - 22);
    ctx.fillText('FAR HOG LINE', C.FAR_HOG_X, C.ICE_TOP - 22);
    ctx.fillText('TEE LINE', C.TEE_X, C.ICE_TOP - 22);
    ctx.fillText('BACK LINE', C.BACK_X, C.ICE_TOP - 22);

    // 2. Base Glacial Ice Sheet
    ctx.save();
    ctx.beginPath();
    ctx.rect(C.ICE_LEFT, C.ICE_TOP, C.ICE_RIGHT - C.ICE_LEFT, C.ICE_BOTTOM - C.ICE_TOP);
    ctx.clip();

    var iceGrad = ctx.createRadialGradient(C.TEE_X - 240, C.CENTER_Y, 80, C.WORLD_W * 0.52, C.CENTER_Y, 860);
    iceGrad.addColorStop(0, '#f3f9fd');
    iceGrad.addColorStop(0.45, '#e7f2fa');
    iceGrad.addColorStop(0.85, '#d8e9f5');
    iceGrad.addColorStop(1, '#cde1f0');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(C.ICE_LEFT, C.ICE_TOP, C.ICE_RIGHT - C.ICE_LEFT, C.ICE_BOTTOM - C.ICE_TOP);

    // Subtle lengthwise ice scraper striations
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    for (var yLine = C.ICE_TOP + 6; yLine < C.ICE_BOTTOM; yLine += 14) {
      ctx.beginPath();
      ctx.moveTo(C.ICE_LEFT, yLine);
      ctx.lineTo(C.ICE_RIGHT, yLine);
      ctx.stroke();
    }

    // Etched under-ice championship watermark
    ctx.save();
    ctx.fillStyle = 'rgba(29, 89, 148, 0.065)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHEET A', 525, C.CENTER_Y - 110);
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('GRANITE & ICE · CHAMPIONSHIP CURLING', 525, C.CENTER_Y + 128);
    ctx.restore();

    // 3. Under-Ice Painted House Rings (Olympic Cobalt Blue, White, Crimson Red, Button)
    var hx = C.TEE_X;
    var hy = C.CENTER_Y;

    // Subtle drop border on 12-foot ring
    ctx.beginPath();
    ctx.arc(hx, hy, C.HOUSE_R12 + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13, 56, 118, 0.14)';
    ctx.fill();

    // 12-foot blue ring
    ctx.beginPath();
    ctx.arc(hx, hy, C.HOUSE_R12, 0, Math.PI * 2);
    var blueGrad = ctx.createRadialGradient(hx - 40, hy - 40, 20, hx, hy, C.HOUSE_R12);
    blueGrad.addColorStop(0, '#1f6fd4');
    blueGrad.addColorStop(1, '#1554a8');
    ctx.fillStyle = blueGrad;
    ctx.fill();

    // 8-foot white ring
    ctx.beginPath();
    ctx.arc(hx, hy, C.HOUSE_R8, 0, Math.PI * 2);
    ctx.fillStyle = '#eff6fb';
    ctx.fill();

    // 4-foot red ring
    ctx.beginPath();
    ctx.arc(hx, hy, C.HOUSE_R4, 0, Math.PI * 2);
    var redGrad = ctx.createRadialGradient(hx - 14, hy - 14, 4, hx, hy, C.HOUSE_R4);
    redGrad.addColorStop(0, '#dc303f');
    redGrad.addColorStop(1, '#b81d2c');
    ctx.fillStyle = redGrad;
    ctx.fill();

    // Button center
    ctx.beginPath();
    ctx.arc(hx, hy, C.HOUSE_BUTTON, 0, Math.PI * 2);
    ctx.fillStyle = '#f6fbff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 42, 72, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 4. Official Rink Lines (painted beneath top ice glaze)
    // Hog lines (bold championship crimson bands)
    ctx.fillStyle = 'rgba(204, 34, 52, 0.72)';
    ctx.fillRect(C.NEAR_HOG_X - 5, C.ICE_TOP, 10, C.ICE_BOTTOM - C.ICE_TOP);
    ctx.fillRect(C.FAR_HOG_X - 5, C.ICE_TOP, 10, C.ICE_BOTTOM - C.ICE_TOP);

    // Center line
    ctx.strokeStyle = 'rgba(24, 52, 86, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(C.HACK_X - 36, C.CENTER_Y);
    ctx.lineTo(C.BACK_X, C.CENTER_Y);
    ctx.stroke();

    // Tee line
    ctx.beginPath();
    ctx.moveTo(C.TEE_X, C.ICE_TOP);
    ctx.lineTo(C.TEE_X, C.ICE_BOTTOM);
    ctx.stroke();

    // Back line
    ctx.strokeStyle = 'rgba(24, 52, 86, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(C.BACK_X, C.ICE_TOP);
    ctx.lineTo(C.BACK_X, C.ICE_BOTTOM);
    ctx.stroke();

    // Near delivery hack line & twin rubber footholds
    ctx.strokeStyle = 'rgba(24, 52, 86, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(C.HACK_X - 28, C.CENTER_Y - 46);
    ctx.lineTo(C.HACK_X - 28, C.CENTER_Y + 46);
    ctx.stroke();

    ctx.fillStyle = '#243447';
    ctx.fillRect(C.HACK_X - 36, C.CENTER_Y - 28, 12, 16);
    ctx.fillRect(C.HACK_X - 36, C.CENTER_Y + 12, 12, 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(C.HACK_X - 36, C.CENTER_Y - 28, 12, 16);
    ctx.strokeRect(C.HACK_X - 36, C.CENTER_Y + 12, 12, 16);

    // 5. Procedural Ice Pebble Texture (over paint, just like flooded & pebbled curling ice!)
    var seed = 918273;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var p = 0; p < 5200; p++) {
      var px = C.ICE_LEFT + rand() * (C.ICE_RIGHT - C.ICE_LEFT);
      var py = C.ICE_TOP + rand() * (C.ICE_BOTTOM - C.ICE_TOP);
      var pr = 0.6 + rand() * 1.15;
      ctx.fillStyle =
        rand() > 0.38
          ? 'rgba(255, 255, 255, ' + (0.08 + rand() * 0.14).toFixed(2) + ')'
          : 'rgba(130, 178, 214, ' + (0.05 + rand() * 0.08).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Overhead Arena Stadium Spotlight Sheen
    var lightSpots = [
      { x: 340, y: 260, r: 240, a: 0.16 },
      { x: 740, y: 310, r: 280, a: 0.13 },
      { x: 1105, y: 320, r: 290, a: 0.17 }
    ];
    for (var l = 0; l < lightSpots.length; l++) {
      var ls = lightSpots[l];
      var lg = ctx.createRadialGradient(ls.x, ls.y, 10, ls.x, ls.y, ls.r);
      lg.addColorStop(0, 'rgba(255, 255, 255, ' + ls.a + ')');
      lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(ls.x, ls.y, ls.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Inner Sideboard Drop Shadow onto Ice for 3D Depth
    var topSh = ctx.createLinearGradient(0, C.ICE_TOP, 0, C.ICE_TOP + 22);
    topSh.addColorStop(0, 'rgba(7, 21, 38, 0.34)');
    topSh.addColorStop(1, 'rgba(7, 21, 38, 0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(C.ICE_LEFT, C.ICE_TOP, C.ICE_RIGHT - C.ICE_LEFT, 22);

    var botSh = ctx.createLinearGradient(0, C.ICE_BOTTOM - 22, 0, C.ICE_BOTTOM);
    botSh.addColorStop(0, 'rgba(7, 21, 38, 0)');
    botSh.addColorStop(1, 'rgba(7, 21, 38, 0.28)');
    ctx.fillStyle = botSh;
    ctx.fillRect(C.ICE_LEFT, C.ICE_BOTTOM - 22, C.ICE_RIGHT - C.ICE_LEFT, 22);

    var leftSh = ctx.createLinearGradient(C.ICE_LEFT, 0, C.ICE_LEFT + 18, 0);
    leftSh.addColorStop(0, 'rgba(7, 21, 38, 0.25)');
    leftSh.addColorStop(1, 'rgba(7, 21, 38, 0)');
    ctx.fillStyle = leftSh;
    ctx.fillRect(C.ICE_LEFT, C.ICE_TOP, 18, C.ICE_BOTTOM - C.ICE_TOP);

    var rightSh = ctx.createLinearGradient(C.ICE_RIGHT - 18, 0, C.ICE_RIGHT, 0);
    rightSh.addColorStop(0, 'rgba(7, 21, 38, 0)');
    rightSh.addColorStop(1, 'rgba(7, 21, 38, 0.25)');
    ctx.fillStyle = rightSh;
    ctx.fillRect(C.ICE_RIGHT - 18, C.ICE_TOP, 18, C.ICE_BOTTOM - C.ICE_TOP);

    ctx.restore();

    // Crisp inner bumper bevel
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(C.ICE_LEFT, C.ICE_TOP, C.ICE_RIGHT - C.ICE_LEFT, C.ICE_BOTTOM - C.ICE_TOP);
  };

  RinkRenderer.prototype.render = function (state) {
    var C = App.CONFIG;
    var ctx = this.ctx;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle camera shake on hard granite takeouts
    if (state.shake > 0.1) {
      var sx = (Math.random() * 2 - 1) * state.shake;
      var sy = (Math.random() * 2 - 1) * state.shake;
      ctx.translate(sx, sy);
    }

    // 1. Pre-baked pebbled ice & arena
    ctx.drawImage(this.iceCanvas, 0, 0);

    // 2. Persistent swept ice trails & glide tracks
    ctx.drawImage(this.trailCanvas, 0, 0);

    // 3. Live caliper measurement ring when house is contested
    this._drawHouseIndicators(ctx, state.houseEval, state.timeSec);

    // 4. Aiming trajectory preview & delivery stone at hack
    if (state.phase === 'aiming' || state.phase === 'ai_aiming') {
      this._drawAimPreview(ctx, state);
    }

    // 5. All granite stones in play (sorted slightly by y for natural shadow layering)
    var sorted = state.stones.slice().sort(function (a, b) {
      return a.y - b.y;
    });
    for (var i = 0; i < sorted.length; i++) {
      var st = sorted[i];
      if (!st.inPlay || st.fadeAlpha <= 0.01) continue;
      var isScoring = this._getScoringRank(state.houseEval, st.id);
      var isActive = state.activeStone && state.activeStone.id === st.id;
      this._drawStone(ctx, st, isActive, isScoring, state.timeSec);
    }

    // 6. Animated sweeping curling broom in front of moving stone
    if (
      state.phase === 'sliding' &&
      state.activeStone &&
      state.activeStone.inPlay &&
      !state.activeStone.removing &&
      state.sweepIntensity > 0.04
    ) {
      this._drawBroom(ctx, state.activeStone, state.sweepIntensity, state.timeSec);
    }

    // 7. Particles (ice frost shavings, granite sparks, collision rings)
    this._drawEffects(ctx, state.particles, state.rings);

    // 8. Floating crisp callouts ("DOUBLE TAKEOUT!", "SHOT ROCK", "HOGGED!")
    this._drawCallouts(ctx, state.callouts);

    ctx.restore();
  };

  RinkRenderer.prototype._getScoringRank = function (houseEval, stoneId) {
    if (!houseEval || !houseEval.scoringStones) return 0;
    for (var i = 0; i < houseEval.scoringStones.length; i++) {
      if (houseEval.scoringStones[i].stone.id === stoneId) {
        return i + 1;
      }
    }
    return 0;
  };

  RinkRenderer.prototype._drawHouseIndicators = function (ctx, houseEval, timeSec) {
    if (!houseEval || !houseEval.scoringTeam) return;
    var C = App.CONFIG;
    var teamCfg = C.TEAMS[houseEval.scoringTeam];

    // Subtle measurement ring around opponent's closest stone when tight
    if (houseEval.closestOpponentDist !== null) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(18, 42, 74, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(C.TEE_X, C.CENTER_Y, houseEval.closestOpponentDist, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Gentle glowing pulse around scoring rocks
    var pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.5);
    for (var i = 0; i < houseEval.scoringStones.length; i++) {
      var s = houseEval.scoringStones[i].stone;
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, C.STONE_R + 5 + pulse * 2.5, 0, Math.PI * 2);
      ctx.strokeStyle =
        houseEval.scoringTeam === 'red'
          ? 'rgba(230, 57, 70, ' + (0.35 + pulse * 0.35).toFixed(2) + ')'
          : 'rgba(245, 183, 0, ' + (0.4 + pulse * 0.35).toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle corner house summary chip on top-right of ice
    ctx.save();
    ctx.fillStyle = 'rgba(8, 22, 38, 0.72)';
    roundRectPath(ctx, C.ICE_RIGHT - 134, C.ICE_TOP + 10, 122, 26, 13);
    ctx.fill();
    ctx.strokeStyle = teamCfg.primary;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teamCfg.short + ' LIES +' + houseEval.points, C.ICE_RIGHT - 73, C.ICE_TOP + 23);
    ctx.restore();
  };

  RinkRenderer.prototype._drawAimPreview = function (ctx, state) {
    var C = App.CONFIG;
    var preview = state.preview;
    var teamCfg = C.TEAMS[state.currentTeam];

    if (preview && preview.points.length > 1) {
      var pts = preview.points;
      var maxIdx = state.phase === 'ai_aiming'
        ? Math.min(pts.length, Math.floor(pts.length * 0.45))
        : Math.min(pts.length, Math.floor(pts.length * 0.86));

      // Subtle straight initial release tangent line (Skip's broom aim line)
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 36, 62, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(C.HACK_X, C.CENTER_Y);
      ctx.lineTo(
        C.HACK_X + Math.cos(state.aimAngle) * 320,
        C.CENTER_Y + Math.sin(state.aimAngle) * 320
      );
      ctx.stroke();
      ctx.restore();

      // Glowing curling arc preview dots
      ctx.save();
      for (var i = 2; i < maxIdx; i += 2) {
        var frac = i / Math.max(1, maxIdx);
        var alpha = (1 - frac * 0.72) * (state.phase === 'ai_aiming' ? 0.55 : 0.88);
        ctx.fillStyle =
          state.currentTeam === 'red'
            ? 'rgba(224, 41, 56, ' + alpha.toFixed(2) + ')'
            : 'rgba(222, 154, 0, ' + alpha.toFixed(2) + ')';
        var dotR = 3.6 * (1 - frac * 0.35);
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Target reticle or collision ghost ring
      if (state.phase === 'aiming') {
        var endPt = pts[Math.min(pts.length - 1, maxIdx)];
        if (preview.hitTarget) {
          var ht = preview.hitTarget;
          ctx.strokeStyle = teamCfg.primary;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(ht.x, ht.y, C.STONE_R, 0, Math.PI * 2);
          ctx.stroke();

          // Impact direction vector on target stone
          var idx = ht.target.x - ht.x;
          var idy = ht.target.y - ht.y;
          var ilen = Math.hypot(idx, idy) || 1;
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(18, 42, 74, 0.65)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ht.target.x, ht.target.y);
          ctx.lineTo(ht.target.x + (idx / ilen) * 56, ht.target.y + (idy / ilen) * 56);
          ctx.stroke();
        } else {
          ctx.strokeStyle = preview.outOfPlay ? 'rgba(220, 48, 63, 0.6)' : teamCfg.primary;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, C.STONE_R * 0.9, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Draw ready stone sitting in the hack with curl rotation arrow
    var readyStone = {
      x: C.HACK_X,
      y: C.CENTER_Y,
      angle: state.aimAngle + (state.curlDir > 0 ? 0.35 : -0.35),
      team: state.currentTeam,
      fadeAlpha: 1,
      removing: false
    };
    this._drawStone(ctx, readyStone, true, 0, state.timeSec);

    // Curved spin direction arrow around the ready stone
    ctx.save();
    ctx.translate(C.HACK_X, C.CENTER_Y);
    var arcR = C.STONE_R + 10;
    ctx.strokeStyle = state.curlDir > 0 ? '#1d8cf8' : '#a855f7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (state.curlDir > 0) {
      ctx.arc(0, 0, arcR, -0.7, 0.7, false);
    } else {
      ctx.arc(0, 0, arcR, 0.7, -0.7, true);
    }
    ctx.stroke();

    // Arrowhead on curl indicator
    var tipAngle = state.curlDir > 0 ? 0.7 : -0.7;
    var tx = Math.cos(tipAngle) * arcR;
    var ty = Math.sin(tipAngle) * arcR;
    ctx.fillStyle = state.curlDir > 0 ? '#1d8cf8' : '#a855f7';
    ctx.beginPath();
    ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  RinkRenderer.prototype._drawStone = function (ctx, stone, isActive, scoringRank, timeSec) {
    var C = App.CONFIG;
    var R = C.STONE_R;
    var teamCfg = C.TEAMS[stone.team];
    var spriteSize = this.graniteSprite.width;

    ctx.save();
    ctx.globalAlpha = stone.fadeAlpha;
    ctx.translate(stone.x, stone.y);

    // Soft directional drop shadow on the ice
    ctx.fillStyle = 'rgba(8, 26, 46, 0.30)';
    ctx.beginPath();
    ctx.ellipse(4.5, 6.5, R * 1.02, R * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ice reflection aura underneath active moving stone
    if (isActive) {
      ctx.beginPath();
      ctx.arc(0, 0, R + 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = teamCfg.glow;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Rotate granite stone body & handle with true spin angle
    ctx.save();
    ctx.rotate(stone.angle);

    // Pre-rendered speckled Scottish granite body
    ctx.drawImage(this.graniteSprite, -spriteSize * 0.5, -spriteSize * 0.5);

    // Colored top ceramic/polymer collar inset
    var collarR = R * 0.58;
    var colGrad = ctx.createRadialGradient(-2, -3, 1.5, 0, 0, collarR);
    colGrad.addColorStop(0, teamCfg.light);
    colGrad.addColorStop(0.6, teamCfg.primary);
    colGrad.addColorStop(1, teamCfg.dark);

    ctx.beginPath();
    ctx.arc(0, 0, collarR, 0, Math.PI * 2);
    ctx.fillStyle = colGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Sculpted goose-neck handle bar (clearly visualizes rotation!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    roundRectPath(ctx, -8, -2.5, 18.5, 7, 3.5);
    ctx.fill();

    var handleGrad = ctx.createLinearGradient(-9, -4, 10, 4);
    handleGrad.addColorStop(0, teamCfg.light);
    handleGrad.addColorStop(0.5, teamCfg.primary);
    handleGrad.addColorStop(1, teamCfg.dark);
    ctx.fillStyle = handleGrad;
    roundRectPath(ctx, -9, -3.6, 18.5, 7.2, 3.6);
    ctx.fill();

    // Bright center bolt & handle highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    roundRectPath(ctx, -6.5, -2.2, 11.5, 2.1, 1);
    ctx.fill();

    ctx.fillStyle = '#e5eef5';
    ctx.beginPath();
    ctx.arc(-5.2, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Top-left overhead arena specular glaze (non-rotating so light stays consistent!)
    var specGrad = ctx.createRadialGradient(-R * 0.36, -R * 0.38, 1, -R * 0.25, -R * 0.25, R * 0.72);
    specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
    ctx.fill();

    // Scoring stone rank badge when resting in house
    if (scoringRank > 0 && Math.hypot(stone.vx || 0, stone.vy || 0) < 6) {
      ctx.fillStyle = '#09182b';
      ctx.beginPath();
      ctx.arc(R - 3, -R + 3, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamCfg.light;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(scoringRank), R - 3, -R + 3.5);
    }

    ctx.restore();
  };

  RinkRenderer.prototype._drawBroom = function (ctx, stone, intensity, timeSec) {
    var speed = Math.hypot(stone.vx, stone.vy);
    if (speed < 10) return;
    var ux = stone.vx / speed;
    var uy = stone.vy / speed;
    var nx = -uy;
    var ny = ux;
    var teamCfg = App.CONFIG.TEAMS[stone.team];

    var scrub = Math.sin(timeSec * 38) * 16 * intensity;
    var bx = stone.x + ux * 33 + nx * scrub;
    var by = stone.y + uy * 33 + ny * scrub;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux));

    // Broom shadow
    ctx.fillStyle = 'rgba(8, 24, 42, 0.25)';
    roundRectPath(ctx, -4, -13, 12, 30, 5);
    ctx.fill();

    // Carbon-fiber angled broom shaft extending above/side of broom head
    ctx.strokeStyle = '#1b2b3d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -46);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(13, -44);
    ctx.stroke();

    // Team-colored grip wrap
    ctx.strokeStyle = teamCfg.broom;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(9, -30);
    ctx.lineTo(14, -46);
    ctx.stroke();

    // Broom pad head
    ctx.fillStyle = '#111b27';
    roundRectPath(ctx, -5, -14, 10, 28, 4);
    ctx.fill();
    ctx.fillStyle = teamCfg.broom;
    roundRectPath(ctx, -3.5, -12, 7, 24, 3);
    ctx.fill();

    // Frosty glow around active brush
    ctx.strokeStyle = 'rgba(130, 232, 255, ' + (0.45 * intensity).toFixed(2) + ')';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -7, -16, 14, 32, 6);
    ctx.stroke();

    ctx.restore();
  };

  RinkRenderer.prototype._drawEffects = function (ctx, particles, rings) {
    // Collision expanding shockwave rings
    for (var r = 0; r < rings.length; r++) {
      var rg = rings[r];
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + rg.alpha.toFixed(2) + ')';
      ctx.lineWidth = 2.6 * rg.alpha;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ice sparkles & granite collision sparks
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  RinkRenderer.prototype._drawCallouts = function (ctx, callouts) {
    for (var i = 0; i < callouts.length; i++) {
      var c = callouts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.alpha));
      ctx.font = '900 16px system-ui, sans-serif';
      var tw = ctx.measureText(c.text).width;

      ctx.fillStyle = 'rgba(7, 19, 34, 0.86)';
      roundRectPath(ctx, c.x - tw * 0.5 - 14, c.y - 15, tw + 28, 30, 15);
      ctx.fill();

      ctx.strokeStyle = c.color || '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, c.x, c.y + 0.5);
      ctx.restore();
    }
  };

  App.RinkRenderer = RinkRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
