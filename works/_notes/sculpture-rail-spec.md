# A sculpture, off its pedestal — the rail

The spec for sketching: what the rail is made of, what the stack does at each stop, what the visitor can do in each era, and how the links between people and places show. It's drawn from the three research reports beside this file. Work IDs refer to their tables:
- **A1–A37:** `research-1880-1940.md`
- **B1–B35:** `research-1930-1975.md`
- **C1–C40:** `research-1975-2100.md`

Where one row holds two works that belong in different places, it is split: B33a/b, C12a/b, C24a/b, C26a/b, C27a/b.

**Decided so far** (28 Nov 2026):
- One smooth rail from 1884 to 2100.
- Brancusi guides the first half, then hands off.
- Krauss appears as a marked stop, not a break.
- Everything after 2026 is speculation and looks it.

## How it's built: two tiers

- **19 moves.** These are the stops where the stack visibly changes. Each is named by a verb, and each transforms *any* stack the visitor has built, not a preset. Fourteen are real (1884–2026) and five are speculation (2032–2100).
- **Works as ticks.** The works hang off the moves as ticks on the rail, each with its own card: 119 entries from the 114 report rows, after splitting. Several entries hold a pair or series, such as *Midday* and *Early One Morning*, or the four Lee and *Rumors of War* items, so there are more works than entries. Every entry is assigned to exactly one move (see the check at the end).

**Order and labels.** The rail is ordered by idea, not strictly by year, so it is labeled by move:
- Each move shows its name and the span of its works, for example "Fix to the site, 1981–2017."
- Each tick shows its own year.
- Spans overlap. There is no single year counter that would jump back and forth as you drag.
- Moves are evenly spaced. Within a move, ticks are ordered by year.

**Speculative stretch.**
- After 2026 the rail becomes a dashed line and the stack is drawn as an outline in pencil.
- Every speculative tick is headed **Speculation** and names the present-day trend it extends.
- Real present-day works that ground a speculative move hang under it with their real years. For example, robotic carving (2020s) hangs under *Ship a toolpath*.
- A note past the end, at 2114, marks Katie Paterson's *Future Library* being printed. That is scheduled, not speculation, and sits beyond the 2100 limit.

**The handoff.**
- Moves 1–4 are Brancusi's: he guides the cards and the voice.
- At move 5 the guide passes to the people who came through his studio and his orbit. A handoff card names the sourced links:
  - Noguchi, his assistant in 1927, takes the base into gardens and playgrounds.
  - Hepworth and Nicholson visited his studio in 1933.
- Two callbacks to Brancusi come later, in move 7: Flavin's dedication to him (1963) and Andre's "*Endless Column* on the ground" (1966).

## The stack's state

Smoothness comes from interpolation: every move sets every value, and dragging the rail blends between neighbors. The visitor's own pieces are carried through every state.

| Value | Range | Meaning |
|---|---|---|
| `plinth` | 0–1 | height of a separate pedestal under the work |
| `fuse` | 0–1 | how far base and figure are one thing (1 = all base) |
| `lift` | −1 to 1 | −1 cut into the ground · 0 on the floor · 1 raised |
| `hang` | 0–1 | hung from above or from the wall |
| `turn` | 0–90 | degrees the stack has rotated from standing to lying |
| `units` | 1–n | one piece repeated (1 = none); `n` grows with extent |
| `extent` | 0–4 | 0 object · 1 room · 2 land · 3 orbit or the Moon · 4 network |
| `matter` | 0–1 | how much material is left |
| `figure` | own / person / none | what stands on the base |
| `site` | 0/1 | locked to one place |
| `alive` | 0–1 | how overgrown or grown the pieces are |
| `form` | solid / file / text / hidden | what the work physically is |
| `life` | ∞ or a year | when it is meant to end |

**The full grid.** Every value for every move. Values blend between neighboring rows.

