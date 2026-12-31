import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

interface GeneratedFile {
  relativePath: string;
  content: string;
}

function buildIndexHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GRANITE &amp; ICE — Championship Curling</title>
  <link rel="stylesheet" href="./style.css" />
</head>
<body>
  <div id="app" class="app-shell">
    <!-- Top Broadcast HUD -->
    <header class="hud-top" aria-label="Scoreboard and game status">
      <div id="card-red" class="team-card team-red">
        <div class="team-emblem">
          <span class="stone-pip pip-red"></span>
        </div>
        <div class="team-meta">
          <div class="team-title-row">
            <span id="name-red" class="team-name">TEAM RED</span>
            <span id="hammer-red" class="hammer-badge hidden" title="Hammer (Last Rock Advantage)">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14.7 3.3a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-2.3 2.3a1 1 0 0 1-1.4 0l-.8-.8-7.8 7.8a1.5 1.5 0 0 1-2.1 0l-1.4-1.4a1.5 1.5 0 0 1 0-2.1l7.8-7.8-.8-.8a1 1 0 0 1 0-1.4l2.8-1.8z"/></svg>
              <span>HAMMER</span>
            </span>
          </div>
          <div id="rack-red" class="stone-rack" aria-label="Red stones remaining"></div>
        </div>
        <div id="score-red" class="team-score">0</div>
      </div>

      <div class="match-center">
        <div class="brand-line">
          <span class="brand-mark">GRANITE &amp; ICE</span>
          <span id="mode-pill" class="mode-pill">VS AI · PRO</span>
        </div>
        <div class="end-status-row">
          <span id="end-label" class="end-badge">END 1 / 4</span>
          <span id="shot-indicator" class="shot-badge neutral">OPEN HOUSE</span>
        </div>
      </div>

      <div id="card-yellow" class="team-card team-yellow">
        <div id="score-yellow" class="team-score">0</div>
        <div class="team-meta align-right">
          <div class="team-title-row right">
            <span id="hammer-yellow" class="hammer-badge hidden" title="Hammer (Last Rock Advantage)">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14.7 3.3a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-2.3 2.3a1 1 0 0 1-1.4 0l-.8-.8-7.8 7.8a1.5 1.5 0 0 1-2.1 0l-1.4-1.4a1.5 1.5 0 0 1 0-2.1l7.8-7.8-.8-.8a1 1 0 0 1 0-1.4l2.8-1.8z"/></svg>
              <span>HAMMER</span>
            </span>
            <span id="name-yellow" class="team-name">AI GOLD</span>
          </div>
          <div id="rack-yellow" class="stone-rack right" aria-label="Yellow stones remaining"></div>
        </div>
        <div class="team-emblem">
          <span class="stone-pip pip-yellow"></span>
        </div>
      </div>

      <div class="hud-actions">
        <button id="btn-sound" class="icon-btn" type="button" title="Toggle Sound (M)" aria-label="Toggle Sound">
          <svg id="icon-sound-on" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.49 4.49 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
          <svg id="icon-sound-off" class="hidden" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>
        </button>
        <button id="btn-help" class="icon-btn" type="button" title="Rules &amp; Controls (H)" aria-label="Help">
          <span>?</span>
        </button>
        <button id="btn-pause" class="icon-btn" type="button" title="Pause Menu (P / Esc)" aria-label="Pause">
          <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>
        </button>
      </div>
    </header>

    <!-- Main Ice Rink Stage -->
    <main class="rink-stage">
      <div class="canvas-frame">
        <canvas id="rink-canvas" width="1400" height="680"></canvas>

        <!-- Turn / Phase Banner Floating Compactly -->
        <div id="turn-banner" class="turn-banner hidden">
          <span id="turn-dot" class="turn-dot"></span>
          <span id="turn-text">RED TO THROW</span>
        </div>

        <!-- Title Screen Overlay -->
        <section id="overlay-title" class="overlay-backdrop" role="dialog" aria-modal="true" aria-label="Start Game">
          <div class="modal-card title-card">
            <div class="title-eyebrow">OLYMPIC SHEET A · CHAMPIONSHIP EDITION</div>
            <h1 class="game-title">GRANITE <span class="amp">&amp;</span> ICE</h1>
            <p class="game-subtitle">Precision top-down curling with authentic curl physics, tactical sweeping, momentum collisions, and adaptive AI.</p>

            <div class="config-grid">
              <div class="config-group">
                <label class="config-label">Match Mode</label>
                <div class="segmented" data-setting="mode">
                  <button type="button" class="seg-btn active" data-value="ai">1P vs AI</button>
                  <button type="button" class="seg-btn" data-value="pvp">2P Local</button>
                </div>
              </div>

              <div class="config-group" id="ai-skill-group">
                <label class="config-label">AI Skill</label>
                <div class="segmented" data-setting="difficulty">
                  <button type="button" class="seg-btn" data-value="casual">Casual</button>
                  <button type="button" class="seg-btn active" data-value="pro">Club Pro</button>
                  <button type="button" class="seg-btn" data-value="olympic">Olympic</button>
                </div>
              </div>

              <div class="config-group">
                <label class="config-label">Ends</label>
                <div class="segmented" data-setting="ends">
                  <button type="button" class="seg-btn active" data-value="4">4 Ends</button>
                  <button type="button" class="seg-btn" data-value="6">6 Ends</button>
                  <button type="button" class="seg-btn" data-value="8">8 Ends</button>
                </div>
              </div>

              <div class="config-group">
                <label class="config-label">Stones / Team</label>
                <div class="segmented" data-setting="stonesPerTeam">
                  <button type="button" class="seg-btn" data-value="4">4 Rocks</button>
                  <button type="button" class="seg-btn active" data-value="6">6 Rocks</button>
                  <button type="button" class="seg-btn" data-value="8">8 Rocks</button>
                </div>
              </div>
            </div>

            <div class="title-actions">
              <button id="btn-start-match" class="primary-btn" type="button">Step Onto The Ice</button>
              <button id="btn-title-help" class="secondary-btn" type="button">How to Play</button>
            </div>
          </div>
        </section>

        <!-- End Summary Overlay -->
        <section id="overlay-end" class="overlay-backdrop hidden" role="dialog" aria-modal="true" aria-label="End Summary">
          <div class="modal-card summary-card">
            <div id="end-summary-eyebrow" class="title-eyebrow">END 1 COMPLETE</div>
            <h2 id="end-summary-headline" class="summary-headline">TEAM RED SCORES +2</h2>
            <p id="end-summary-hammer" class="summary-note">AI Gold receives the Hammer for End 2.</p>
            <div id="end-scoreboard-table" class="linescore-wrap"></div>
            <div class="modal-actions">
              <button id="btn-next-end" class="primary-btn" type="button">Begin End 2</button>
            </div>
          </div>
        </section>

        <!-- Match Complete Overlay -->
        <section id="overlay-match" class="overlay-backdrop hidden" role="dialog" aria-modal="true" aria-label="Match Result">
          <div class="modal-card summary-card">
            <div id="match-eyebrow" class="title-eyebrow">FINAL SCORE · CHAMPIONSHIP SHEET</div>
            <h2 id="match-headline" class="summary-headline">TEAM RED WINS!</h2>
            <p id="match-subline" class="summary-note">Final Score 6 – 4 across 4 Ends</p>
            <div id="match-scoreboard-table" class="linescore-wrap"></div>
            <div class="modal-actions">
              <button id="btn-rematch" class="primary-btn" type="button">Play Rematch</button>
              <button id="btn-back-title" class="secondary-btn" type="button">Match Setup</button>
            </div>
          </div>
        </section>

        <!-- Pause Overlay -->
        <section id="overlay-pause" class="overlay-backdrop hidden" role="dialog" aria-modal="true" aria-label="Paused">
          <div class="modal-card compact-card">
            <div class="title-eyebrow">MATCH PAUSED</div>
            <h2 class="summary-headline">Timeout on Ice</h2>
            <div id="pause-scoreboard-table" class="linescore-wrap"></div>
            <div class="stack-actions">
              <button id="btn-resume" class="primary-btn" type="button">Resume Match</button>
              <button id="btn-pause-help" class="secondary-btn" type="button">Rules &amp; Controls</button>
              <button id="btn-restart" class="secondary-btn" type="button">Restart Match</button>
              <button id="btn-quit-title" class="ghost-btn" type="button">Return to Title</button>
            </div>
          </div>
        </section>

        <!-- Help / Rules Overlay -->
        <section id="overlay-help" class="overlay-backdrop hidden" role="dialog" aria-modal="true" aria-label="How to Play">
          <div class="modal-card help-card">
            <div class="title-eyebrow">SKIP'S HANDBOOK</div>
            <h2 class="summary-headline">Controls &amp; Curling Rules</h2>
            <div class="help-columns">
              <div class="help-col">
                <h3>Controls</h3>
                <ul class="help-list">
                  <li><strong>Mouse Aim &amp; Throw:</strong> Move cursor across the ice to aim line &amp; weight. Click (or press, fine-tune, and release) to deliver.</li>
                  <li><strong>Keyboard Aim:</strong> <kbd>↑</kbd>/<kbd>↓</kbd> or <kbd>W</kbd>/<kbd>S</kbd> aim angle; <kbd>←</kbd>/<kbd>→</kbd> or <kbd>A</kbd>/<kbd>D</kbd> adjust weight; <kbd>Space</kbd>/<kbd>Enter</kbd> to throw.</li>
                  <li><strong>Curl Spin:</strong> <kbd>Q</kbd>/<kbd>E</kbd>, Right-Click, Mouse Wheel, or the bottom toggle switches <em>In-Turn (CW)</em> and <em>Out-Turn (CCW)</em>.</li>
                  <li><strong>Sweep Ice:</strong> Hold <kbd>Space</kbd> or <strong>Left Mouse</strong> while your stone glides past the near hog line. Sweeping cuts friction by 24% and straightens curl!</li>
                  <li><strong>Shortcuts:</strong> <kbd>P</kbd>/<kbd>Esc</kbd> Pause · <kbd>H</kbd> Help · <kbd>M</kbd> Mute Audio.</li>
                </ul>
              </div>
              <div class="help-col">
                <h3>Official Rules</h3>
                <ul class="help-list">
                  <li><strong>Scoring:</strong> After all stones in an end are thrown, only the team closest to the center <em>Button</em> scores — 1 point per stone inside/touching the 12-foot ring that is closer than the opponent's best stone.</li>
                  <li><strong>Hammer:</strong> The golden Hammer icon marks last-rock advantage. After a scoring end, the <em>other</em> team earns the Hammer. In a 0–0 Blank End, the Hammer is retained.</li>
                  <li><strong>Hog &amp; Back Lines:</strong> Thrown stones must fully clear the far red Hog Line (unless striking an in-play rock) and stay inside the sideboards and before the Back Line.</li>
                  <li><strong>Extra End:</strong> If tied after the final regulation end, sudden-death Extra Ends decide the winner!</li>
                </ul>
              </div>
            </div>
            <div class="modal-actions">
              <button id="btn-close-help" class="primary-btn" type="button">Got It</button>
            </div>
          </div>
        </section>
      </div>
    </main>

    <!-- Bottom Telemetry & Controls Bar -->
    <footer class="hud-bottom" aria-label="Delivery and sweeping controls">
      <div class="control-block power-block">
        <div class="meter-header">
          <span class="meter-label">DELIVERY WEIGHT</span>
          <span id="power-readout" class="meter-value">BUTTON · 46%</span>
        </div>
        <div class="meter-track power-track">
          <div id="power-fill" class="meter-fill power-fill" style="width: 46%"></div>
          <span class="tick" style="left: 26%" title="Guard"></span>
          <span class="tick major" style="left: 46%" title="Button"></span>
          <span class="tick" style="left: 74%" title="Takeout"></span>
        </div>
        <div class="meter-zones">
          <span>HOG</span>
          <span>GUARD</span>
          <span>BUTTON</span>
          <span>TAKEOUT</span>
        </div>
      </div>

      <div class="control-block curl-block">
        <span class="meter-label">CURL ROTATION</span>
        <button id="btn-curl-toggle" class="curl-toggle cw" type="button" title="Switch Curl (Q / E / Right-Click)">
          <span id="curl-icon" class="curl-icon">↻</span>
          <span id="curl-label">IN-TURN · CW</span>
        </button>
      </div>

      <div class="control-block sweep-block">
        <div class="meter-header">
          <span class="meter-label">BROOM SWEEP</span>
          <span id="sweep-readout" class="meter-value">READY</span>
        </div>
        <div class="meter-track sweep-track">
          <div id="sweep-fill" class="meter-fill sweep-fill" style="width: 100%"></div>
        </div>
      </div>

      <div class="control-block hints-block">
        <div id="dynamic-hint" class="hint-text">
          Aim on ice &amp; <strong>Click / Space</strong> to throw · <strong>Q/E</strong> Curl · Hold <strong>Space / Click</strong> to sweep
        </div>
      </div>
    </footer>
  </div>

  <script defer src="./config.js"></script>
  <script defer src="./audio.js"></script>
  <script defer src="./physics.js"></script>
  <script defer src="./ai.js"></script>
  <script defer src="./renderer.js"></script>
  <script defer src="./game.js"></script>
