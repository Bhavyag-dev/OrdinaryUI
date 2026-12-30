# What belongs in OrdinaryUI?

Research snapshot, 29 December 2026. This is a qualitative review of public catalogs. It measures coverage in a small sample, not demand, market share or prior art across the entire web.

## What the catalogs show

- [Radix Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction) documents unstyled primitives with focus and keyboard handling. [shadcn/ui](https://ui.shadcn.com/docs/components) covers ordinary controls and more specialized elements. A new generic dialog, switch or card has strong substitutes.
- [Magic UI](https://magicui.design/docs/components) groups a large set of motion effects, buttons, text and backgrounds. [Aceternity](https://ui.aceternity.com/components) covers effects, sections and interactions. [React Bits](https://reactbits.dev/) offers live customization, source installation and backgrounds. Dithering or an editable preview alone is familiar territory.
- [AI Elements](https://elements.ai-sdk.dev/components/attachments) and [shadcn/ui](https://ui.shadcn.com/docs/components) include confirmation, context, trace, queue and tool displays. [assistant-ui](https://www.assistant-ui.com/docs) handles full chat runtimes, streaming and branching. There is little value in asking developers to switch runtimes to try a single UI idea.
- [React Aria](https://react-aria.adobe.com/Slider) and the [WAI slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) cover numeric controls. [WaveSurfer](https://wavesurfer.xyz/) covers audio waveforms. [React Flow](https://reactflow.dev/) is a graph editing toolkit. These are useful reference points for scope and accessible input alternatives.
- [shadcn's registry format](https://ui.shadcn.com/docs/registry/registry-item-json) packages source and dependencies. [Next MDX](https://nextjs.org/docs/app/guides/mdx), [Tailwind for Next](https://tailwindcss.com/docs/installation/framework-guides/nextjs) and [Motion's reduced-motion API](https://motion.dev/docs/react-use-reduced-motion) informed the implementation.

## Working hypotheses

The sampled indexes show fewer components that take a consequential action all the way through preview, decision, error recovery and reversal. Try those workflows. Make density and physical feedback useful for precise input. Give experimental graphics an actual output that can leave the demo. Compare these hypotheses against adoption and issue reports after launch. No interviews or usage measurements have been conducted.

## Design exploration

Each row starts with a physical reference, describes a specific problem and gives a way to build and operate the proposed interaction. The last column identifies the closest family above or a common convention. Similarity is an analogy, not a claim of exact equivalence.

Scores are editorial estimates from 1 to 5 in the order **usefulness, originality, visual appeal, implementation effort, accessibility feasibility, short demo potential**. Higher effort costs more. The first eleven rows are the release selection. We chose a mix of independent controls, review flows and graphics rather than maximizing a single number. The first ten are the primary prototype set.

| #   | Concept and inspiration         | Task and distinguishing behavior                                              | Implementation and access                                | Neighbor            | Scores |
| --- | ------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------- | ------ |
| 01  | Mechanical Dial · amplifier     | Set an exact level with angular taps and fine steps on a machined scale       | SVG ticks and range semantics, arrows and step buttons   | Slider              | 545355 |
| 02  | Approval Stack · in-tray        | Work through requests and retract the last verdict without losing place       | Keyed decisions, swipe or labeled buttons, live count    | Confirmation        | 545355 |
| 03  | Dither Form · printed sculpture | Turn a mesh under a fixed light, save the resulting dot print                 | Canvas depth buffer, labeled rotate buttons and keys     | Dither              | 455445 |
| 04  | Revision Rail · contact sheet   | Preview historical snapshots without replacing the working draft until chosen | Indexed rail, buttons, restore and undo                  | Checkpoint          | 544345 |
| 05  | Agent Trace · route map         | Find the first stalled step and inspect its output in context                 | Ordered disclosures with retry, explicit statuses        | Tool and trace      | 544354 |
| 06  | Signal Window · oscilloscope    | Select a sample interval and read its peak without an audio engine            | SVG envelope and two named range controls                | WaveSurfer          | 444345 |
| 07  | Intent Button · shutter lock    | Confirm a change in place and recover from failed commit or undo              | Async state machine, Escape and live status              | Alert dialog        | 534255 |
| 08  | Overlap Clock · station clocks  | Find a shared handoff hour across local dates and daylight saving boundaries  | Intl time formatting, range and text summaries           | Date picker         | 544354 |
| 09  | Context Budget · luggage scale  | Fit removable sources into a fixed token allowance while keeping essentials   | Segmented meter and native checkboxes, labeled overage   | Context meter       | 544255 |
| 10  | Paper Receipt · till roll       | Unfold a total into itemized proof and save an exact text copy                | Integer minor units, disclosure and file download        | Accordion           | 435254 |
| 11  | Patch Review · proof marks      | Keep some suggested edits and reject others before copying the result         | Immutable hunks, named actions and explicit old/new text | Code comparison     | 544354 |
| 12  | Station sign · LED panel        | Design a live signal one illuminated cell at a time, save a graphic           | Roving grid, pointer paint and keyboard toggles          | Glyph display       | 445345 |
| 13  | Focus Loupe · magnifier         | Read a dense ledger row with its column heading pinned                        | Table highlight on focus, selected row summary           | Data table          | 434343 |
| 14  | Branch Spool · thread reel      | Wind back to a fork in a conversation and carry a passage forward             | Parent IDs and breadcrumbs, branch select                | Assistant branching | 545545 |
| 15  | Drop Manifest · cargo sheet     | Resolve name conflicts before a folder transfer starts                        | Local file map, radio decisions per conflict             | Attachments         | 543454 |
| 16  | Pressure Key · camera release   | Arm a shortcut on partial pressure and commit at the second detent            | Pointer pressure and two discrete buttons                | Button              | 244435 |
| 17  | Citation Fan · index tabs       | Compare independent citations for one sentence side by side                   | Linked references and focusable page tabs                | Inline citation     | 444443 |
| 18  | Redaction Film · acetate        | Check exactly which spans a copy operation will mask                          | Token ranges and masked preview, checkbox selection      | Textarea            | 545545 |
| 19  | Transfer Switch · rail junction | Reroute pending work to another queue without restarting finished work        | Reducer with destination menu and ordered summary        | Queue               | 444454 |
| 20  | Retry Ladder · fuse panel       | Inspect a failure history and the next retry schedule                         | Timestamp list, pause button and status messages         | Progress            | 443353 |
| 21  | Dependency Dominoes · tiles     | Show secondary effects before disabling a feature                             | Directed walk and nested affected-item list              | React Flow          | 445534 |
| 22  | Reference Reel · film editor    | Assemble a clip list from scattered text excerpts                             | Ordered offsets, move buttons and text export            | Sortable list       | 444444 |
| 23  | Elastic Marquee · rubber band   | Gather nonadjacent files inside a drawn selection                             | Bounding boxes and keyboard multiselect                  | File tree           | 334434 |
| 24  | Noise Gate · intercom           | Preview which alerts a threshold will suppress                                | Filtered event stream and accessible count               | Slider              | 444344 |
| 25  | Agenda Ruler · train timetable  | Rebalance meeting time between adjacent items                                 | Paired duration edits with number fields                 | Resizable           | 554445 |
| 26  | Sighting Glass · tank gauge     | See when a rate will exhaust a quota                                          | SVG liquid level and text forecast                       | Progress            | 334244 |
| 27  | Safety Catch · sliding bolt     | Unlock dangerous bulk operations for one named selection                      | Selection hash invalidates consent, explicit confirm     | Alert dialog        | 444354 |
| 28  | Carbon Copy · stationery        | Compare inherited form defaults with personal overrides                       | Per-field baseline and restore buttons                   | Form                | 543353 |
| 29  | Parcel Scale · mailroom         | Compare compressed size choices to a specific upload target                   | Compression worker, file picker and result table         | File input          | 544444 |
| 30  | Folding Map · trail marker      | Reveal nearby branches without losing the current path                        | Nested disclosure path with keyboard links               | Breadcrumb          | 344343 |
| 31  | Sample Tray · print studio      | Audition token changes on multiple components at once                         | Scoped variables, labeled controls and reset             | Theme switch        | 435345 |
| 32  | Address Stamp · office stamp    | Preview how the same address prints in different formats                      | Field templates, semantic address and copy               | Form                | 333253 |
| 33  | Seating Chart · auditorium      | Allocate a scarce pool of seats to teams                                      | Matrix of steppers with remaining total                  | Table               | 444354 |
| 34  | Twin Track · train lines        | Compare two agent runs aligned by tool rather than time                       | Matched event keys, synchronized lists                   | Trace               | 555544 |
| 35  | Read Head · tape recorder       | Resume from the last reviewed paragraph after a document changes              | Stable paragraph anchors and resume link                 | Scroll progress     | 443343 |
| 36  | Kiln Timer · oven               | Explain cooldowns and let people queue the next action                        | Deadline model, explicit cancel, no per-second speech    | Countdown           | 334344 |
| 37  | Batch Divider · ticket roll     | Split a long job at safe pause points                                         | Snap to indices, numeric inputs and preview              | Slider              | 444354 |
| 38  | Compass Menu · field compass    | Map a gesture to one of eight named actions                                   | Polar hit testing and equivalent button list             | Context menu        | 335435 |
| 39  | Proof Light · light table       | Check alignment across two images by blinking one layer on demand             | Two images, hold key or toggle and alt text              | Compare slider      | 434345 |
| 40  | Pattern Punch · loom card       | Author repeated weekly schedules from one punched row                         | Grid fill and row-wise buttons, textual schedule         | Calendar            | 544444 |
| 41  | Parcel Trail · postmarks        | Clarify custody after a series of approvals                                   | Event timeline and disclosure list                       | Steps               | 433253 |
| 42  | Tolerance Band · caliper        | Set a target and its permitted deviation as a pair                            | Coupled fields and SVG interval with plain summary       | Range slider        | 444354 |
| 43  | Query Cabinet · drawers         | Narrow a saved search one reversible facet at a time                          | URL state, removable chips and result count              | Combobox            | 433343 |
| 44  | Schema Cast · casting mold      | Test how an input object maps to target fields                                | Field pairing with select alternatives and error rows    | Schema display      | 544544 |
| 45  | Pilot Lamps · instrument panel  | Triage the first failure in a bank of services                                | Status buttons with text, sorting and detail disclosure  | Status badge        | 334254 |
| 46  | Type Specimen · printer's proof | Compare font legibility using identical words at real sizes                   | Variable font axes, number inputs and reset              | Text animation      | 435345 |
| 47  | Echo Trail · sonar              | Estimate response lag from real request timings                               | Performance entries and summary table                    | Chart               | 444443 |
| 48  | Shuffle Drawer · card index     | Resurface neglected documents with an explainable draw                        | Weighted choice and activity log with back control       | Carousel            | 344344 |
| 49  | Latch List · clipboard          | Freeze selected rows during a live sort                                       | Stable keyed positions and clear pinned state            | Data table          | 543443 |
| 50  | Seed Atlas · botanical chart    | Revisit and compare generated patterns by seed                                | Deterministic canvas tiles with named links              | Procedural effects  | 345345 |

## Motion in AI components

The new AI examples use motion to indicate position, current choices or progress. A spoken prompt uses word timestamps, the blend control keeps percentages complementary and a citation tab exposes the underlying excerpt. The examples run locally and do not call a model.

## How to evaluate the choices

Use the isolated demo route for each concept. Verify the action changes real data, undo and failure paths are reachable where applicable, and the important state remains readable without motion. Try the smallest screen and a keyboard. Inspect the exported artifact or callback, then check that an independent project can install the source. The scores above are hypotheses and stay separate from test results.