| # | Move | plinth | fuse | lift | hang | turn | units | extent | matter | figure | site | alive | form | life |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Raise | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 1 | own | 0 | 0 | solid | ∞ |
| 2 | Fuse | 0.6 | 0.5 | 0.8 | 0 | 0 | 1 | 0 | 1 | own | 0 | 0 | solid | ∞ |
| 3 | Open | 0.3 | 0.5 | 0.5 | 0.4 | 0 | 1 | 0 | 0.6 | own | 0 | 0 | solid | ∞ |
| 4 | Repeat | 0 | 1 | 0.5 | 0 | 0 | 8 | 0.5 | 1 | own | 0 | 0 | solid | ∞ |
| 5 | Pierce and settle | 0 | 0.7 | 0.2 | 0.3 | 0 | 1 | 1.5 | 0.8 | own | 0 | 0 | solid | ∞ |
| 6 | Surround | 0 | 1 | 0 | 0 | 0 | 24 | 1 | 1 | own | 0 | 0 | solid | ∞ |
| 7 | Lay down | 0 | 1 | 0 | 0 | 90 | 12 | 1 | 1 | own | 0 | 0 | solid | ∞ |
| 8 | Stand on it | 0.5 | 1 | 0 | 0 | 90 | 1 | 1 | 1 | person | 0 | 0 | solid | ∞ |
| 9 | Mark and cut | 0 | 1 | −1 | 0 | 90 | 1 | 2 | 1 | none | 0 | 0 | solid | ∞ |
| 10 | Dissolve | 0 | 1 | 0 | 0 | 90 | 1 | 1 | 0.1 | none | 0 | 0 | solid | ∞ |
| 11 | Fix to the site | 0 | 1 | 0 | 0 | 0 | 1 | 1.5 | 1 | own | 1 | 0 | solid | ∞ |
| 12 | The pedestal comes back | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 1 | none* | 1 | 0 | solid | ∞ |
| 13 | Grow | 0 | 1 | 0 | 0 | 0 | 1 | 2 | 1 | own | 1 | 0.8 | solid | 2100 |
| 14 | Leave the ground | 0 | 1 | 1 | 0 | 0 | 1 | 3 | 0.6 | own | 0 | 0 | solid | ∞ |
| 15 | *Lease an orbit* | 0 | 1 | 1 | 0 | 0 | 1 | 3 | 0.6 | own | 0 | 0 | solid | set by visitor |
| 16 | *Ship a toolpath* | 0 | 1 | 0 | 0 | 0 | 1 | 4 | 0.5 | own | 0 | 0 | file | ∞ |
| 17 | *Keep the instructions* | 0 | 1 | 0 | 0 | 0 | 1 | 4 | 0 | own | 0 | 0 | text | ∞ |
| 18 | *Let it go* | 0 | 1 | −1 | 0 | 0 | 1 | 2 | 0.3 | none | 1 | 0.5 | hidden | ∞ |
| 19 | *Only the base* | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0.2 | none | 0 | 0 | solid | — |

\* At move 12 the visitor chooses the figure: their own, a person, none, or the base turned upside down.

**The pedestal comes back three times, on purpose** (kept 28 Nov 2026; easy to undo: set `plinth` to 0 at moves 8 and 12 in the grid). At move 8 it's a base for a person. At move 12 it's a question: who stands here now. At move 19 it's all that's left. Between them the grid takes it back to 0.

## The moves