</body>
</html>
`;
}

function buildStyleCss(): string {
  return `:root {
  --bg-deep: #07111e;
  --bg-panel: rgba(12, 24, 41, 0.9);
  --bg-glass: rgba(10, 22, 38, 0.84);
  --border-subtle: rgba(148, 197, 238, 0.18);
  --border-bright: rgba(173, 221, 255, 0.36);
  --text-main: #f0f6fc;
  --text-muted: #93adc7;
  --ice-cyan: #57c7ff;
  --red-main: #e63946;
  --red-glow: rgba(230, 57, 70, 0.45);
  --yellow-main: #f5b700;
  --yellow-glow: rgba(245, 183, 0, 0.42);
  --hammer-gold: #ffd166;
  --font-sans: 'Inter', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: radial-gradient(circle at 50% 25%, #12263f 0%, #07111e 72%, #040a12 100%);
  color: var(--text-main);
  font-family: var(--font-sans);
  user-select: none;
  -webkit-font-smoothing: antialiased;
}

.hidden {
  display: none !important;
}

.app-shell {
  width: 100vw;
  height: 100vh;
  display: grid;
  grid-template-rows: 62px 1fr 62px;
  gap: 8px;
  padding: 8px 14px;
}

/* ---------- TOP HUD ---------- */
.hud-top {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto;
  align-items: center;
  gap: 12px;
  background: linear-gradient(180deg, rgba(16, 33, 56, 0.92), rgba(9, 20, 35, 0.92));
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 6px 12px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.team-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 10px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.03);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.team-card.team-yellow {
  justify-content: flex-end;
}

.team-card.active-turn.team-red {
  border-color: rgba(230, 57, 70, 0.72);
  background: linear-gradient(90deg, rgba(230, 57, 70, 0.16), rgba(230, 57, 70, 0.04));
  box-shadow: 0 0 18px var(--red-glow);
}

.team-card.active-turn.team-yellow {
  border-color: rgba(245, 183, 0, 0.72);
  background: linear-gradient(270deg, rgba(245, 183, 0, 0.16), rgba(245, 183, 0, 0.04));
  box-shadow: 0 0 18px var(--yellow-glow);
}

.team-emblem {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  flex-shrink: 0;
}

.stone-pip {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: block;
  box-shadow: inset 0 2px 3px rgba(255, 255, 255, 0.4), 0 1px 4px rgba(0, 0, 0, 0.5);
}

.pip-red {
  background: radial-gradient(circle at 35% 30%, #ff6b76, #d62231 65%, #8c121e 100%);
}

.pip-yellow {
  background: radial-gradient(circle at 35% 30%, #ffe67a, #f5b700 65%, #a87400 100%);
}

.team-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.team-meta.align-right {
  align-items: flex-end;
}

.team-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.team-title-row.right {
  justify-content: flex-end;
}

.team-name {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #e9f2fa;
  white-space: nowrap;
}

.hammer-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #1c1300;
  background: linear-gradient(135deg, #ffe28a, #f5b700);
  box-shadow: 0 0 10px rgba(255, 209, 102, 0.45);
}

.stone-rack {
  display: flex;
  align-items: center;
  gap: 4px;
}

.stone-rack.right {
  justify-content: flex-end;
}

.rack-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.25);
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.rack-dot.red {
  background: radial-gradient(circle at 35% 30%, #ff7a84, #d62231);
}

.rack-dot.yellow {
  background: radial-gradient(circle at 35% 30%, #ffea8a, #f5b700);
}

.rack-dot.spent {
  opacity: 0.18;
  transform: scale(0.78);
  background: #5b6d82;
}

.team-score {
  font-family: var(--font-mono);
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
  min-width: 34px;
  text-align: center;
  color: #ffffff;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

.match-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 0 14px;
}

.brand-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-mark {
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.16em;
  background: linear-gradient(90deg, #e5f5ff, #8cd5ff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.mode-pill {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 7px;
  border-radius: 6px;
  color: #b7d7f4;
  background: rgba(87, 199, 255, 0.12);
  border: 1px solid rgba(87, 199, 255, 0.25);
}

.end-status-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.end-badge {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.shot-badge {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid transparent;
}

.shot-badge.neutral {
  background: rgba(147, 173, 199, 0.12);
  color: #b7cbe0;
  border-color: rgba(147, 173, 199, 0.22);
}

.shot-badge.red {
  background: rgba(230, 57, 70, 0.22);
  color: #ff9ca4;
  border-color: rgba(230, 57, 70, 0.55);
}

.shot-badge.yellow {
  background: rgba(245, 183, 0, 0.22);
  color: #ffe285;
  border-color: rgba(245, 183, 0, 0.55);
}

.hud-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid var(--border-subtle);
  background: rgba(255, 255, 255, 0.05);
  color: #d7e8f8;
  font-size: 15px;
  font-weight: 800;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
}

.icon-btn:hover {
  background: rgba(87, 199, 255, 0.18);
  border-color: var(--border-bright);
  color: #ffffff;
}

.icon-btn:active {
  transform: scale(0.95);
}

/* ---------- RINK STAGE ---------- */
.rink-stage {
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.canvas-frame {
  position: relative;
  width: 100%;
  height: 100%;
  max-width: calc((100vh - 152px) * (1400 / 680));
  max-height: calc((100vw - 28px) * (680 / 1400));
  aspect-ratio: 1400 / 680;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(154, 208, 248, 0.24);
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  background: #0d2137;
}

#rink-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: crosshair;
}

.turn-banner {
  position: absolute;
  top: 12px;
  left: 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(8, 19, 34, 0.84);
  border: 1px solid rgba(180, 224, 255, 0.25);
  backdrop-filter: blur(8px);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.09em;
  color: #eff7ff;
  pointer-events: none;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}

.turn-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.turn-dot.red {
  background: #ff4d5a;
  box-shadow: 0 0 8px #ff4d5a;
}

.turn-dot.yellow {
  background: #ffc82e;
  box-shadow: 0 0 8px #ffc82e;
}

/* ---------- OVERLAYS / MODALS ---------- */
.overlay-backdrop {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: radial-gradient(circle at 68% 50%, rgba(7, 17, 30, 0.42), rgba(5, 12, 22, 0.76) 70%);
  backdrop-filter: blur(4px);
  z-index: 20;
}

#overlay-title {
  justify-content: flex-start;
  padding-left: 44px;
  background: linear-gradient(90deg, rgba(5, 14, 26, 0.86) 0%, rgba(7, 18, 33, 0.62) 52%, rgba(7, 18, 33, 0.14) 100%);
  backdrop-filter: blur(2px);
}

.modal-card {
  background: linear-gradient(160deg, rgba(15, 31, 52, 0.94), rgba(8, 18, 32, 0.96));
  border: 1px solid rgba(164, 214, 255, 0.28);
  border-radius: 18px;
  padding: 24px 28px;
  box-shadow: 0 26px 64px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  max-width: 100%;
  max-height: 94%;
  overflow-y: auto;
}

.title-card {
  width: 470px;
}

.summary-card {
  width: 540px;
  text-align: center;
}

.compact-card {
  width: 420px;
  text-align: center;
}

.help-card {
  width: 760px;
}

.title-eyebrow {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: var(--ice-cyan);
  margin-bottom: 6px;
}

.game-title {
  font-size: 38px;
  font-weight: 900;
  letter-spacing: 0.06em;
  line-height: 1.05;
  color: #ffffff;
  margin-bottom: 8px;
}

.game-title .amp {
  color: var(--hammer-gold);
}

.game-subtitle {
  font-size: 13px;
  line-height: 1.5;
  color: #b5cbe0;
  margin-bottom: 18px;
}

.config-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
}

.config-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.config-group.disabled {
  opacity: 0.42;
  pointer-events: none;
}

.config-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.segmented {
  display: flex;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(4, 10, 18, 0.55);
  border: 1px solid rgba(148, 197, 238, 0.15);
}

.seg-btn {
  flex: 1;
  border: 0;
  border-radius: 7px;
  padding: 6px 6px;
  background: transparent;
  color: #9fb7d0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.seg-btn:hover {
  color: #ffffff;
}

.seg-btn.active {
  background: linear-gradient(135deg, #2779bd, #1a5490);
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(26, 84, 144, 0.45);
}

.title-actions,
.modal-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
}

.title-actions {
  justify-content: flex-start;
  margin-top: 0;
}

.stack-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
}

.primary-btn,
.secondary-btn,
.ghost-btn {
  border-radius: 10px;
  padding: 10px 20px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.16s ease, background 0.16s ease;
}

.primary-btn {
  border: 1px solid rgba(144, 224, 255, 0.45);
  background: linear-gradient(135deg, #1d8cf8, #0f5ec4);
  color: #ffffff;
  box-shadow: 0 8px 22px rgba(20, 118, 224, 0.4);
}

.primary-btn:hover {
  background: linear-gradient(135deg, #329bff, #166bd8);
  box-shadow: 0 10px 26px rgba(32, 134, 240, 0.55);
}

.secondary-btn {
  border: 1px solid rgba(164, 214, 255, 0.25);
  background: rgba(255, 255, 255, 0.06);
  color: #e0effc;
}

.secondary-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}

.ghost-btn {
  border: 1px solid transparent;
  background: transparent;
  color: #96b0cb;
}

.ghost-btn:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.06);
}

.primary-btn:active,
.secondary-btn:active,
.ghost-btn:active {
  transform: scale(0.98);
}

.summary-headline {
  font-size: 26px;
  font-weight: 900;
  letter-spacing: 0.03em;
  color: #ffffff;
  margin-bottom: 6px;
}

.summary-note {
  font-size: 13px;
  color: #b7cee3;
  margin-bottom: 14px;
}

/* Line Scoreboard Table */
.linescore-wrap {
  margin: 10px 0 4px;
  overflow-x: auto;
}

.linescore {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-mono);
  font-size: 12px;
  background: rgba(4, 10, 18, 0.55);
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(148, 197, 238, 0.18);
}

