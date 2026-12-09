# Development log

## 2026-12-10 · First desktop edition

Built the focus studio and an independent, draggable Electron widget. Both use the same session engine and local workspace. The widget opens without taking keyboard focus when a session begins. It can be hidden while the session keeps running.

Focus credit ends at the planned check-in even if the laptop sleeps. A break returns to a paused session so that time away is never counted automatically. The seven-day chart uses completed sessions and assigns each to its local finish date.

Verified the native topmost window flag and exercised start, pause from the widget, timed break, resume, reflection, reload, journal search and activity totals on Windows x64. The demo images show a real session with fictional text.
