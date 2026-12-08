:root,
body[data-theme="gray"],
body[data-theme="system"] {
  --bg-hud: rgba(232, 235, 240, 0.94);
  --bg-card: rgba(255, 255, 255, 0.80);
  --bg-btn: rgba(0, 0, 0, 0.08);
  --bg-btn-hover: rgba(0, 0, 0, 0.16);
  --bg-select: #dfe3ea;
  --border-color: rgba(0, 0, 0, 0.15);
  --text-main: #1e2229;
  --text-muted: #4b5563;
  --accent: #0066b8;
  --accent-text: #ffffff;
}

@media (prefers-color-scheme: dark) {
  body[data-theme="system"] {
    --bg-hud: rgba(24, 30, 44, 0.94);
    --bg-card: rgba(15, 23, 42, 0.88);
    --bg-btn: rgba(86, 156, 214, 0.14);
    --bg-btn-hover: rgba(86, 156, 214, 0.25);
    --bg-select: #1e293b;
    --border-color: rgba(86, 156, 214, 0.28);
    --text-main: #9cdcfe;
    --text-muted: #569cd6;
    --accent: #2563eb;
    --accent-text: #ffffff;
  }
}

body[data-theme="dark-blue"] {
  --bg-hud: rgba(20, 27, 45, 0.94);
  --bg-card: rgba(15, 23, 42, 0.90);
  --bg-btn: rgba(86, 156, 214, 0.15);
  --bg-btn-hover: rgba(86, 156, 214, 0.28);
  --bg-select: #172033;
  --border-color: rgba(86, 156, 214, 0.30);
  --text-main: #9cdcfe;
  --text-muted: #569cd6;
  --accent: #1d4ed8;
  --accent-text: #ffffff;
}

body[data-theme="black"] {
  --bg-hud: rgba(0, 0, 0, 0.95);
  --bg-card: rgba(8, 10, 14, 0.92);
  --bg-btn: rgba(79, 193, 255, 0.14);
  --bg-btn-hover: rgba(79, 193, 255, 0.26);
  --bg-select: #0a0d12;
  --border-color: rgba(79, 193, 255, 0.32);
  --text-main: #9cdcfe;
  --text-muted: #4fc1ff;
  --accent: #0078d4;
  --accent-text: #ffffff;
}

* {
  box-sizing: border-box;
  user-select: none;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: var(--bg-select);
  color: var(--text-main);
  overflow: hidden;
  transition: background 0.2s ease;
}

body.playing-video {
  background: transparent !important;
}

.hidden { display: none !important; }
.startup-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 115px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  pointer-events: none;
  z-index: 2;
}

.startup-banner img {
  max-width: 82%;
  max-height: 75%;
  border-radius: 14px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  object-fit: contain;
}

.drop-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 120, 212, 0.35);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  border: 3px dashed var(--text-muted);
}

.drop-box {
  background: var(--bg-hud);
  color: var(--text-main);
  border: 1px solid var(--border-color);
  padding: 25px 40px;
  border-radius: 12px;
  font-size: 18px;
  font-weight: bold;
}

.hud {
  position: fixed;
  left: 0;
  right: 0;
  background: var(--bg-hud);
  backdrop-filter: blur(10px);
  padding: 10px 16px;
  z-index: 10;
  transition: background 0.2s ease, color 0.2s ease;
}

.top-hud { top: 0; border-bottom: 1px solid var(--border-color); }
.bottom-hud { bottom: 0; border-top: 1px solid var(--border-color); }

.file-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.badge {
  background: var(--accent);
  color: var(--accent-text);
  font-weight: bold;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 4px;
  text-transform: uppercase;
}

.filename {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-main);
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.specs-grid { display: flex; gap: 12px; flex-wrap: wrap; }

.spec-box {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 6px 12px;
  min-width: 210px;
  flex: 1;
}

.spec-title {
  font-size: 11px;
  font-weight: bold;
  color: var(--text-muted);
  margin-bottom: 4px;
  letter-spacing: 0.5px;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin: 2px 0;
  color: var(--text-muted);
}

.spec-row strong { color: var(--text-main); }

.playlist-panel {
  position: fixed;
  top: 175px;
  right: 10px;
  bottom: 120px;
  width: 280px;
  background: var(--bg-hud);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  z-index: 15;
}
.playlist-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-color);
  font-size: 13px;
  font-weight: bold;
  color: var(--text-main);
}

#playlist-items {
  list-style: none;
  margin: 0;
  padding: 5px;
  overflow-y: auto;
  flex: 1;
}

#playlist-items li {
  padding: 5px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

#playlist-items li:hover { background: var(--bg-btn-hover); }
#playlist-items li.active {
  background: var(--accent);
  color: var(--accent-text);
  font-weight: bold;
}

.audio-card {
  position: fixed;
  top: 175px;
  left: 20px;
  right: 305px;
  bottom: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: var(--bg-hud);
  padding: 16px 24px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  z-index: 5;
  pointer-events: none;
}

.album-art-img {
  max-width: 240px;
  max-height: 240px;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  margin-bottom: 12px;
  object-fit: contain;
}

.music-icon { font-size: 42px; margin-bottom: 8px; }
.audio-card h2 { margin: 0 0 5px 0; font-size: 18px; color: var(--text-main); }
.audio-card p { margin: 0 0 6px 0; color: var(--text-muted); font-size: 14px; }
.album-label { font-size: 12px; color: var(--text-muted); font-weight: 600; }

.seek-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--text-main);
}

#seek-bar { flex: 1; cursor: pointer; accent-color: var(--accent); }

.buttons-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.left-btns, .track-btns, .right-btns { display: flex; align-items: center; gap: 6px; }

.btn {
  background: var(--bg-btn);
  border: 1px solid var(--border-color);
  color: var(--text-main);
  padding: 5px 10px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
}

.btn:hover { background: var(--bg-btn-hover); }
.btn.primary {
  background: var(--accent);
  color: var(--accent-text);
  border-color: transparent;
  font-weight: 600;
}
.btn.small { padding: 4px 8px; font-size: 11px; }

.track-select {
  background: var(--bg-select);
  color: var(--text-main);
  border: 1px solid var(--border-color);
  border-radius: 5px;
  padding: 5px 8px;
  font-size: 12px;
  max-width: 155px;
  cursor: pointer;
}

.track-select.compact { max-width: 130px; }

#vol-bar { width: 75px; cursor: pointer; accent-color: var(--accent); }

body.playing-video #player-wrapper,
body.playing-video main,
body.playing-video #video-area {
  background: transparent !important;
  background-color: transparent !important;
}

body.overlay-open {
  background: var(--bg-select) !important;
}
/* Automatsko skrivanje donje trake i kursora tijekom gledanja videa */
body.playing-video.idle-ui,
body.playing-video.idle-ui * {
  cursor: none !important;
}

body.playing-video.idle-ui #controls-hud {
  opacity: 0 !important;
  visibility: hidden !important;
  transform: translateY(100%) !important;
  pointer-events: none !important;
}

#controls-hud {
  transition: opacity 0.3s ease, transform 0.3s ease, visibility 0.3s ease;
}