.linescore th,
.linescore td {
  padding: 7px 8px;
  text-align: center;
  border-bottom: 1px solid rgba(148, 197, 238, 0.12);
}

.linescore th {
  color: #88a8c7;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  background: rgba(255, 255, 255, 0.03);
}

.linescore td.team-col {
  text-align: left;
  font-family: var(--font-sans);
  font-weight: 800;
  font-size: 11px;
  letter-spacing: 0.05em;
  padding-left: 12px;
  white-space: nowrap;
}

.linescore td.total-col {
  font-weight: 900;
  color: #ffffff;
  background: rgba(87, 199, 255, 0.1);
}

.linescore .tag-red {
  color: #ff7a84;
}

.linescore .tag-yellow {
  color: #ffd866;
}

.help-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 12px;
  text-align: left;
}

.help-col h3 {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ice-cyan);
  margin-bottom: 8px;
}

.help-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.48;
  color: #cde0f2;
}

.help-list kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #ffffff;
}

/* ---------- BOTTOM TELEMETRY BAR ---------- */
.hud-bottom {
  display: grid;
  grid-template-columns: 1.35fr auto 0.9fr 1.25fr;
  align-items: center;
  gap: 14px;
  background: linear-gradient(180deg, rgba(14, 29, 49, 0.92), rgba(8, 18, 32, 0.95));
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 7px 14px;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.control-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.meter-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.meter-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: var(--text-muted);
}

