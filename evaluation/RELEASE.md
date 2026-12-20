# Demo and writeup draft

Production target 2:50. The synthetic integrated app is runnable. Live recording, AWS usage, meaningful measured comparison and excerpt clearance are pending. This is a rehearsal plan until the consented result has been reviewed.

| Time | Screen and narration |
| --- | --- |
| 0:00–0:18 | Play an approved original cue. Explain what a beginner needs to see or hear to take the next step. |
| 0:18–0:40 | Show the upload and actual job stages. Identify cached playback or shortened waits on screen. |
| 0:40–1:15 | Select a real step. Seek to its source, replay the words and inspect the pre-action state. Explain its quantity using the original evidence. |
| 1:15–1:42 | Show a genuinely uncertain pair in the trace when one was exercised. Explain the observed resolution or abstention. If no re-look ran, show the alignment and actual zero review count. |
| 1:42–2:05 | Use Guided cooking, advance one step, and show a real unresolved flag or missing cue if present. |
| 2:05–2:35 | Compare all three arms on the same recording. Show link counts and denominators, cue and quantity review, added calls and time. Replay one observed failure. Name the split and sample size. |
| 2:35–2:50 | Show a redacted AWS capture and available measured usage from that job. Return to the cooking step. |

## Writeup copy to complete after scoring

“A family recording can preserve a cook's words while leaving a beginner unsure which action they refer to. In [approved excerpt and time range], selecting [step] opens [source evidence]. On [split and recording count], the first single-prompt response recovered [hits/gold links], the pre-relook checkpoint [hits/gold], and its re-look branch [hits/gold]. The additional inspection took [calls and elapsed time]. At [source time], [specific failure] affected [metric].”

Attach the reviewed per-recording report, quote precision and abstentions with denominators, and explain the observed cue and quantity results. Identify the actual model, region, processing services, measured usage and any missing telemetry. Credit Codex for evaluation material, FFmpeg/ffprobe for fixture generation and probing, and the creators and licenses of every published media item.

## Publication record

For each excerpt, keep a private entry with source fingerprint, in/out times, included audio, transcript or stills, permitted channels and the approval reference confirmed with Dewolf1. Include the underlying permission for each identifiable contributor. Check the final cut against those entries. Redact account identifiers, private storage URLs and unrelated names in all captures.

After export, record the actual duration in seconds (strictly below 180), revision, public or unlisted URL, verification date and reviewer. Open the final video and intended public project links in a signed-out browser. Verify playback, captions, intelligible cue audio, legible comparison counts and the final seconds. Record failures and retest the final URLs after edits.

## Recording rehearsal and final narration

Practice the clicks today with the synthetic demo on the merged app. Its silent source, still illustration and authored events stay labelled synthetic. Record the production result only when the selected excerpt and its publication consent are confirmed. Aim for 120–145 spoken words per minute and allow the original cook's audio to play unobstructed.

| Time | Operator and narration prompts |
| --- | --- |
| 0:00–0:18 | Open the permitted source excerpt with a visible cooking action. “A family recipe often tells you to add a little milk, or wait until the pan looks right. If you're learning to cook, the hardest part is knowing when.” Use the actual example from the approved clip. |
| 0:18–0:40 | Show the actual uploaded MP4 and job status. “Andaaz Se preserves the cook's words and the moments that matter. Our worker transcribes speech with Amazon Transcribe and extracts observed actions with Amazon Bedrock.” Use service names here only when the corresponding live call succeeded. A shortened waiting segment must carry a visible edit label. |
| 0:40–1:15 | Open an actual recipe step. Click **Hear the cook**, **See the action**, then **Before the action** if a cue is present. “These buttons jump to the original words and action independently. A visual cue is an earlier state that the beginner can compare with the pan.” Play the original phrase, show the image, and use the actual quantity label. |
| 1:15–1:42 | Show the uncertain match and its actual trace or recorded absence. “Our alignment engine proposes links between speech and visible actions. If candidates are too close, Strands can request additional frames. Where evidence remains ambiguous, the recipe flags the uncertainty.” Point to the observed outcome in this run. |
| 1:42–2:05 | Enter **Guided cooking** and advance a step. “A beginner can work through one action at a time, replay the source, and see where information is missing.” Keep the review badge in frame where available. |
| 2:05–2:35 | Open the comparison card for the approved report. “We scored the first single-prompt response and the same structured pipeline before and after re-look.” Read the actual correct/gold counts, any wrong links, and the added calls. Explain one observed error. |
| 2:35–2:50 | Show the redacted smoke-run summary alongside the relevant app screen. “The original recording remains the source for every checkable cue.” Close on the genuine cook's step. |

