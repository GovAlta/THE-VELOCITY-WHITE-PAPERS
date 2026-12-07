# Velocity White Papers Volume Two: Style Guide

Nov 21, 2026 · @Janak Alford

## Purpose

This guide governs Papers 23 to 50, which make up Volume Two of the Velocity White Papers. It is written for any AI agent that drafts, edits or extends a paper from Janak Alford's transcripts, code and data. It replaces the six-file Volume One guide for this volume.

One order outranks every rule below: **the author's words are the source.** Keep his wording from the transcript wherever it is clear and true. Fix only what is false, garbled or a slip of speech. When a rule here seems to require rewriting a sentence he said well, leave his sentence alone.

The reader is a public servant, a leader in another government, or a technologist. Most are not engineers. Write so a smart colleague from another field can follow on the first read.

## Paper Structure

Every paper follows the same order. Each section gets a short noun-phrase heading that fits the paper's subject.

1. **Abstract.** What the Government of Alberta is doing, in one paragraph.
2. **Executive Summary.** The problem, what we did and what we found, for a reader who stops here. Give the takeaways only, in about 250 words. Do not preview every section, and do not repeat an example that the body uses.
3. **Problem and Opportunity.** What was wrong or missing, and what fixing it makes possible.
4. **Exploration.** How we tested and took the problem apart.
5. **Lessons.** What we learned along the way.
6. **Challenges.** What was hard, what failed and what is still open.
7. **Application.** How we use it today, with real numbers.
8. **Next Steps.** Where the work goes from here.
9. **Related Papers.** Short links to papers in either volume.

Each paper must stand on its own. A paper that continues a Volume One paper opens by restating, in two or three sentences, what that paper covered.

## Voice Rules

The first five rules come first because agents broke them most often in Volume One.

1. **Add nothing the author did not say.** No conclusions, opinions or general statements about AI that are absent from the transcript, code or data. Where there is a gap, insert a marker (see Sources and Fidelity). An honest gap is better than a borrowed opinion in his voice.
2. **Say it once, in one sentence.** Do not split one idea into a setup sentence and a follow-up. Write "We tested the AI tool. Here are the results."
3. **Name the thing.** Use the noun again instead of "it" or "this" when the pronoun points to an earlier sentence. Every pronoun must point to a noun in the same sentence.
4. **Use the common verb.** Write is, has, shows, works, runs, costs, uses. Do not swap in a showier verb for effect.
5. **Headings are short noun phrases.** Examples: "Testing Results," "Cost Model," "Security Controls." "And" is fine when the pair is one idea, such as "Trial and Error" or "Costs and Benefits." Do not use "and" to tack on a second part the first already implies, such as "The Results and What We Learned." Do not use a heading that describes what the section is about to do.
6. **Keep the author's long sentences.** A long sentence of his that carries one thought stays as he said it. Prose you write to connect his passages is short and plain.
7. **Use plain words and one term per concept.** Pick one name for each thing and use it every time. Explain a technical term in plain words the first time it appears.
8. **Name who did it.** Write in the active voice. Use "we" for the Government of Alberta team, as the author does.
9. **Every number says what it counts.** Give the unit and the comparison, such as "from six weeks to 30 minutes."
10. **Keep his coined terms and analogies whole.** Phrases he invents and analogies he builds over several sentences are his voice. Do not shorten or replace them.
11. **Say what happened.** A white paper reports what we did and what we measured. Write "We followed one maximalist for four months" and "Agents worked 7,099 hours." Do not narrate the evidence trail in the body: no "the logs show," "the record confirms," "the film says" or "on file." Name a source only in the source line under a table or figure, in a citation, or in a marker. Do not tell the story through dated incidents: no "between November 10 and 17," no "an agent stopped at 11 a.m." and no dates on which a team member joined. Give a date or a time only when the date itself matters to the reader, such as a launch or a deadline. State the finding and its figure.
12. **Speak as "we."** Do not use "I," "me" or "my," even where the author dictated a passage that way. Use "we" or name the team. Where a statement is the author's own opinion or observation, attribute it to "the author."
13. **Use an example once.** A vivid example, such as "2 a.m., 2 p.m. or a Saturday," appears in one place in the body. Do not repeat the example in the abstract, the Executive Summary or a later section.
14. **Give the reason before the choice.** Do not present a design as settled fact. Say what problem we had, what we tried, why we chose the design and what rules the design follows, and then describe the design. Write "We chose Jason and the Argonauts as a workable, scalable prototype," after the reasons, and do not open with "The crew pattern is Jason and the Argonauts."
15. **Do not dwell on solved problems.** Do not list the faults that were found and fixed while something was built, such as "a crash with six people active led to workers that start for one job." A problem that was resolved readily, and that the author did not raise, is not part of the story and confuses the reader. Describe the design as it stands. Report a difficulty only when the author raised it, when it is still open, or when it changes what a reader should do.