.meter-value {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  color: #e6f3ff;
}

.meter-track {
  position: relative;
  height: 11px;
  border-radius: 999px;
  background: rgba(4, 11, 20, 0.78);
  border: 1px solid rgba(148, 197, 238, 0.2);
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.06s linear;
}

.power-fill {
  background: linear-gradient(90deg, #38bdf8 0%, #22c55e 46%, #f59e0b 75%, #ef4444 100%);
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.45);
}

.sweep-fill {
  background: linear-gradient(90deg, #0ea5e9, #67e8f9);
  box-shadow: 0 0 10px rgba(103, 232, 249, 0.5);
}

.sweep-fill.sweeping {
  background: linear-gradient(90deg, #38bdf8, #e0f9ff);
  box-shadow: 0 0 14px rgba(125, 236, 255, 0.9);
}

.tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.35);
}

.tick.major {
  width: 2px;
  background: rgba(255, 255, 255, 0.85);
}

.meter-zones {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #7794b0;
}

.curl-block {
  align-items: center;
}

.curl-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px;
  border-radius: 9px;
  border: 1px solid rgba(125, 206, 255, 0.34);
  background: rgba(29, 140, 248, 0.14);
  color: #e8f6ff;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
  white-space: nowrap;
}

.curl-toggle:hover {
  background: rgba(29, 140, 248, 0.28);
  border-color: rgba(125, 206, 255, 0.65);
}

