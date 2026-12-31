(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  function scoreBoard(stones, aiTeam, hasHammer, stonesLeftAfter) {
    var C = App.CONFIG;
    var oppTeam = aiTeam === 'red' ? 'yellow' : 'red';
    var evalRes = App.Physics.evaluateHouse(stones);
    var score = 0;

    if (evalRes.scoringTeam === aiTeam) {
      score += evalRes.points * 115;
    } else if (evalRes.scoringTeam === oppTeam) {
      score -= evalRes.points * 125;
    }

    // Proximity bonuses inside house & smart guard value
    for (var i = 0; i < stones.length; i++) {
      var s = stones[i];
      if (!s.inPlay || s.removing) continue;
      var dist = Math.hypot(s.x - C.TEE_X, s.y - C.CENTER_Y);
      var sign = s.team === aiTeam ? 1 : -1;

      if (dist <= C.HOUSE_R12 + C.STONE_R) {
        var prox = Math.max(0, 1 - dist / (C.HOUSE_R12 + C.STONE_R));
        score += sign * (22 + prox * prox * 62);
      } else if (
        s.x > C.FAR_HOG_X + 25 &&
        s.x < C.TEE_X - C.HOUSE_R12 + 30 &&
        Math.abs(s.y - C.CENTER_Y) < 90
      ) {
        // Guard zone value: great if we hold shot or early in end
        var guardVal = evalRes.scoringTeam === aiTeam ? 24 : 9;
        if (stonesLeftAfter <= 1) guardVal *= 0.2;
        score += sign * guardVal;
      }
    }

    // Prefer keeping shot rock on final stone of the end
    if (stonesLeftAfter === 0 && hasHammer && evalRes.scoringTeam === aiTeam) {
      score += 45;
    }

    return score;
  }

  function aimForPointWithCurl(targetX, targetY, curlDir, power) {
    var C = App.CONFIG;
    // Approximate lateral curl compensation to generate strong candidate seeds
    var dx = Math.max(200, targetX - C.HACK_X);
    var estCurl = curlDir * (52 - Math.min(36, Math.max(0, (power - 0.36) * 65)));
    var aimY = targetY - estCurl;
    var angle = Math.atan2(aimY - C.CENTER_Y, dx);
    return Math.max(-C.MAX_AIM_ANGLE, Math.min(C.MAX_AIM_ANGLE, angle));
  }

  function chooseShot(stones, aiTeam, difficultyKey, hasHammer, stonesLeftForAi) {
    var C = App.CONFIG;
    var diff = C.DIFFICULTIES[difficultyKey] || C.DIFFICULTIES.pro;
    var oppTeam = aiTeam === 'red' ? 'yellow' : 'red';
    var houseNow = App.Physics.evaluateHouse(stones);
    var candidates = [];

    // 1. Draws to button and 4-foot ring (both curls)
    var drawTargets = [
      { x: C.TEE_X, y: C.CENTER_Y, p: 0.46 },
      { x: C.TEE_X - 24, y: C.CENTER_Y, p: 0.442 },
      { x: C.TEE_X - 18, y: C.CENTER_Y - 38, p: 0.452 },
      { x: C.TEE_X - 18, y: C.CENTER_Y + 38, p: 0.452 },
      { x: C.TEE_X + 28, y: C.CENTER_Y, p: 0.482 }
    ];
    for (var d = 0; d < drawTargets.length; d++) {
      var dt = drawTargets[d];
      for (var cIdx = 0; cIdx < 2; cIdx++) {
        var cd = cIdx === 0 ? 1 : -1;
        candidates.push({
          type: 'draw',
          angle: aimForPointWithCurl(dt.x, dt.y, cd, dt.p),
          power: dt.p,
          curlDir: cd
        });
      }
    }

    // 2. Center & corner guards when early or protecting a lead
    if (stonesLeftForAi > 1) {
      var guardTargets = [
        { x: 878, y: C.CENTER_Y, p: 0.27 },
        { x: 895, y: C.CENTER_Y - 58, p: 0.29 },
        { x: 895, y: C.CENTER_Y + 58, p: 0.29 }
      ];
      for (var g = 0; g < guardTargets.length; g++) {
        var gt = guardTargets[g];
        var gCurl = gt.y <= C.CENTER_Y ? 1 : -1;
        candidates.push({
          type: 'guard',
          angle: aimForPointWithCurl(gt.x, gt.y, gCurl, gt.p),
          power: gt.p,
          curlDir: gCurl
        });
      }
    }

    // 3. Takeouts & hit-and-sticks on opponent's dangerous stones
    var oppRocks = [];
    for (var i = 0; i < stones.length; i++) {
      var st = stones[i];
      if (!st.inPlay || st.removing || st.team !== oppTeam) continue;
      var distTee = Math.hypot(st.x - C.TEE_X, st.y - C.CENTER_Y);
      if (distTee <= C.HOUSE_R12 + C.STONE_R + 45) {
        oppRocks.push({ stone: st, dist: distTee });
      }
    }
    oppRocks.sort(function (a, b) {
      return a.dist - b.dist;
    });

    var maxTargets = Math.min(3, oppRocks.length);
    for (var t = 0; t < maxTargets; t++) {
      var targetStone = oppRocks[t].stone;
      var powers = [0.76, 0.9];
      for (var pIdx = 0; pIdx < powers.length; pIdx++) {
        var pw = powers[pIdx];
        for (var tc = 0; tc < 2; tc++) {
          var tCurl = tc === 0 ? 1 : -1;
          var baseAng = aimForPointWithCurl(targetStone.x, targetStone.y, tCurl, pw);
          candidates.push({ type: 'takeout', angle: baseAng, power: pw, curlDir: tCurl });
          candidates.push({ type: 'takeout', angle: baseAng + 0.008, power: pw, curlDir: tCurl });
          candidates.push({ type: 'takeout', angle: baseAng - 0.008, power: pw, curlDir: tCurl });
        }
      }
    }

    // Evaluate all candidates using true physics rollout
    var best = null;
    var bestVal = -1e9;
    var stonesLeftAfter = Math.max(0, stonesLeftForAi - 1);

    for (var k = 0; k < candidates.length; k++) {
      var cand = candidates[k];
      var outcome = App.Physics.simulateShotOutcome(
        stones,
        aiTeam,
        cand.angle,
        cand.power,
        cand.curlDir,
        null
      );
      var val = scoreBoard(outcome.stones, aiTeam, hasHammer, stonesLeftAfter);
      // Slight tie-breaker preferring clean in-play shots
      if (outcome.thrown.inPlay && !outcome.thrown.removing) val += 4;
      if (houseNow.scoringTeam === oppTeam && cand.type === 'takeout') val += 5;

      if (val > bestVal) {
        bestVal = val;
        best = cand;
      }
    }

    if (!best) {
      best = { type: 'draw', angle: -0.04, power: 0.46, curlDir: 1 };
    }

    // Add realistic human-like execution jitter scaled by AI difficulty
    var finalAngle =
      best.angle + (Math.random() * 2 - 1) * diff.angleNoise;
    var finalPower =
      best.power + (Math.random() * 2 - 1) * diff.powerNoise;

    finalAngle = Math.max(-C.MAX_AIM_ANGLE, Math.min(C.MAX_AIM_ANGLE, finalAngle));
    finalPower = Math.max(0.18, Math.min(0.98, finalPower));

    // Decide whether AI should sweep if its noisy shot came up short
    var shouldSweep = false;
    if (best.type === 'draw' && finalPower < best.power - 0.006 && Math.random() < diff.sweepSkill) {
      shouldSweep = true;
    }

    return {
      type: best.type,
      angle: finalAngle,
      power: finalPower,
      curlDir: best.curlDir,
      shouldSweep: shouldSweep,
      sweepStartX: 540,
      sweepEndX: 1040
    };
  }

  App.AI = {
    chooseShot: chooseShot
  };
})(typeof window !== 'undefined' ? window : globalThis);