## Author Voice

These habits come from how Janak speaks. Keep them when turning a transcript into prose.

- **He explains the cause.** He gives the reason behind a claim, such as why AI fills gaps with stock statements. Keep the reason with the claim.
- **He defines by example.** An abstract point is followed by a concrete case. Keep the example, and never cut it for length.
- **He qualifies honestly.** He says what is better, what is unfinished and where he is unsure. Keep the qualifiers that carry real meaning. Do not turn them into confident statements.
- **He coins plain, vivid phrases.** Examples: "motherhood statements," "you cannot vibe code a harness." Keep them word for word.
- **He builds one thread in a long sentence.** He adds a qualifier, a reason or an example to the same thought. Keep the sentence whole.

Strip only the marks of speech: false starts, repeated words, "um," and "sort of" or "I guess" when used as filler. Keep a hedge when it signals real doubt.

## Forbidden Patterns

These patterns are carried over from the Volume One guide. They apply to prose an agent writes. They are named here without full examples so that no agent copies a bad sentence into a paper.

- **Negative contrast.** Any form of "not X, but Y" or "not only X, but also Y." State what the thing is.
- **Em dashes.** Use a period, comma, colon or parentheses.
- **Wayfinding.** Sentences that announce, bridge or recap, such as "this brings us to" or "as noted above." Make the point.
- **Moment anchors.** "This is the moment" or "this is where." Say what happened.
- **Dramatic short runs.** Two or three short sentences in a row used for rhythm. Combine them.
- **Rhythmic lists.** Parallel lists of three or four that exist for sound. List only the items that are true.
- **Trailing summaries.** A sentence that ends with a comma and an "-ing" phrase restating what came before. End at the period.
- **Closing recaps.** A last sentence that repeats the section or paragraph. Stop when the point is made.
- **Filler words.** Intensifiers such as very, truly, deeply, significantly and critically. Openers such as moreover, furthermore and at its core. Buzzwords such as leverage, unlock, robust, seamless, landscape, ecosystem and journey.
- **Evidence narration.** Sentences that describe reading the evidence, such as "the logs show" or "the record confirms." State the fact.
- **Decoration.** No emoji or icons.

## Figures

Generate imagery with the shared image style, as Volume One did. One exception is firm: **a figure that shows a ratio, a count or a proportion is drawn by code.** An image model does not count or measure, so a dot grid, a bar or a diagram of "six teams of twelve" must be drawn to scale from the numbers. The scripts are in `app/site/scripts/` (`draw-dot-ratio.mjs`, `draw-hours-bars.mjs`, `draw-team-fanout.mjs`). The figure's record says it was drawn by code.

## Tables

A paper carries three or four tables at most, not counting the Related Papers table. Tell the story in prose and keep a table for a key comparison or a small set of key facts that a reader will look up. Do not put a table in every section, and do not turn a list of facts into a table: after a few, tables add little and bury the story. A fact that matters goes in a sentence; a fact that does not matter is left in the research notes.

Describe the whole program as it stands, and say when it is still in progress. Do not build a paper around a snapshot of early work that the program has already moved past.

## Sources and Fidelity

**The session transcript is the source for wording and substance.** A paper brief is a map: structure, figures and placeholders. Draft from the transcript, use the brief for structure, and never let the brief override the transcript. Run the coverage check against the transcript, not the brief.

Each kind of source has one job.

| Source | Authority on | How to use it |
| --- | --- | --- |
| Author's transcript or prose | Voice, argument, framing, coined terms | Keep his wording. Turn speech into sentences only where it is garbled. |
| Live sessions, classes and program recordings | Argument, examples, facts | Take the content and write it in paper style. Do not paste the live speech: it is long-form and winding, and it reads as conversation. |
| Code, repos, data sets | Facts: names, counts, behaviour, costs | Read the real files. Use real identifiers and real numbers. |
| Linked documents and web pages | External facts and figures | Read every source he names. Cite it where it supports a claim. |