.curl-toggle.ccw {
  background: rgba(168, 85, 247, 0.16);
  border-color: rgba(196, 152, 255, 0.38);
}

.curl-icon {
  font-size: 15px;
  line-height: 1;
}

.hints-block {
  align-items: flex-end;
  justify-content: center;
}

.hint-text {
  font-size: 11.5px;
  color: #9fb8d1;
  text-align: right;
  line-height: 1.35;
}

.hint-text strong {
  color: #eaf5ff;
}

@media (max-width: 1020px) {
  .hud-bottom {
    grid-template-columns: 1.2fr auto 0.9fr;
  }
  .hints-block {
    display: none;
  }
  .help-columns {
    grid-template-columns: 1fr;
  }
}
`;
}

function buildConfigJs(): string {
  return `(function (global) {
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
`;
}

function buildAudioJs(): string {
  return `(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  function SoundEngine() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;
    this.noiseBuffer = null;

    // Continuous glide & sweep nodes
    this.slideGain = null;
    this.slideFilter = null;
    this.sweepGain = null;
    this.sweepFilter = null;
    this.sweepLfo = null;
  }

  SoundEngine.prototype.unlock = function () {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.initialized = true;
      this._createNoiseBuffer();
      this._setupLoops();
    } catch (e) {
      this.initialized = false;
    }
  };

  SoundEngine.prototype._createNoiseBuffer = function () {
    var sr = this.ctx.sampleRate;
    var length = sr * 2;
    var buf = this.ctx.createBuffer(1, length, sr);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      // Soft pink-ish granite rumble base
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.4 + white * 0.18;
    }
    this.noiseBuffer = buf;
  };

  SoundEngine.prototype._setupLoops = function () {
    if (!this.ctx || !this.noiseBuffer) return;

    // Granite slide rumble loop
    var slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;

    this.slideFilter = this.ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass';
    this.slideFilter.frequency.value = 180;
    this.slideFilter.Q.value = 1.4;

    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;

    slideSrc.connect(this.slideFilter);
    this.slideFilter.connect(this.slideGain);
    this.slideGain.connect(this.ctx.destination);
    slideSrc.start();

    // Sweeping broom brisk brush loop
    var sweepSrc = this.ctx.createBufferSource();
    sweepSrc.buffer = this.noiseBuffer;
    sweepSrc.loop = true;

    this.sweepFilter = this.ctx.createBiquadFilter();
    this.sweepFilter.type = 'bandpass';
    this.sweepFilter.frequency.value = 2100;
    this.sweepFilter.Q.value = 2.2;

    this.sweepGain = this.ctx.createGain();
    this.sweepGain.gain.value = 0;

    sweepSrc.connect(this.sweepFilter);
    this.sweepFilter.connect(this.sweepGain);
    this.sweepGain.connect(this.ctx.destination);
    sweepSrc.start();
  };

  SoundEngine.prototype.setMuted = function (mute) {
    this.muted = !!mute;
    if (this.muted && this.ctx) {
      var now = this.ctx.currentTime;
      if (this.slideGain) this.slideGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.sweepGain) this.sweepGain.gain.setTargetAtTime(0, now, 0.03);
    }
  };

  SoundEngine.prototype.toggleMute = function () {
    this.setMuted(!this.muted);
    return this.muted;
  };

  SoundEngine.prototype.updateContinuous = function (maxSpeed, sweepIntensity, timeSec) {
    if (!this.ctx || !this.slideGain || !this.sweepGain) return;
    var now = this.ctx.currentTime;
    if (this.muted || this.ctx.state !== 'running') {
      this.slideGain.gain.setTargetAtTime(0, now, 0.04);
      this.sweepGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    var speedNorm = Math.max(0, Math.min(1, maxSpeed / 620));
    var targetSlide = maxSpeed > 8 ? 0.015 + speedNorm * 0.14 : 0;
    this.slideGain.gain.setTargetAtTime(targetSlide, now, 0.05);
    this.slideFilter.frequency.setTargetAtTime(115 + speedNorm * 240, now, 0.06);

    if (sweepIntensity > 0.05 && maxSpeed > 12) {
      var pulse = 0.55 + 0.45 * Math.abs(Math.sin(timeSec * 24));
      this.sweepGain.gain.setTargetAtTime(sweepIntensity * pulse * 0.13, now, 0.02);
      this.sweepFilter.frequency.setTargetAtTime(1750 + pulse * 950, now, 0.02);
    } else {
      this.sweepGain.gain.setTargetAtTime(0, now, 0.04);
    }
  };

  SoundEngine.prototype.playRelease = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.13);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  };

  SoundEngine.prototype.playClack = function (intensity) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var v = Math.max(0.12, Math.min(1.0, intensity));

    // Sharp granite resonant transient (dual high-Q triangle/sine)
    var freqs = [880 + Math.random() * 90, 1740 + Math.random() * 140, 410];
    var amps = [0.24 * v, 0.16 * v, 0.18 * v];
    var decays = [0.065, 0.04, 0.09];

    for (var i = 0; i < freqs.length; i++) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = i === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, now + decays[i]);
      g.gain.setValueAtTime(amps[i], now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + decays[i]);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + decays[i] + 0.01);
    }

    // Brief stone-impact click noise burst
    if (this.noiseBuffer) {
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 1400;
      var ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.22 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.5, 0.04);
    }
  };

  SoundEngine.prototype.playOut = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  };

  SoundEngine.prototype.playClick = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  };

  SoundEngine.prototype.playScoreChime = function (points) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var notes = points > 0 ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23];
    var count = points > 0 ? Math.min(notes.length, Math.max(2, points + 1)) : 2;
    for (var i = 0; i < count; i++) {
      var t = now + i * 0.095;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    }
  };

  SoundEngine.prototype.playVictoryFanfare = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.11;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  };

  App.SoundEngine = SoundEngine;
})(typeof window !== 'undefined' ? window : globalThis);
`;
}

function buildPhysicsJs(): string {
  return `(function (global) {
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
`;
}

function buildAiJs(): string {
  return `(function (global) {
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
`;
}

function buildRendererJs(): string {
  return `(function (global) {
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
`;
}

function buildGameJs(): string {
  return `(function (global) {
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
`;
}

function generate(): void {
  const rootDir = resolve(process.cwd());
  const gameDir = join(rootDir, 'game');
  const screenshotsDir = join(rootDir, 'screenshots');

  mkdirSync(gameDir, { recursive: true });
  mkdirSync(screenshotsDir, { recursive: true });

  const files: GeneratedFile[] = [
    { relativePath: 'index.html', content: buildIndexHtml() },
    { relativePath: 'style.css', content: buildStyleCss() },
    { relativePath: 'config.js', content: buildConfigJs() },
    { relativePath: 'audio.js', content: buildAudioJs() },
    { relativePath: 'physics.js', content: buildPhysicsJs() },
    { relativePath: 'ai.js', content: buildAiJs() },
    { relativePath: 'renderer.js', content: buildRendererJs() },
    { relativePath: 'game.js', content: buildGameJs() }
  ];

  for (const file of files) {
    const targetPath = join(gameDir, file.relativePath);
    writeFileSync(targetPath, file.content, 'utf8');
    console.log(`[curling] wrote game/${file.relativePath} (${file.content.length} bytes)`);
  }

  console.log('[curling] ensured empty directory screenshots/');
  console.log('[curling] build complete! Open game/index.html in any desktop browser.');
  handoffToMakefun(rootDir, gameDir, screenshotsDir);
}

const MAKEFUN_DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
};

function handoffToMakefun(rootDir: string, gameDir: string, screenshotsDir: string): void {
  const hasExplicitOutputDir = process.env.MAKEFUN_OUTPUT_DIR !== undefined;
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

  try {
    mkdirSync(outputDir, { recursive: true });
    if (outputDir !== rootDir) {
      const outGameDir = join(outputDir, 'game');
      const outScreenshotsDir = join(outputDir, 'screenshots');
      rmSync(outGameDir, { recursive: true, force: true });
      rmSync(outScreenshotsDir, { recursive: true, force: true });
      cpSync(gameDir, outGameDir, { recursive: true });
      cpSync(screenshotsDir, outScreenshotsDir, { recursive: true });
    }

    const dossierBytes = buildDossier(outputDir, MAKEFUN_DOSSIER_CAPS);
    const dossierPath = join(outputDir, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes);
    console.log(`[curling] wrote make.fun handoff to ${outputDir} (dossier.json: ${dossierBytes.byteLength} bytes)`);
  } catch (err) {
    if (hasExplicitOutputDir) {
      throw err;
    }
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`[curling] skipped make.fun handoff/dossier for ${outputDir}: ${reason}`);
  }
}

generate();
