# Promo images

Twenty ready-to-post Studyboard images in the brand style: navy, blue, highlighter yellow and the paper grid; Lexend and Atkinson Hyperlegible; the real app icon and the companions Packy, Mochi, Hoot and Inky. `all-promo.png` shows them all on one sheet.

| # | File | Size | Use |
|---|---|---|---|
| 1 | `01-hero.png` | 1080×1350 | Main intro post: "Your whole semester on one board." |
| 2 | `02-quick-add.png` | 1080×1350 | Quick add with a repeat ("math homework every monday") |
| 3 | `03-do-this-next.png` | 1080×1350 | Today's Plan's Do This Next card, Hoot says "This one first." |
| 4 | `04-exam-prep-planner.png` | 1080×1350 | Exam Prep Planner's spaced sessions before an exam |
| 5 | `05-crunch-forecast.png` | 1080×1350 | Crunch Forecast across a term, midterms and finals |
| 6 | `06-study-heatmap.png` | 1080×1350 | Study Heatmap, "Rest days don't break your run." |
| 7 | `07-focus-sprout.png` | 1080×1350 | Focus Sprout's five stages over a 25-minute focus |
| 8 | `08-focus-garden.png` | 1080×1350 | Focus Garden shelf in course colours |
| 9 | `09-time-cushion.png` | 1080×1350 | Time Cushion's three states |
| 10 | `10-wrap-up-today.png` | 1080×1920 story | Wrap Up Today: Tomorrow / Pick a Day / Let It Go |
| 11 | `11-works-offline.png` | 1080×1350 | Night camping scene: "No Wi-Fi. Still planned." |
| 12 | `12-meet-the-study-buddies.png` | 1920×1080 | Companion introduction, for YouTube, X, LinkedIn or the website |
| 13 | `13-match-game.png` | 1080×1350 | Match game, mid-round |
| 14 | `14-new-term.png` | 1080×1920 story | Back to school (August/September and January) |
| 15 | `15-exam-mode.png` | 1080×1920 story | Exam Mode card, for midterm and finals season |
| 16 | `16-winter-break.png` | 1080×1350 | Seasonal: winter theme companions (a Style Shop theme, so don't call it free) |
| 17 | `17-syllabus-import.png` | 1080×1350 | Syllabus PDF turning into dated, weighted tasks |
| 18 | `18-school-sync.png` | 1080×1350 | Canvas, Brightspace and Blackboard sync (names in text only, no logos) |
| 19 | `19-header-banner.png` | 1500×500 | Profile header for X, LinkedIn or a newsletter |
| 20 | `20-end-card.png` | 1080×1350 | Call to action: free, no account needed |

Everything shown is a free feature (README.md) except the winter theme. Course names, dates, times and numbers on the images (a run of study days, "6 of 8 topics", "0:18.4") are made-up examples, not user stats.

## Changing or adding one

The scenes live in `_build/promo.html` (one entry in `S` per image; sizes `feed`, `story`, `wide` and `header`). The companions and their styles come from `../merch/_build/comp`. Render everything, or only some with `D`:

```
node marketing/promo/_build/render.js
D=3,15 node marketing/promo/_build/render.js
```

Rendering only some images leaves `all-promo.png` as it was.
