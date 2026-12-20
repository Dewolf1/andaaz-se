# Andaaz Se winter cut

[Watch the demo](Winter-Cut.mp4) · [English captions with the original Hindi phrase](Winter-Cut.srt)

**Local synthetic demonstration · 2 min 48 s · revision 26d1073.** A beginner can know every ingredient in gajar ka halwa and still have one question when Dadi says to add a little milk. What should the pan look like just before the pour? That question drives the film.

## What the viewer can verify

| Time | Demonstration | Evidence and limitation |
| --- | --- | --- |
| 0:00 | A family kitchen, a winter dish and a clock | Original illustrations and the project artwork introduce a hypothetical situation. No testimonial or family footage. |
| 0:25 | Local recipe player | Edited captures of the React app use the five-second silent carrier and authored events from [the fixture generator](run_alignment_fixture.py). The blank cue proves navigation only. |
| 0:33 | Three source jumps | The utterance starts at 100 ms, the action at 600 ms. Selecting the cue goes back to 500 ms. “Thoda” stays in the phrase without inventing a volume. |
| 1:12 | Guided cooking | A second milk addition stays distinct. The next step disables the speech control because two carrot actions fit. |
| 1:35 | AWS Strands Agents SDK | The [offline test](../tests/test_relook.py) runs a real tool loop with scripted model responses. The 2400–2900 ms request returns scripted observations at 2450 and 2650 ms. The illustrated carrots explain the test. Both observations agree on the ingredient, so neither rules out its rival. |
| 2:03 | Separate clear-evidence test | [Saved evaluation](fixtures/clear/expected.json) reproduced exactly. Four correct links still leave one wrong instruction. |
| 2:27 | Verification and credits | The suite used mocked S3, Transcribe and Bedrock services. No hosted deployment or real-recording evaluation was verified. |

## Project review

**User experience.** The [player](../frontend/src/main.tsx) makes timing observable through three controls. The separate source jumps are the most convincing part of this build. A novice can move backward from a pour to the state of the pan without searching through the clip. The most important unanswered question is whether a real cue is useful. The silent example cannot establish this. The film uses an illustration for context and keeps the blank test frame visible.

**Ingestion and recovery.** The [local worker](../backend/local_api.py) persists jobs in SQLite and separates synthetic jobs from uploads. Configuration checks limit unexpected retries. The [AWS adapter](../backend/aws_adapter.py) connects private S3 media, timed Transcribe speech and independent Bedrock extraction. FFmpeg supplies the visual clock. A loopback worker is appropriate for a single operator. A public multi-user deployment would need its own session isolation, access controls, retention policy and cost controls. The cloud orchestration diagram in the master plan describes a possible future design.

**Matching.** The [alignment code](../backend/no_agent.py) uses compatible actions, ingredients, timing and a margin between competing matches. [Cue selection](../backend/cues.py) permits a preceding frame within two seconds in the same detected shot. This limits errors across cuts but cannot establish that the food is visible. The [review agent](../backend/relook.py) limits each case to two inspection rounds, 24 frames, four model calls and five tool calls. The external validator requires support for a proposal and contradictory evidence for rivals. Repeated additions of the same ingredient can remain unresolved. Preserving uncertainty is useful to a beginner who might otherwise add an ingredient twice.

**Evaluation.** The [comparison pipeline](comparison.py) separates link recovery from step correctness. The fixture deliberately truncates the baseline. Its invalid output yields 0/4 recovered links and undefined precision. The rules recover 3/4 and the scripted review recovers 4/4 with three additional model calls. Both structured outputs score 4/5 steps and 0/1 useful cues. Neither has a stated quantity to recover. These are regression checks on authored inputs. They cannot support an accuracy or cost-benefit claim.

**Release priority.** Secure permitted processing geography including cross-region routing, a spending ceiling, recording consent and separate excerpt permission. Freeze independent labels before predictions. Use the [smoke runbook](../docs/API.md) and open that same saved job in the player. Replace the blank cue and scripted observations with permitted evidence, including an actual failure. Retain the original predictions separately from any corrections. Report the denominator, service usage and measured delay. Check the final unlisted or public YouTube link signed out. Issue 3 remains open for that work.

## What an earlier winner teaches

The [Winter Hacks announcement](https://www.wemakedevs.org/blogs/announcing-winter-hacks) describes the first two Bharat Builds events. I could not verify a 2025 winner of this same event. The comparison here is **Team Sher’s WristHeat**, the October 2026 Environmental Hacks Heat and Water winner confirmed by the [organizer on AWS Builder Center](https://builder.aws.com/post/3NHwN6hXO5axk3xlFsNH5HDZxhI_p/environmental-hacks-what-9000-students-built-for-the-planet).

I reviewed the timed English captions of the [winner’s linked demo](https://youtu.be/km2n0f3IRJk), the [repository and architecture](https://github.com/varad-oss/wristheat) and the [team’s engineering article](https://builder.aws.com/content/3KYZIqiseHRSfzaBh86upmYBAU1/we-almost-got-bitten-by-a-snake-yet-the-hard-part-was-streaming-the-heart-rate). The captions support a narrative analysis only. Picture composition, cuts, music and vocal delivery were unavailable for review.

- **Opening through 1:25.** The pitch narrows a city-scale warning to a decision by one wearer. The article explains why getting frequent watch readings required a custom app. For Andaaz Se the equivalent hard problem is that speech and visible action occur at different times. The clock and three jumps make that gap concrete.
- **Around 1:30–2:09.** Calibration, exertion and recovery form a complete individual example. Our cut follows one milk instruction from speech to action and back to the cue before showing a second example.
- **Around 2:15–3:08.** The narration identifies simulated trainees, then follows an alert through escalation and recovery. Our film labels synthetic material throughout and distinguishes the two test cases at the point where they diverge.
- **Around 3:12–3:51.** The winner maps services to jobs and closes with a limitation. Its runtime exceeds the [current Winter Hacks limit](https://www.wemakedevs.org/aws/winter/rules). Our service summary fits inside three minutes and separates SDK execution from mocked services. A live AWS demonstration remains the strongest missing evidence.

## Media and tools

This alternate edit uses the project’s existing synthetic demo production assets, including the narration, score, test trace, player captures and motion template prepared for issue 3. Codex assisted the adaptation, graphics, script and review. The source illustration is [kitchen.svg](../frontend/src/kitchen.svg). Playwright captured Edge. Microsoft en-IN-NeerjaNeural via edge-tts supplied narration. Python, Pillow and NumPy generated graphics and original synthesized music. FFmpeg encoded the H.264/AAC file. The illustrated bowl, clock, timing diagrams and carrot graphics are explanatory artwork. No winner footage, audio, captions, third-party songs or private recordings appear in the film. See [project credits](../docs/CREDITS.md). Confirm artwork and voice usage rights before distribution beyond the project review.