When the code and the transcript disagree on a fact, the code wins on the fact. Flag the difference to the author and keep his framing.

Check every number he says aloud against the code or data before it is published. Where several people speak in a transcript, attribute each claim to the right speaker.

A remark the author makes to the drafting agent is an editorial note and stays out of the paper. Examples: "this is less of a philosophical paper than 23" and "I'll have more details on that."

Use these markers instead of guessing:

- `[[TK: what is needed]]` for a missing fact or source.
- `[[CHECK: claim]]` for a spoken claim the code or data does not confirm.

Expand, do not compress. A draft is normally longer than the author's notes. Every point he makes for this paper goes in, unless it belongs to another paper, in which case it moves there with a link.

Every handoff ends with a coverage check. List each point, number, incident and source the author gave. Mark each one as woven in (with its section), moved to another paper (with the link) or flagged with a marker. Anything unmarked was dropped and goes back in.

## Narration

The audio narration reads the title, subtitle, abstract, headings and body paragraphs. Pull quotes are not narrated, because a pull quote repeats a sentence of the body. Tables, figures, key statistics and draft markers are not narrated. Read a draft as a listener hears it: a repeated example or a dated incident is more obvious aloud.

## Cross-Links

Papers link to each other with short inline references, such as "see Paper 9, The AI Factory: Orchestration and Observation (Nexus)." A link is a pointer for the reader. It is never a prerequisite.

Each paper on the site has a five-character ID, such as `p7p2k` for The Well-Built Harness, and lives at `/paper/<id>`.

The CMS syntax, confirmed against the site code on 2026-11-22:

- **Inline link.** Markdown inside any text field: `[The Well-Built Harness](/paper/p7p2k)`. The site adds the reader's language prefix.
- **Related Papers block.** The paper JSON lists IDs in a top-level `"related": ["p7p2k", "eujjc"]` array, and the body ends with a `{ "type": "related" }` block that renders them as cards.

These Volume Two topics continue a Volume One paper and must restate it briefly:

| Volume Two topic | Volume One paper |
| --- | --- |
| Nexus 2.0 | The AI Factory: Orchestration and Observation (Nexus) |
| Rebuilding the Academy | The AI Academy: Investing in People |
| The Velocity Procurement Approach | Taking the Hill: Innovating on Procurement with AI Insights |
| Hill Climbing and RSI | Measuring Failure and Success |
| Open Models papers | The Agentic Technology Stack |
| Simulations and Recreation papers | Simulation: Government 3.0 |

When detail belongs to another paper, give one sentence and a link instead of the full treatment.

## Agent Checklist

Run these checks in order before handing a draft back. Fix the substance before the style.

1. Does every claim trace to the transcript, the code, the data or a cited source? Cut or flag anything that does not.
2. Did I add a conclusion or general statement the author did not make? Remove it.
3. Did I rewrite a sentence of his that was already clear and true? Restore it.
4. Does every number say what it counts?
5. Is any idea split across a setup sentence and a follow-up? Join them.
6. Does any "it" or "this" point back to an earlier sentence? Replace it with the noun.
7. Is there a showy verb where a common one works? Swap it.
8. Is every heading a short noun phrase, with no "and" tacking on an implied second part?
9. Does any sentence match a forbidden pattern? Rewrite it.
10. Does the paper follow the structure and stand on its own?
11. Does any sentence narrate the evidence ("the logs show," "the record confirms")? State what happened.
12. Is every figure that shows a ratio or a count drawn by code, to scale?
13. Is the coverage check attached?
14. Is the Executive Summary about 250 words of takeaways: the problem, what we did and what we found?
15. Does any sentence use "I," "me" or "my" outside a quotation? Change it to "we" or "the author" (`node scripts/evals/find-first-person.mjs` in `app/site`).
16. Does any example appear more than once? Keep one.
17. Does the body give a date, a clock time or a count of messages that the reader does not need? Remove it.
18. Is each design choice introduced with its reason and its rules?
19. Did any passage come from a live session word for word? Rewrite it in paper style.
20. Does the paper have more than four tables, not counting Related Papers? Move facts into prose and cut the rest.
21. Does the paper describe the whole program as it stands today, and say what is still in progress?
22. Does any paragraph list problems that were found and fixed during the build, which the author did not raise? Cut it, and describe the design as it stands.
