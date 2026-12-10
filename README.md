# Emberdesk

Keep one promise in the corner of your screen. Emberdesk is a local-first focus studio for people who get pulled away from work and want an easy way back. A small floating window keeps your own words visible while you study, code or draw.

![Emberdesk running a focus session with a sunset landscape and a note for the next session](docs/images/studio.png)

## Try it

**[Download Emberdesk for Windows x64](https://github.com/mdnam-2004/emberdesk-web/releases/latest)**. Download and run the single portable EXE from the latest release. Windows may show a SmartScreen prompt because the executable is unsigned. Workspace data stays in the current Windows user profile between upgrades.

**[Open the web studio](https://mdnam-2004.github.io/emberdesk-web/)** to try the timer and journal in a browser. The floating desktop widget requires the Windows app. The web and desktop versions each keep their own workspace.

1. Choose a focus length and click **Set a promise**. Describe a finish line you can recognize, such as “Draw the last frame of my short film.”
2. Start the session. On Windows, the widget opens in the bottom-right corner. Drag its header, pause from the widget, or click the arrow to return to the studio. Minimize the studio to keep only the widget visible.
3. At check-in, resume, take a five-minute break, or finish. After a break, resume when you are ready.
4. Leave one sentence for your next session. It stays on the desk after you close and reopen the app.

![Floating widget with promise, countdown and pause control](docs/images/widget.png)

## Find your way back

- **Recall your promise** with **Ctrl+Alt+E** anywhere in Windows. The widget appears and briefly lights up. Click **◇** in the full widget to turn it into a click-through timer. The same shortcut restores its controls. If another app owns the shortcut, the studio reports the conflict and keeps ghost mode disabled.
- **Read the taskbar** for remaining time and a status dot. Green means focus, blue means break, gray means paused and amber marks a check-in or finished routine.
- **Review time away** when you return after at least four minutes without Windows input. Keep the time if you were studying on paper, or subtract just the overlap with credited focus. Breaks and pauses remain excluded. The prompt can be answered later in the studio.
- **Park a thought** with **＋** on the widget or the studio input. Read the list at the next break, check-in or after finishing. Saved thoughts remain in the session journal.
- **Close deliberately.** An early finish needs a reason, or a personal explanation of at least five words. Finishing on time and choosing “Finished early” both count toward completion streaks.
- **Tag a promise or routine** with `#thesis` or `#english`. Activity shows focus time by project and the longest run of completion days in the selected week for each subject or tag. Multi-tag time is split evenly. Older journal entries keep their original completion status as unknown.
- **Take the week with you.** Copy Markdown for a journal or download a CSV with session-level time, outcomes and reflections. These detailed exports include your written notes. The original text summary remains available for sharing just durations.

The desktop app checks the public GitHub Releases API once per launch when online. A newer stable version adds a link to the studio header. Opening the link takes you to the official release page. Downloading and launching the new EXE is manual.

## Study by subject

Choose **English** or **Tiếng Việt** at the top of the studio. Under **Study routines**, create a subject and arrange focus or break steps of 1–240 minutes each. Reorder the steps with the arrows. Select the subject to preview and start its sequence. The studio and widget show the current step, and each timer advances automatically. At the end, save a reflection to add the session to your journal. Editing a subject applies to future sessions.

Drag the edge or corner of the Windows widget to resize it. The full view adds a daily encouragement. Smaller sizes hide the quote and title, down to a timer-only view. Enlarge it again to recover the controls. Rising and falling chimes mark starts and finishes. Preview or mute them under **Session sounds**. The web edition needs an open tab for timely sound and some browsers throttle background tabs.

## What stays on your desk

- **Focus sessions** with 10, 25, 45 or 60 minute intervals. Time spent paused or on a break stays out of your focus total.
- **A movable, always-on-top widget** with a synchronized countdown. Hide it with × and reopen it using **Float widget**.
- **A next-self note**, editable at any time. Finishing a session with a reflection also updates this note.
- **A searchable journal** and JSON export of completed sessions.
- **Seven days of activity** grouped by the local date each session finished.
- **Offline use.** The Windows app runs locally. The web edition caches its interface after the first successful online visit.

No account is required. Workspace data lives in the local app or browser profile. Clearing that profile removes the workspace. Journal exports contain your promises and reflections in plain text. Closing the desktop studio exits the widget too. The timer reconciles elapsed time at the next launch. A single promise stops at check-in. A subject routine advances through its scheduled deadlines, counting scheduled focus time until its final step. Desktop notifications depend on Windows notification settings.

## Run from source

Use Node.js 24.12 or newer and npm. Development and desktop packaging were tested on Windows x64 with Node.js 26.13.1 and Electron 45.7.0.

```sh
npm ci
npm test
npm start
```

Run `npm run package` on Windows to produce a single portable Windows x64 EXE in `dist/` using electron-builder. For the browser edition, serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000`. The first screen shows **Focus studio** and **Set a promise**.

## Inside

| Source | Role |
| --- | --- |
| `desktop/` | Electron window lifecycle, isolated preload bridge and Windows icon |
| `engine.js` | Focus, pause, break, check-in and finish transitions |
| `app.js` | Studio and widget views, serialized local updates, journal and activity |
| `landscape.js` | Original procedural landscape rendered on Canvas |
| `sw.js` | Offline web assets |
| `tests/` | Timer reconciliation, focus accounting and handoff regression tests |

The studio and widget share a local origin. Actions acquire a Web Lock, read the latest saved state and commit a transition. Storage events refresh the other window. Timers use deadlines so minimizing a window does not accumulate interval drift.

See the [development log](docs/dev-log.md) for implementation decisions. To report a bug, open a GitHub issue with the app version, operating system, steps and expected result. Use a fictional promise in screenshots.

**Author:** MDNam – PTIT · [MIT license](LICENSE). The downloadable desktop runtime includes its third-party license notices.
![Minimal timer-only widget](docs/images/timer-only.png)

## Review your week

Open **Activity** for a Monday–Sunday breakdown of saved focus time by subject. Move between weeks or download a plain-text summary to share. The report includes subject names and durations only. New sessions split at local midnight and exclude pauses and breaks. Older entries use their finish date. Use the subject selector in **Session journal** to label older entries or independent promises. Renaming a routine keeps its totals together.

Choose separate **Start sound** and **Finish sound** presets, or import one local audio file per cue (up to 5 MB). Imported clips stay in IndexedDB on this device. Each playback lasts up to three seconds. The built-in classic cue is the fallback if a chosen clip cannot play.

On Windows, click **Widget only** to release the studio renderer while keeping the timer and cues active. Click the widget arrow to restore the studio. Resizing the widget larger reveals the arrow if you are in the timer-only layout. For memory measurements see the [development log](docs/dev-log.md).
