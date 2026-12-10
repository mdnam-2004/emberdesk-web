# Development log

## 2026-12-10 · First desktop edition

Built the focus studio and an independent, draggable Electron widget. Both use the same session engine and local workspace. The widget opens without taking keyboard focus when a session begins. It can be hidden while the session keeps running.

Focus credit ends at the planned check-in even if the laptop sleeps. A break returns to a paused session so that time away is never counted automatically. The seven-day chart uses completed sessions and assigns each to its local finish date.

Verified the native topmost window flag and exercised start, pause from the widget, timed break, resume, reflection, reload, journal search and activity totals on Windows x64. The demo images show a real session with fictional text.

## 2026-12-10 · Study routines and adaptive widget

Added English and Vietnamese selection, editable per-subject timer sequences, two locally synthesized chimes, and a resizable Windows widget. Running routines snapshot their steps so later edits preserve the current session. Break minutes are excluded from the journal total. Existing workspaces keep their promises, notes and history.

On Windows, exercised a three-step subject, language switching in both windows, automatic deadlines, audio oscillator scheduling and mute, saving a reflection, and reopening the saved routine. Checked the full widget, the intermediate view and the 100 × 48 timer-only window.

## 2026-12-10 · Weekly review and widget-only mode

Saved subject identifiers and per-day focus totals let reports handle routine edits and sessions that cross midnight. A plain-text report omits individual promises and notes. Personal sound clips are stored separately and loaded on demand. The timer stops scheduling UI refreshes while idle or paused; the studio caches its landscape at a capped pixel density.

In one automated Windows x64 packaged run, Electron app metrics summed private bytes across all Emberdesk processes. The median of three samples after a short settling period was 328 MiB for the studio plus widget, 316 MiB after minimizing the studio and 262 MiB in widget-only mode. The last mode released one renderer (six processes to five). This comparison used a fresh profile and one running session. Values vary with hardware, drivers and workload.

Tested the packaged flow for manual subject assignment, switching weeks, exporting the actual report, selecting independent sounds, reloading and playing an imported WAV, and returning from widget-only mode with a paused session intact.

## 2026-12-10 · Native focus tools and portable release

Added a registered Windows recall shortcut, click-through timer, taskbar countdown and status overlays. In an isolated Windows session the shortcut restored the widget after the OS click-through flag was enabled. Verified taskbar API calls and exercised the return prompt with simulated Windows idle readings. The idle review deducts only recorded focus intersections, including when a pause falls inside the away period. Paper study can be kept.

Tested parked thoughts, early-finish reasons, Unicode tags and weekly exports. Project time is divided across tags. Streaks use local completion dates and preserve unknown outcomes in older records. Replaced the ZIP distribution with an electron-builder portable x64 executable.