| # | Move | Span | What happens to your stack | What you do | Works |
|---|---|---|---|---|---|
| 1 | **Raise** | 1884–1906 | Your figure stands high on a tall stone pedestal: the pedestal as a stage | build the figure | A1, A2, A3 |
| 2 | **Fuse** (Brancusi begins) | 1907–1930 | The pedestal's top block turns into one of your kit pieces. Any piece can be figure or base, and a block that was sculpture can hold up another. Direct carving strips the modeled detail | stack, swap, pare | A4–A12, A14–A18, A20, A21, A31, A32 |
| 3 | **Open** | 1912–1936 | Solids split into planes, holes and wire; the stack can go on the wall or across a corner | open, hang | A23, A23b, A24–A30, A33–A36 |
| 4 | **Repeat** | 1918–1938 | One of your pieces repeats upward until the stack is all base. At Târgu Jiu (1938) it rises straight from the ground on an axis through a town | pick the unit, drag it up | A13, A19, A22 |
| 5 | **Pierce and settle** (handoff) | 1931–1982 | Holes go through your pieces; the stack moves outdoors into a landscape, or hangs and balances. Giacometti's heavy 1950 base is a tick marked "against the current" | pierce, balance, place outdoors | A37, B1, B3–B10, B12 |
| 6 | **Surround** | 1958–1977 | Your pieces multiply into a wall, then a room you could stand in, then a room filled with earth | multiply | B11, B15, B16, B33b |
| 7 | **Lay down** | 1960–2010 | The stack tips onto the floor (Andre's *Endless Column* on the ground) and becomes a row, grid or field of units | tip it, lay it out | B2, B13, B19–B26, C22, C26a |
| 8 | **Stand on it** | 1960–1979 | Your figure lifts away and a person's outline stands on your base (*Magic Base*). The base turns over and holds up the world (*Socle du Monde*), or is worn or folded | step on | B14, B17, B18 |
| — | *Krauss, marked stop* | 1979 essay, placed at 1968 | A card: "Critics trace this back to Brancusi. Krauss says it broke away." It shows a glimpse of her four-part diagram, and the stack carries on | read | (B, Krauss summary) |
| 9 | **Mark and cut** | 1967–2022 | The floor row runs out across the land, then cuts into it: a walked line, a coil, a trench, a tunnel, a crack | draw a line, drag a cut | B27–B32, B33a, C4, C6, C9, C17, C21 |
| 10 | **Dissolve** | 1972–2013 | Your stack thins to light, mist, a conversation, a room of reflections | turn the material down to light | B34, C19, C20, C23 |
| 11 | **Fix to the site** | 1981–2014 | The stack belongs to one place: drag it away and it breaks (*Tilted Arc*). A hidden base reaches down to rock | try to move it | C1, C2, C3, C13–C16, C18, C27a |
| 12 | **The pedestal comes back** | 1993–2026 | The pedestal regrows, empty or turned upside down. You choose what stands on it, or leave it empty | choose what stands there | C10, C11, C12a, C12b, C26b, C27b, C28, C29, C30, C30a |
| 13 | **Grow** | 1982–2025 | Your pieces are overgrown: coral, moss, mycelium, a wheat field, a beehive; some rise on air | plant, wait | C7, C8, C24a, C25, C38, C40 |
| 14 | **Leave the ground** | 1971–2025 | Your stack goes into orbit, onto the Moon, or to a GPS point seen through a phone | launch | B35 (early), C31, C32, C33, C34 |
| 15 | *Lease an orbit* | 2032, 2038 | You set your stack's re-entry date, and the date becomes part of the work. A 2038 tick: early lunar art proposed as protected heritage | set an end date | trend: *Orbital Reflector* (under move 14). Ticks: 2032, 2038 |
| 16 | *Ship a toolpath* | 2045 | Your stack becomes a carving path, and a robot arm cuts it on site; no studio original exists | send it, watch it carved | trend: C35, C36, C37. Tick: 2045 |
| 17 | *Keep the instructions* | 2060 | Your stack is now a page of instructions, rebuilt for each showing | edit the instructions | trend: C24b, C39. Tick: 2060 |
| 18 | *Let it go* | 2050, 2075 | A 2050 tick: a reef sculpture mostly covered in coral, its ownership in dispute. A 2075 tick: buried in bedrock with nothing on top (Onkalo, planned to be left unmarked) | bury it, or sink it | Ticks: 2050, 2075 |
| 19 | *Only the base* | 2098–2100 | Only your base is left, echoing Brancusi's 87 bases and Colston's empty plinth. 2098 is the 100th year of Fourth Plinth commissions | leave | Tick: 2098 |
| past the end | *Future Library* printed | 2114 (scheduled) | A note only | — | (C, Part B) |

**Notes on single works:**
- **A31, Gaudier-Brzeska:** he sits under "Fuse" for direct carving. His card must not tie him to Brancusi (the report says that link is unsourced).
- **C35, Sun Yuan & Peng Yu:** they sit under "Ship a toolpath" as an industrial robot working its own floor, a present-day trend tick.
- **C24 is split:** *Untilled* (2012) is under "Grow"; *After UUmwelt* and *Liminal* (sensor- and AI-driven) are trend ticks for "Keep the instructions."

## The kit by era

Pieces are simple primitives, not likenesses of particular works.

| Moves | Kit |
|---|---|
| 1–4 | egg, bird (with a pare slider down to a single curve), cube, cylinder, cross, zigzag unit, disk |
| 3, 5 | plane, wire line, cage, pierced mass, mobile arm |
| 6–7 | brick, plate, L, tube of light, soft cloth; arranged as a row, grid or stack |
| 8, 12, 19 | the empty base, a person's outline |
| 9 | a line across the land, a cut |
| 13–14 | seed, orbit, coordinate |
| 15–18 | a date, a path, a page |

## Links and places

The first question was how sculptors are connected, through place and time. Here's how the piece shows that.

**Links.** Opening a tick draws arcs from it to every tick it is linked to, and its card lists the links in a line each. Each link carries its year and source.
- A person with no work on the rail appears only as a name on the card, not as a tick. Examples: Epstein, Mondrian, Satie, Steichen, Bourdelle, Claudel, Hofmann, Albers, Greenberg, Glass, Close, Bayrle.
- A show is a node of its own: a small marker on the rail at its year, with arcs to every artist on the rail who was in it.

**Places.** Every tick has a place. A strip of small maps under the rail lights the place of the current move's ticks:
- Paris (Impasse Ronsin, Montparnasse, Meudon)
- Hampstead and St Ives
- New York (19th Street, W. 108th St)
- the American West
- Rio
- Târgu Jiu
- London (Turbine Hall, Trafalgar Square)
- the Moon

Open a place to see every tick made there, across moves.

**Links to draw.** Each link runs between work IDs; "card" means a name without a tick.

| Link | Years | From → to |
|---|---|---|
| Brancusi assists in Rodin's studio, leaves | 1907 | A1/A2 → A4 |
| Brancusi encourages Modigliani to carve | 1909 | A4–A21 → A32 |
| Epstein meets Brancusi and Modigliani | c. 1911–12 | card → A4, A32 |
| Duchamp organizes the Brummer shows; buys back the Quinn works; protests the customs ruling | 1926–34 | A25, A26 → A16 |
| Satie and Brancusi: "Plato" and "Socrates" | c. 1920 | card → A14 |
| Léger and Cendrars get *Princess X* back into the Salon | 1920 | card → A10 |
| Tatlin sees Picasso's constructions | 1913–14 | A23 → A27 |
| González teaches Picasso iron sculpture | from 1928 | A36 → A23 |
| Miró, Arp, Giacometti at Galerie Pierre | Apr 1930 | show → A34, A37 |
| Noguchi, Brancusi's assistant | 1927 | A4–A22 → B5, B6, B7, B8 (**handoff**) |
| Noguchi meets Calder | 1927 | B5 → B1 |
| Calder visits Mondrian; Duchamp names the mobiles, Arp the stabiles | 1930–32 | card → B1; A25 → B1; A37 → B2 |
| Hepworth and Nicholson visit Brancusi, Arp, Picasso | Apr 1933 | B3 → A4–A22, A37, A23 (**handoff**) |
| Hepworth and Moore, students together, then Hampstead neighbors | 1920s–30s | B3 ↔ B4 |
| Gabo in Hampstead and St Ives | 1936–46 | A28 → B3 |
| Caro assists Moore | 1951–53 | B4 → B13 |
| Caro meets David Smith | 1963–65 | B13 ↔ B10 |
| Caro teaches at St Martin's; Long makes *A Line* as a student | 1967 | B13 → B27 |
| Flavin dedicates his first fluorescent to Brancusi | 1963 | A22 → B19 (callback) |
| Andre: the *Endless Column* on the ground | 1966 | A13 → B22, B23 (callback) |
| LeWitt, Flavin at MoMA | 1960–65 | B24 ↔ B19 |
| LeWitt's letter to Hesse | 1965 | B24 → B25 |
| Judd and Kusama, neighbors on 19th Street | from 1959 | B20 ↔ B16 |
| Hofmann teaches Nevelson and Kaprow | 1931–58 | card → B11, B15 |
| Albers teaches Asawa at Black Mountain | 1946–49 | card → B12 |
| Clark and Oiticica, the Neo-Concrete circle | 1959 | B17 ↔ B18 |
| Holt and Smithson marry; travel the West with Heizer | 1963, 1968 | B32 ↔ B30 ↔ B29 |
| Holt, Serra and Shafrazi finish *Amarillo Ramp* | 1973 | B32, B26 → B30 |
| Heizer and De Maria; Dwan backs both | 1966–69 | B29 ↔ B33a |
| *Primary Structures* | 1966 | show → B13, B19, B20, B21, B22, B24, B30, B33a |
| *Eccentric Abstraction* | 1966 | show → B25, C18 |
| *Earth Works* | 1968 | show → B22, B33a, B29, B24, B21, B28, B30 |
| *When Attitudes Become Form* | 1969 | show → B22, B34, B33a, B29, B25, B24, B27, B21, B26, B30 |
| Glass, Serra's assistant; Close, his classmate | 1969–74 | card → B26, C1 |
| Whiteread and Gormley at the Slade | 1977–87 | C10 ↔ C13 |
| Saraceno with Eliasson in Venice | 2000s | C25 ↔ C19 |
| Huyghe, Parreno, Sehgal and Annlee | 1999– | C24a ↔ C23 |
| Van Hoeydonck, 1971 → MoonMars 2025 | 1971–2025 | B35 → C33 |
| Long Now's board tours Roden Crater and *The Lightning Field* | 2001 | C4, B33a → move 18 |
| Robotor carves for Maya Lin, Koons, others (company claim) | 2020s | C36 → C9, C32 |

## Cards

Every card carries:
- title, artist, year, place
- one line on the base and one line on the shape
- its links
- the source, with its confidence

Rules for the copy:
- **Write every card from the full reports**, not the digest.
- **Lines marked "my reading" never go on a card as fact.** These include the stool as pedestal (A25), the *Palace* as a room (A35), and *One & Other* as Manzoni's *Magic Base* (C12b). They can be phrased as a question or left out.
- **Recheck S lines before they ship.** The 1880–1940 report marks each line P (page read) or S (summary only). The other two reports give fetched sources without per-line marks; treat any line they list under "could not verify" as S.

## The saved number

A visitor's stack is saved as a number, like the other seeded works. The number encodes:
- the kit pieces and their order
- how far each piece is pared
- which pieces are base
- the choices made at moves 12 and 15 (what stands on the pedestal, the re-entry date)

Opening a number without having built anything draws a stack from it. Those stacks must change character, not just detail: a tall bird on a stacked base, a low cluster of eggs, a column of one repeated unit, a wide disk on a pivot. Check a dozen side by side before it ships.

## Check: every entry assigned once

Run from the repo root:

```bash
python3 works/_notes/check_rail.py
```
