(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  var nextStoneId = 1;

  function createStone(team, x, y, vx, vy, curlDir) {
    return {
      id: nextStoneId++,
      team: team,
      x: x,
      y: y,
      vx: vx || 0,
      vy: vy || 0,
      angle: 0,
      omega: (curlDir || 1) * 1.4,
      curlDir: curlDir || 1, // +1 CW (curls downward +y), -1 CCW (curls upward -y)
      inPlay: true,
      removing: false,
      outReason: '',
      fadeAlpha: 1,
      hitAnother: false,
      isThrown: false,
      seed: Math.random() * 1000
    };
  }

  function cloneStones(stones) {
    var out = [];
    for (var i = 0; i < stones.length; i++) {
      var s = stones[i];
      out.push({
        id: s.id,
        team: s.team,
        x: s.x,
        y: s.y,
        vx: s.vx,
        vy: s.vy,
        angle: s.angle,
        omega: s.omega,
        curlDir: s.curlDir,
        inPlay: s.inPlay,
        removing: s.removing,
        outReason: s.outReason,
        fadeAlpha: s.fadeAlpha,
        hitAnother: s.hitAnother,
        isThrown: s.isThrown,
        seed: s.seed
      });
    }
    return out;
  }

  function stepPhysics(stones, dt, sweepStoneId, sweepPower) {
    var C = App.CONFIG;
    var substeps = C.SUBSTEPS;
    var subDt = dt / substeps;
    var collisions = [];
    var removed = [];

    for (var step = 0; step < substeps; step++) {
      // 1. Integrate motion, friction & curl
      for (var i = 0; i < stones.length; i++) {
        var s = stones[i];
        if (!s.inPlay) continue;
        if (s.removing) {
          s.x += s.vx * subDt * 0.45;
          s.y += s.vy * subDt * 0.45;
          continue;
        }

        var speed = Math.hypot(s.vx, s.vy);
        if (speed > C.STOP_SPEED) {
          var ux = s.vx / speed;
          var uy = s.vy / speed;

          var sweepingThis =
            s.id === sweepStoneId &&
            sweepPower > 0.01 &&
            s.x > C.NEAR_HOG_X &&
            speed > C.SWEEP_MIN_SPEED;

          var sw = sweepingThis ? Math.max(0, Math.min(1, sweepPower)) : 0;

          // Authentic curling friction: slightly stronger bite right before stopping
          var bite = 1 + C.LOW_SPEED_BITE / (1 + speed / C.LOW_SPEED_REF);
          var decel = C.BASE_DECEL * bite * (1 - C.SWEEP_FRICTION_CUT * sw);
          var newSpeed = Math.max(0, speed - decel * subDt);

          // Lateral curl perpendicular to travel direction (CW curls +y, CCW curls -y)
          var nx = -uy;
          var ny = ux;
          var curlProfile = 0.25 + 0.75 * Math.exp(-speed / C.CURL_SPEED_REF);
          var fadeIn = Math.min(1, speed / 22);
          var curlAccel =
            s.curlDir *
            C.CURL_STRENGTH *
            curlProfile *
            fadeIn *
            (1 - C.SWEEP_CURL_CUT * sw);

          s.vx = ux * newSpeed + nx * curlAccel * subDt;
          s.vy = uy * newSpeed + ny * curlAccel * subDt;

          s.x += s.vx * subDt;
          s.y += s.vy * subDt;

          var spinRate = s.curlDir * (1.05 + speed * 0.0042);
          s.angle += spinRate * subDt;
          s.omega = spinRate;
        } else {
          s.vx = 0;
          s.vy = 0;
          s.omega = 0;
        }
      }

      // 2. Circle-circle stone collisions with momentum & tangential transfer
      var minDist = C.STONE_R * 2;
      for (var a = 0; a < stones.length; a++) {
        var sa = stones[a];
        if (!sa.inPlay || sa.removing) continue;
        for (var b = a + 1; b < stones.length; b++) {
          var sb = stones[b];
          if (!sb.inPlay || sb.removing) continue;

          var dx = sb.x - sa.x;
          var dy = sb.y - sa.y;
          var distSq = dx * dx + dy * dy;
          if (distSq >= minDist * minDist || distSq < 0.00001) continue;

          var dist = Math.sqrt(distSq);
          var nxCol = dx / dist;
          var nyCol = dy / dist;

          // Separate overlap equally
          var overlap = minDist - dist;
          sa.x -= nxCol * overlap * 0.505;
          sa.y -= nyCol * overlap * 0.505;
          sb.x += nxCol * overlap * 0.505;
          sb.y += nyCol * overlap * 0.505;

          // Relative velocity along normal
          var rvx = sb.vx - sa.vx;
          var rvy = sb.vy - sa.vy;
          var velAlongNormal = rvx * nxCol + rvy * nyCol;
          if (velAlongNormal >= 0) continue;

          var j = (-(1 + C.RESTITUTION) * velAlongNormal) * 0.5;
          var impX = j * nxCol;
          var impY = j * nyCol;

          sa.vx -= impX;
          sa.vy -= impY;
          sb.vx += impX;
          sb.vy += impY;

          // Tangential friction transfer for realistic roll and spin nudge
          var tx = -nyCol;
          var ty = nxCol;
          var velTang = rvx * tx + rvy * ty;
          var jt = -velTang * C.TANGENTIAL_FRICTION * 0.5;
          sa.vx -= jt * tx;
          sa.vy -= jt * ty;
          sb.vx += jt * tx;
          sb.vy += jt * ty;

          sa.hitAnother = true;
          sb.hitAnother = true;

          // Slight spin response on angled hits
          if (Math.abs(velTang) > 25) {
            sb.curlDir = velTang >= 0 ? 1 : -1;
          }

          var impactSpeed = Math.abs(velAlongNormal);
          if (impactSpeed > 18) {
            collisions.push({
              x: (sa.x + sb.x) * 0.5,
              y: (sa.y + sb.y) * 0.5,
              intensity: Math.min(1, impactSpeed / 460),
              speed: impactSpeed
            });
          }
        }
      }

      // 3. Out-of-bounds checks (sideboards & back line)
      for (var k = 0; k < stones.length; k++) {
        var sk = stones[k];
        if (!sk.inPlay || sk.removing) continue;

        if (sk.y - C.STONE_R <= C.ICE_TOP || sk.y + C.STONE_R >= C.ICE_BOTTOM) {
          sk.removing = true;
          sk.outReason = 'SIDEBOARD';
          removed.push({ stone: sk, reason: 'SIDEBOARD' });
        } else if (sk.x - C.STONE_R > C.BACK_X) {
          sk.removing = true;
          sk.outReason = 'BACK LINE';
          removed.push({ stone: sk, reason: 'BACK LINE' });
        }
      }
    }

    // Fade out removing stones smoothly
    for (var m = 0; m < stones.length; m++) {
      var sm = stones[m];
      if (sm.inPlay && sm.removing) {
        sm.fadeAlpha -= dt * 2.2;
        if (sm.fadeAlpha <= 0) {
          sm.fadeAlpha = 0;
          sm.inPlay = false;
          sm.vx = 0;
          sm.vy = 0;
        }
      }
    }

    return { collisions: collisions, removed: removed };
  }

  function anyStoneMoving(stones) {
    for (var i = 0; i < stones.length; i++) {
      var s = stones[i];
      if (!s.inPlay) continue;
      if (s.removing && s.fadeAlpha > 0) return true;
      if (Math.hypot(s.vx, s.vy) > App.CONFIG.STOP_SPEED) return true;
    }
    return false;
  }

  function checkHogLineViolation(stone) {
    if (!stone || !stone.inPlay || stone.removing) return false;
    // Must completely clear far hog line unless it struck a stone already in play
    if (stone.hitAnother) return false;
    return stone.x - App.CONFIG.STONE_R < App.CONFIG.FAR_HOG_X;
  }

  function evaluateHouse(stones) {
    var C = App.CONFIG;
    var maxHouseDist = C.HOUSE_R12 + C.STONE_R;
    var inHouse = [];

    for (var i = 0; i < stones.length; i++) {
      var s = stones[i];
      if (!s.inPlay || s.removing) continue;
      var d = Math.hypot(s.x - C.TEE_X, s.y - C.CENTER_Y);
      if (d <= maxHouseDist) {
        inHouse.push({ stone: s, dist: d, team: s.team });
      }
    }

    inHouse.sort(function (a, b) {
      return a.dist - b.dist;
    });

    if (inHouse.length === 0) {
      return {
        scoringTeam: null,
        points: 0,
        scoringStones: [],
        allInHouse: [],
        closestOpponentDist: null
      };
    }

    var leaderTeam = inHouse[0].team;
    var scoringStones = [];
    var closestOpponentDist = null;

    for (var j = 0; j < inHouse.length; j++) {
      if (inHouse[j].team === leaderTeam) {
        scoringStones.push(inHouse[j]);
      } else {
        closestOpponentDist = inHouse[j].dist;
        break;
      }
    }

    return {
      scoringTeam: leaderTeam,
      points: scoringStones.length,
      scoringStones: scoringStones,
      allInHouse: inHouse,
      closestOpponentDist: closestOpponentDist
    };
  }

  // Simulate trajectory preview for aiming line (ghost stone only, stops on first obstacle or rest)
  function simulatePreview(existingStones, angle, power, curlDir) {
    var C = App.CONFIG;
    var speed = App.powerToSpeed(power);
    var ghost = createStone('red', C.HACK_X, C.CENTER_Y, Math.cos(angle) * speed, Math.sin(angle) * speed, curlDir);
    ghost.isThrown = true;
    var points = [{ x: ghost.x, y: ghost.y }];
    var hitTarget = null;
    var dt = 1 / 60;
    var minDist = C.STONE_R * 2;

    for (var frame = 0; frame < 360; frame++) {
      var res = stepPhysics([ghost], dt, -1, 0);
      if (frame % 2 === 0) {
        points.push({ x: ghost.x, y: ghost.y });
      }
      // Check contact against current stones on ice
      for (var i = 0; i < existingStones.length; i++) {
        var es = existingStones[i];
        if (!es.inPlay || es.removing) continue;
        var d = Math.hypot(ghost.x - es.x, ghost.y - es.y);
        if (d <= minDist) {
          hitTarget = { x: ghost.x, y: ghost.y, target: es };
          points.push({ x: ghost.x, y: ghost.y });
          return { points: points, endX: ghost.x, endY: ghost.y, hitTarget: hitTarget, outOfPlay: false };
        }
      }
      if (!ghost.inPlay || ghost.removing) {
        return { points: points, endX: ghost.x, endY: ghost.y, hitTarget: null, outOfPlay: true };
      }
      if (Math.hypot(ghost.vx, ghost.vy) <= C.STOP_SPEED) {
        points.push({ x: ghost.x, y: ghost.y });
        break;
      }
    }

    return {
      points: points,
      endX: ghost.x,
      endY: ghost.y,
      hitTarget: null,
      outOfPlay: ghost.x - C.STONE_R < C.FAR_HOG_X
    };
  }

  // Headless full simulation for AI shot evaluation
  function simulateShotOutcome(existingStones, team, angle, power, curlDir, sweepProfile) {
    var C = App.CONFIG;
    var simStones = cloneStones(existingStones);
    var speed = App.powerToSpeed(power);
    var thrown = createStone(team, C.HACK_X, C.CENTER_Y, Math.cos(angle) * speed, Math.sin(angle) * speed, curlDir);
    thrown.isThrown = true;
    simStones.push(thrown);

    var dt = 1 / 50;
    var sweepEnergy = 1.0;

    for (var frame = 0; frame < 420; frame++) {
      var sw = 0;
      if (sweepProfile && sweepEnergy > 0 && thrown.inPlay && !thrown.removing && thrown.x > C.NEAR_HOG_X) {
        if (thrown.x >= sweepProfile.startX && thrown.x <= sweepProfile.endX) {
          sw = sweepProfile.intensity;
          sweepEnergy -= C.SWEEP_DRAIN_PER_SEC * dt * sw;
        }
      }
      stepPhysics(simStones, dt, thrown.id, sw);
      if (!anyStoneMoving(simStones)) break;
    }

    if (checkHogLineViolation(thrown)) {
      thrown.inPlay = false;
    }

    return { stones: simStones, thrown: thrown };
  }

  App.Physics = {
    createStone: createStone,
    cloneStones: cloneStones,
    stepPhysics: stepPhysics,
    anyStoneMoving: anyStoneMoving,
    checkHogLineViolation: checkHogLineViolation,
    evaluateHouse: evaluateHouse,
    simulatePreview: simulatePreview,
    simulateShotOutcome: simulateShotOutcome
  };
})(typeof window !== 'undefined' ? window : globalThis);