Generate the comparison screen for the video from the saved report. It presents the denominators and available human-reviewed metrics with the recorded origin and split. Fixture labels are prominent and missing measurements remain pending. The output excludes raw transcript, frame contents and storage or account identifiers.

```sh
mkdir -p private/demo-rehearsal
uv run --locked python -m evaluation.demo_card evaluation/fixtures/clear/expected.json \
  --out private/demo-rehearsal/fixture-comparison.html
```

Open the HTML file locally and rehearse the comparison explanation. Replace the input with the approved recording's final report and choose a fresh output filename for the actual demo. The card comes from the evaluator report, so inspect that report's provenance and verify human judgments before presenting it.

For the approved smoke result, use the [saved job link](../docs/API.md#reopen-an-existing-smoke-test-job-in-the-ui) to capture the same recipe that was evaluated without another AWS upload. Before recording, run the [local quickstart](../README.md#try-the-integrated-app) and [frontend checks](../frontend/README.md#browser-checks). Use a 1366 × 768 or larger recording viewport, readable browser zoom, and a cropped terminal for the comparison. Work from a clean screen with notifications hidden. If the input is synthetic, retain the product's synthetic badge. Show only the capabilities that run in the final captured session.

## Submission draft and sign-off

**Project name:** Andaaz Se

**Short description:** Preserve the intuition behind a family recipe. Andaaz Se connects the cook's words, the visible cooking action, and the moment to look for, with evidence links and explicit uncertainty when the video leaves something unclear.

**Problem and build:** Winter foods such as gajar ka halwa often rely on household phrases and experience that a beginner cannot infer from an ingredient list. The application pairs independent speech and visual extraction with a deterministic alignment stage, bounded Strands re-look and a source-linked recipe viewer. It provides separate playback controls and guided cooking. A three-arm evaluator can compare a single-prompt baseline with the structured pipeline before and after re-look.

**Verified implementation today:** The public repository has a runnable local synthetic workflow and automated tests. The AWS worker is integrated and exercised offline with mocked service responses. Actual AWS usage, live recipe quality and reviewed comparison numbers await the approved recording and service run. Update this paragraph from the redacted live report before submitting.

**Project links:** [Public repository](https://github.com/Dewolf1/andaaz-se). Add the approved public or unlisted YouTube link after recording.

**Credits:** List the actual AI coding tools used by each team member and verify third-party credits and media permissions against the chosen final cut. Codex assisted with project planning, implementation, evaluation and documentation. Record the libraries and their licenses from the frozen checkout. The synthetic example is generated from authored test events with FFmpeg.

| Submission gate | Owner | Required sign-off |
| --- | --- | --- |
| Recording and usage permissions | Dewolf1, #1 | Private processing and public excerpt scopes recorded |
| AWS readiness and execution | #14, #12 | Approved configuration and actual run evidence |
| Scored comparison | #3 | Reviewed report with sample size, failures and actual counts |
| Frontend | #13 | Latest live results verified on desktop and mobile |
| Final capture and writeup | #3 and Dewolf1 | Public repo, demo under 180 seconds, signed-out links, credits and verified claims |
| Submit | Dewolf1 | One team entry, target by 20:00 IST on December 20; hard deadline midnight IST |

The official event requires a short writeup, public repository and public or unlisted YouTube demonstration. Every feature claimed in the judged submission should be visible in the recording. [Event rules](https://www.wemakedevs.org/aws/winter/rules) · [Schedule](https://www.wemakedevs.org/aws/winter)

## Deadline fallback if the live run remains blocked

The event permits AWS open-source projects, including Strands Agents. If consent, account access or the approved spend is unavailable before the cutoff, the team can still show its implemented offline workflow and the actual Strands SDK tool loop with synthetic inputs. The result will be a partial, honestly described submission. Do not publish family material without clearance or imply that mocked Bedrock or Transcribe calls reached AWS.

Use these specific rehearsal source assets:

- Start the integrated app in synthetic mode, keeping the badge visible. Show a source seek, a pre-action cue, an uncertain match and guided mode.
- Run `uv run --locked python -m unittest discover -s tests -p test_relook.py -v` to demonstrate that the actual Strands SDK tool loop inspects and abstains or resolves according to authored fixture evidence. Its model responses are scripted.
- Open the comparison card generated from `evaluation/fixtures/clear/expected.json`. Keep the synthetic banner visible. Explain it as an evaluator regression exercise, including the intentionally invalid baseline result. Any measured cooking-video effectiveness remains unverified.
- Show the merged AWS worker configuration and mock integration test only as implementation evidence. Name which calls are configured and which local test actually ran.

Use this fallback only if the owner cannot clear the live run in time. Distinguish it visibly from the planned live recording and update the writeup's verification status to match the final video. Credit the used dependencies and media with [the credits record](../docs/CREDITS.md).

The internal submission target remains 20:00 IST on December 20. Begin final capture and link verification early enough to leave time for upload and the submission form. The official deadline is midnight IST. [Event overview](https://www.wemakedevs.org/aws/winter)

## Synthetic rehearsal and current status

[Play or download the 48-second captioned rehearsal](synthetic-rehearsal.mp4). It uses six still captures from the local player, fixture comparison card and offline test output. The player seek was verified at 0.5 s. The comparison card uses the separate clear-evidence scenario. The final frame identifies the mocked services and test results. The source is the generated silent fixture and the project illustration. [Credits](../docs/CREDITS.md)

**Status copy for the writeup.** Andaaz Se links a recipe step to the cook's words, the visible action and a pre-action cue. We verified these controls on a generated local example. In one authored evaluator case, the intentionally truncated baseline recovered 0/4 links, the no-agent checkpoint recovered 3/4 and the scripted re-look recovered 4/4. Re-look still left an incorrect second carrot instruction. These are fixture results. Zero consented recordings have been scored in this release record. Actual AWS usage and cooking-video performance await the approved run. The public repository opened signed out. The final video link and excerpt permissions are pending.

## Narrated offline demo · 20 December 2026

[Play the 2 minute 48 second demo](Andaaz-Se-Demo.mp4) or [read the timed captions](Andaaz-Se-Demo.srt). English narration and captions accompany the silent synthetic example. The opening imagines a beginner cooking alone. No family recording or testimony appears.

| Start | What to check |
| --- | --- |
| 0:00 | Why the timing of milk matters to a first-time halwa cook |
| 0:25 | Local player, speech at 0.1 s, action at 0.6 s, blank test cue at 0.5 s |
| 1:12 | Guided step change and disabled speech control |
| 1:36 | Strands SDK trace redrawn from the ambiguous fixture with a scripted model |
| 2:03 | Separate clear case, deliberately truncated baseline and remaining instruction error |
| 2:27 | Test scope and unverified family-video performance |

### What informed the edit

The [Winter Hacks organizer](https://www.wemakedevs.org/aws/winter) asks for a demo under three minutes and accepts local AWS open-source tools. I could not verify a 2025 edition with the same name. The comparisons below use timed YouTube captions and project documentation. They support observations about narrative sequence only. Neither project's footage, music nor graphics appear here.

- The organizer lists WristHeat as an Env Hacks winner. Its [demo](https://youtu.be/km2n0f3IRJk) moves from individual risk to a color signal by 0:41, starts a watch session around 1:30 and identifies simulated participants around 2:23. The [team article](https://builder.aws.com/content/3KYZIqiseHRSfzaBh86upmYBAU1/we-almost-got-bitten-by-a-snake-yet-the-hard-part-was-streaming-the-heart-rate) separates a watch run from the group simulation. Our equivalent is one small decision a cook can see, with the synthetic label present throughout.
- The [2025 AWS AI Agent Global Hackathon gallery](https://aws-agent-hackathon.devpost.com/project-gallery) lists [AegisAgent](https://devpost.com/software/aegisagent-an-insurance-claim-app-fully-developed-by-kiro) as a winner. Its [demo](https://youtu.be/FNWsFtOX4d4) introduces evidence near 0:28, challenges a decision around 1:17 and withholds approval around 1:28. We follow a disputed carrot match through inspection and abstention before showing the separate scorecard.

This cut covers offline behavior. Public YouTube publication, consented evaluation and any claims about cloud performance remain pending.
