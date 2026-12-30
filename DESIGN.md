# How this site is designed

Read this before you design anything. `AGENTS.md` says how to build; this says what it should look like and why, so that pages made by people who never meet still look like one person's work. Where it gives one answer, use it, even if yours is as good. Spend your invention on the last section instead.

The worked example is `/bench/` in the test site: `site/src/pages/bench.astro` and `site/src/islands/bench-paint.tsx`. Copy how it is put together, not its subject.

## The character

A sharp, dry, well-drawn textbook for adults, with orange ink. Ink on paper first, orange second, other colours only when they mean something. Things are drawn big and flat. Facts are said in short sentences. It never shows off and it is never bland.

## An interactive page

Anything with inputs, play, a game or a graph to fiddle with goes on `layouts/Bench.astro`, and its island draws `<Bench>` from `ui/bench`. Every one has the same parts in the same places:

| Part | Where | What goes in it |
| --- | --- | --- |
| Title and dek | top | A plain title. One line that says what to do and what you'll see. |
| **Answer** | first thing under the heavy rule, left | `<Answer>`: a sentence that starts with its key figure in the orange block. |
| **Figure** | under the answer | The drawing, or a drawing and its chart side by side (`pair`). No box round it. |
| **Bar** | right under the figure | `<Playback>` if it runs through time. If not, `<BenchBar>`: main button first. |
| **Rail** | right; below on tablets and phones | `<BenchGroup>`s: settings first, then the reader's record (words found, games played, last try). |
| **Notes** | under everything | Two or three `<BenchNote>`s. The last is "How rough this is" if any figure is a guess. |

- **The answer answers the title.** Read them one after the other: "Can you walk to the island?" "47 min to spare. You get there and back with dry feet."
- **The answer never moves and never changes form.** It is there before the reader does anything, while it runs and when it is over. Only its words change. Its figure is the one thing the page is about: "14 min", "5am", "2 in 3", "12 points". A verdict on the reader goes in the same sentence ("5.7 sheep apart. You got the ending right"). No second result elsewhere, no tick or cross icon beside it, no coloured panel.
- **Open on a worked example, never on an empty one.** Start with sensible settings, a real answer and the drawing part-way through. No empty charts, no "nothing yet", no dash where a figure will be, no greyed-out main button. If the opening shows a result that nobody made, the answer's quiet line says "This is an example."
- **Unless the page keeps a secret.** A guess, a puzzle or a game with a twist opens at the first move: everything drawn full size and ready to press, and the answer says what is at stake without giving it away ("3 doors, and one hides a car"). The answer's figure is something true from the start.
- **One orange button on the page, always there,** first in the bar, for the page's main act ("Pour", "Walk it", "Shake", "I see lightning"). Its name stays the same from one press to the next. Playing something back is that button when it is the main act, and the small play button at the end of the bar when it isn't. Everything else is a default or ghost button. If the thing to press is in the drawing (a door, a die), the drawing makes that plain and the bar repeats it, small and grey, beside the button.
- **At most two pictures at the top:** one drawing and one chart of the same thing, sharing an axis if they can. A third goes in the notes or goes away.
- **One suggestion, in the answer's `action`:** a button that changes a setting to something worth seeing ("Put the lid on").
- **The rail holds five controls at most.** Plain sliders with their value at the right, toggles for two to four short choices, a select for more. No hint text under a control unless it can't be used without one.
- **No rail for the sake of it.** With one setting or none, put it in the bar and let the figure have the whole width. A page whose subject is a big scene, a board or a map should look like that. This is where pages may differ most from each other, so take it when the subject offers it.
- **Fill the space or give it back.** Choose the drawing's `ratio` so that the picture touches the top and both sides of its box. If the rail is short, the figure isn't: no holes beside the figure, between the answer and the figure, or under the rail.

### Playing

Use `usePlayback` and `<Playback>`: button, the value now, the track, speed. Normal speed runs the whole thing in 6 to 12 seconds. It doesn't start by itself. Speeds, if any, are ½×, 1× and 4×. Dragging the track pauses it. Changing a setting keeps the place and keeps the answer up to date. Reduced motion goes straight to the end. The answer isn't read aloud while it plays (`live={!playing}`).

Things move the way they would: they speed up and slow down (`--ease-in-out`), they don't bounce, fade in or slide from the side. Move the thing itself, not a panel. A change of state takes `--duration-base`; an object crossing the drawing takes as long as it needs.

### Small screens

