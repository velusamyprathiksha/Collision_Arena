import test from 'node:test';
import assert from 'node:assert/strict';

import { LevelManager } from '../js/core/LevelManager.js';
import { CollisionDetector } from '../js/physics/CollisionDetector.js';
import { ScoreManager } from '../js/gameplay/ScoreManager.js';
import { ScoringZone } from '../js/gameplay/ScoringZone.js';
import { Target } from '../js/gameplay/Target.js';
import { loadProgress, recordLevelCompletion, resetCampaignProgress } from '../js/utils/storage.js';

test('All 4 levels load with valid configurations and zero initial overlaps', () => {
  const lm = new LevelManager();
  const expectedTargetCounts = { 1: 2, 2: 3, 3: 4, 4: 5 };

  for (const levelId of [1, 2, 3, 4]) {
    const cfg = lm.loadLevel(levelId);
    assert.equal(cfg.id, levelId);
    assert.equal(lm.targets.length, expectedTargetCounts[levelId]);
    assert.equal(lm.zones.length, expectedTargetCounts[levelId]);

    const { bounds } = cfg;
    const obstacles = lm.obstacleManager.getObstacles();

    // Player inside bounds and clear of obstacles
    assert.ok(lm.player.x - lm.player.radius >= bounds.x);
    assert.ok(lm.player.x + lm.player.radius <= bounds.x + bounds.width);
    for (const obs of obstacles) {
      assert.equal(CollisionDetector.circleToRect(lm.player, obs), null, `Player overlaps ${obs.id} on L${levelId}`);
    }

    // Targets inside bounds, paired to valid zones, clear of obstacles and player
    for (const target of lm.targets) {
      assert.ok(lm.zones.some((z) => z.id === target.assignedZoneId), `Missing zone for T${target.id} on L${levelId}`);
      assert.equal(CollisionDetector.circleToCircle(lm.player, target), null, `Player overlaps T${target.id} on L${levelId}`);
      for (const obs of obstacles) {
        assert.equal(CollisionDetector.circleToRect(target, obs), null, `T${target.id} overlaps ${obs.id} on L${levelId}`);
      }
    }
  }
});

test('Level 3 and Level 4 contain active moving and shifting obstacles', () => {
  const lm = new LevelManager();

  for (const levelId of [3, 4]) {
    lm.loadLevel(levelId);
    const obstacles = lm.obstacleManager.getObstacles();
    const movers = obstacles.filter((o) => o.kind === 'moving');
    const shifters = obstacles.filter((o) => o.kind === 'shifting');

    assert.ok(movers.length >= 2, `Level ${levelId} should have moving obstacles`);
    assert.ok(shifters.length >= 2, `Level ${levelId} should have shifting geometry`);

    const initialPos = movers.map((m) => ({ x: m.x, y: m.y }));
    const initialSize = shifters.map((s) => ({ x: s.x, y: s.y, w: s.width, h: s.height }));

    lm.obstacleManager.update(0.75);

    movers.forEach((m, i) => {
      const moved = m.x !== initialPos[i].x || m.y !== initialPos[i].y;
      assert.ok(moved, `Moving obstacle ${m.id} should displace over time`);
    });

    shifters.forEach((s, i) => {
      const changed =
        s.x !== initialSize[i].x ||
        s.y !== initialSize[i].y ||
        s.width !== initialSize[i].w ||
        s.height !== initialSize[i].h;
      assert.ok(changed, `Shifting obstacle ${s.id} should morph over time`);
    });
  }
});

test('ScoringZone enforces zone ID matching and controlled capture speed', () => {
  const zone = new ScoringZone({ id: 1, x: 500, y: 300, radius: 34, captureSpeedLimit: 180, settleDuration: 0.1 });
  const wrongTarget = new Target({ id: 2, x: 500, y: 300, assignedZoneId: 2 });
  assert.equal(zone.evaluate([wrongTarget], 0.15), null);
  assert.equal(wrongTarget.inWrongZone, true);

  const fastTarget = new Target({ id: 1, x: 500, y: 300, assignedZoneId: 1 });
  fastTarget.vx = 250;
  assert.equal(zone.evaluate([fastTarget], 0.15), null, 'High-speed overshoot should not lock immediately');

  fastTarget.vx = 40;
  const capture = zone.evaluate([fastTarget], 0.15);
  assert.ok(capture, 'Controlled matching target should capture');
  assert.equal(capture.target.completed, true);
  assert.ok(capture.accuracy > 0.9);
});

test('ScoreManager prevents duplicate target completion points and validates Level 4 requirement', () => {
  const sm = new ScoreManager();
  sm.reset(5, 4, 3750);

  const first = sm.awardTarget(1, 1.0);
  assert.equal(first.awarded, true);
  assert.equal(first.pointsAdded, 400);

  const duplicate = sm.awardTarget(1, 1.0);
  assert.equal(duplicate.awarded, false);
  assert.equal(duplicate.pointsAdded, 0);
  assert.equal(sm.getTotalScore(), 400);

  // Score remaining 4 targets with low accuracy and 0s remaining (400 + 4*280 + 2000 = 3520 < 3750)
  sm.awardTarget(2, 0.2);
  sm.awardTarget(3, 0.2);
  sm.awardTarget(4, 0.2);
  sm.awardTarget(5, 0.2);

  const lowResult = sm.finalizeLevel(0);
  assert.equal(lowResult.meetsRequirement, false);

  const smWin = new ScoreManager();
  smWin.reset(5, 4, 3750);
  for (let id = 1; id <= 5; id += 1) smWin.awardTarget(id, 0.85);
  const passResult = smWin.finalizeLevel(40);
  assert.equal(passResult.meetsRequirement, true);
  assert.ok(passResult.totalScore >= 3750);
});

test('Storage records level completion, high scores, and progressive unlocking', () => {
  resetCampaignProgress();
  let state = loadProgress();
  assert.equal(state.unlockedLevel, 1);

  const res1 = recordLevelCompletion(1, 1850, 120);
  assert.equal(res1.isNewHighScore, true);
  assert.equal(res1.state.unlockedLevel, 2);
  assert.equal(res1.state.completedLevels[1], true);

  const res2 = recordLevelCompletion(1, 1400, 90);
  assert.equal(res2.isNewHighScore, false);
  assert.equal(res2.state.highScores[1], 1850);

  resetCampaignProgress();
  state = loadProgress();
  assert.equal(state.unlockedLevel, 1);
  assert.equal(state.highScores[1], 0);
});