`<Bench>` folds itself: the answer stays at the top of a phone while the settings are used, and a phone held sideways has the figure on the left. Your part: work out every position from the size of the box, never scale a finished picture down, and draw differently for a small one: fewer ticks, shorter labels, bigger and fewer people. `<Drawing>` hands you its width and height in pixels; a chart in the figure takes its height from `var(--bench-h)`. On a phone a drawing and its chart stack; if both don't fit one screen, the drawing leads. Digits and people that carry meaning are never under 11px and 14px tall.

## Drawing

Every interactive page has a drawing of its subject, and the drawing does work: it holds the state or the figures. A page about sheep has sheep in it. If it is only a chart, draw on the chart.

- **Use `<Drawing>`, `<Cut>` and `<Person>` from `ui/drawing`,** and the seven inks: `solid`, `object`, `yours`, `behind`, `fine`, `line`, `tint`. Don't write your own fills and stroke widths. Never a series colour or a status colour on a thing.
- **Flat, side on, standing on a ground line** (`data-ink="line"`) that runs the full width of the figure. From above is fine for a map or a board; its edge is then the heavy line. No perspective, no shading, no gradients, no frame, no sky colour behind everything.
- **Two weights of line:** heavy round the outside of an object, fine for detail inside it. Nothing between.
- **Simple solid shapes with one or two true details:** the handle and the thermometer, not the glaze. Corners are square or properly round.
- **One texture,** `<Cut>`: a patch on the lower right of each main object, none on anything small. It is gouges in one look and dots in the other, so never draw your own hatching.
- **People are `<Person>`,** always. The reader, or the one being followed, wears the orange coat, and is big enough to find at a glance. Don't merge them with furniture: they stand in front of it, with an edge of paper round them.
- **Pale areas** (sea, sky at the horizon, "asleep") use `tint` with a `--color-tint-N`. Two tints in one drawing at most.
- **Nothing runs through words.** Text in a drawing or a chart has a halo (`<Drawing>` text has it; in a chart use `data-halo`), and sits clear of markers and edges.

## Colour

- **Orange means yours, now.** The main button, the answer's figure, and in the figure the one thing the reader moves, picked or follows. Not "bad", not a category, not decoration, not every door. If three things are orange, two are wrong.
- **In a chart the reader's line is series 1** (orange) with the heavier stroke. What it is compared with is ink: solid if it runs alongside, dashed if it is a reference. Only when three or more things compare do series 2 to 8 come in.
- **Dashed means one thing:** a line to compare with, such as the last try, the average or a threshold. What hasn't happened yet isn't dashed: it is the same line, thinned (`--color-chart-context`), or not drawn.
- **Kinds of time or place** (asleep, at work, sea, land) are tints with ink words on them, never the full chart colours. The plain or usual one is paper.
- **Red and green** are for figures that went down or up. A bad result is said in words.
- Selected is ink with paper words, in controls and in tables. Orange isn't used for selected rows, tabs or toggles.

## Rules, boxes and space

- One heavy rule opens the work, full width, under the title. `<Bench>` draws it. Heavy rules aren't used again below it.
- Rail groups have a thin ink line under their name; notes have one above. Rows of a table or a list of facts have pale hairlines.
- Boxes are only for things you can press or type into. Not round figures, charts, notes or results.
- Rows of facts: words on the left, bold figure on the right (`Facts`).

## Charts

Title above, small and bold; unit in the subtitle ("°C, over the first hour"); a direct label at the end of each line, no legend if there are three lines or fewer. Four to six gridlines, no line up the side. A "now" line is a fine ink line with a dot on the curve. A threshold is dashed ink with its name at the right end. Areas under a curve only for things that fill up.

## Words

- Titles are plain and a little curious: "Can you walk to the island?" Sentence case, no colon.
- Second person, present tense, short: "You get there, but not back."
- Say what a thing does, not what it is called. A technical word is allowed once, with its meaning beside it.
- **Times** are `clock()`: 8:52am, 6pm, noon. **Lengths of time** are `duration()`: 45 s, 1 min 15 s, 14 min, 1 h 10 min. Never "3.4 min", never "08:52". Odds are "2 in 3"; rates are whole percents.
- Don't invent a source. Say that a figure is rough, once, in the last note and in the footer (`about`).

## Where to be inventive

The frame above is fixed so that this can be free: what you choose to draw, how it moves, the moment something surprising happens, and the exact words. Before you build, finish this sentence: "People will show this to someone because …". If the honest end is "it is tidy", find a better idea for the drawing. The tea steams less as it cools. The goat looks at you. The last bell comes home. One such thing on a page, done properly, and it has to be true to the subject.

Then check: could the answer and the drawing alone, with everything else covered, tell a stranger what this page is about?
