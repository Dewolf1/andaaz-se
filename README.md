# Andaaz Se

Andaaz Se helps a beginner follow a family recipe by preserving the cook's own words, the state of the food before an action, and the moment that action occurs. It was built for AWS Winter Hacks 2026 around the festival-season tradition of making gajar ka halwa.

**[Watch the demo on YouTube (2:48)](https://youtu.be/IgKy8Zfev-c)** · [GitHub MP4](evaluation/Winter-Cut.mp4?raw=true) · [Captions](evaluation/Winter-Cut.srt) · [Winter Hacks writeup](evaluation/SUBMISSION.md) · [Credits](docs/CREDITS.md)

[![Watch the Andaaz Se demo on YouTube](https://i.ytimg.com/vi/IgKy8Zfev-c/maxresdefault.jpg)](https://youtu.be/IgKy8Zfev-c)

| In the demo | What to look for |
| --- | --- |
| [0:33](https://youtu.be/IgKy8Zfev-c?t=33) | Jump from the spoken instruction to the pour, then back to the frame before it. |
| [1:12](https://youtu.be/IgKy8Zfev-c?t=72) | See why guided cooking flags two possible carrot additions for review. |
| [1:35](https://youtu.be/IgKy8Zfev-c?t=95) | Follow the local Strands tool call and see why the agent leaves the match open. |
| [2:03](https://youtu.be/IgKy8Zfev-c?t=123) | Compare the results on a clearer example and see which instruction still fails. |

## Try the integrated app

Try the five-second illustrated example with no AWS credentials. The worker aligns authored events, extracts JPEGs from the animation and runs the **AWS open-source Strands Agents SDK** locally with scripted model responses and frame observations.

1. Select **Find the words** to locate “Thoda doodh daalo” at 0.1 seconds. The amount stays unspecified.
2. Choose **Before the action** at 0.5 seconds, then **See the action** at 0.6 seconds. Compare the carrots before and during the pour.
3. Open **Guided cooking** and advance to step 3. Compare the actions at 2.4 and 2.6 seconds in **Strands re-look**. Both observations support carrots, so the speech remains unlinked.
4. Jump to step 5. A cut separates the earlier frame from the action, so the player omits the cue.

Install Git, FFmpeg (including ffprobe), uv with Python 3.12, and Node 22.19 or compatible. From a fresh clone:

```sh
git clone https://github.com/Dewolf1/andaaz-se.git
cd andaaz-se
uv sync --locked --python 3.12
npm --prefix frontend ci
```

Start the backend and frontend in separate terminals from the repository root:

```sh
uv run --locked python -m backend.local_api
```

```sh
npm --prefix frontend run dev
```

After both services start, open [the local app](http://127.0.0.1:5173). The frontend proxies API and media requests to the loopback worker at port 8765. See [frontend instructions](frontend/README.md) for browser checks.

## How it works

```mermaid
flowchart TD
    U[React recipe viewer] --> J[Local API and SQLite job queue]
    J --> S[Private Amazon S3]
    J --> F[FFmpeg frame sampling and cut detection]
    S --> T[Amazon Transcribe]
    T --> A[Bedrock speech event extraction]
    F --> V[Bedrock visual event extraction]
    A --> E[Deterministic temporal alignment]
    V --> E
    E --> B[No-agent checkpoint]
    B --> R[Bounded Strands re-look]
    R --> C[Evidence-linked recipe]
    C --> U
    S --> O[Single-prompt Bedrock baseline]
    T --> O
    O --> Q[Offline evaluation]
    B --> Q
    R --> Q
```

Speech and visual extraction are independent. The alignment stage ranks compatible actions within a temporal window. When evidence remains ambiguous, the bounded re-look agent can inspect additional frames. Unresolved matches retain their uncertainty flags. Selected pre-action cues carry source timestamps and JPEG URLs. The worker preserves original predictions for evaluation.

## Current verification status

| Area | Status |
| --- | --- |
| Upload, asynchronous jobs, playback, cue images and guided mode | Implemented and exercised offline with synthetic input |
| Transcribe, Bedrock extraction, baseline and re-look worker integration | Exercised with mocked AWS responses |
| Strands Agents | Real local SDK and validator, authored observations and scripted model |
| Three-arm scoring | Runnable synthetic regression with an intentionally invalid baseline |
| Consented recording, live AWS usage and measured cooking-video accuracy | Pending |

The [architecture decisions](docs/DECISIONS.md) explain the implementation choices and [progress](docs/PROGRESS.md) records tests and known limitations.

## Run the real AWS path

The [AWS smoke-test runbook](docs/API.md#run-the-live-aws-smoke-test) describes supported configuration, consent, region and cost boundaries. After the operator approves a clip and usage ceiling, use the configured AWS worker to capture raw transcription, baseline output, no-agent and re-look results under `private/`. This directory is ignored by Git. The command emits source fingerprints and counts for the progress record.

## Reproduce the offline checks

Install uv and FFmpeg (including ffprobe), then run from this repository:

```sh
uv sync --locked --python 3.12
uv run --locked python -m unittest discover -s tests -v
```

The tests use temporary synthetic video, mocked AWS responses and static SDK service definitions. They need no AWS account. The lockfile pins the Python packages. The hosted CI workflow runs these same tests on pushes and pull requests. To verify the frontend separately, run `npm --prefix frontend run typecheck` and `npm --prefix frontend run build`.

## Label a development recording

After consent, place the event-recorded source in the ignored `private/` directory. Make the directory locally if needed. Begin with an unedited copy so the reviewer and the pipeline will use the same playback clock.

```sh
uv run --locked python -m evaluation.annotations prepare private/dev.mp4 private/dev.labels.json
```

This creates a blank JSON sheet with the file's SHA-256 digest and playback duration. Generate a local review page from that sheet:

```sh
uv run --locked python -m evaluation.annotations edit private/dev.mp4 private/dev.labels.json
```

Open the printed file URL in a browser. Play or seek the source, mark the start and end, and add the cook's exact words or a visible action. Link related observations and record a pre-action cue window when visible. Download the edited JSON and keep it in the private folder. The page is a snapshot, so reopen the **downloaded JSON** with the edit command to resume. Each generated HTML file also contains private labels and belongs beside the recording. To validate your work, pass the downloaded JSON path to the check command below.

| Field | What the human reviewer records |
| --- | --- |
| `speech` | One object per relevant utterance with a unique `id`, the original words in `description`, and `interval` containing `start_ms` and `end_ms`. Include sensory cues. |
| `actions` | One object per visible occurrence with its own `id`, literal `description` and `interval`. Add a `cue_window` with the same bounds format only when the relevant state is visible in the same shot before onset. Optionally record an original `quantity_phrase` attributable to this action. |
| `links` | Pairs of `speech_id` and `action_id` for observed associations. Keep repeated additions distinct. More than one utterance can point to an occurrence. Leave unmatched observations in their respective lists. |
| `limitations` | Short notes on occlusion, edits, inaudible words and genuine uncertainty. |

```sh
uv run --locked python -m evaluation.annotations check private/dev.mp4 private/dev.labels.json
```

The check validates file identity, timing bounds, cue ordering and links. The reviewer determines whether a cue or link is actually correct. Keep private media, transcripts, labels and raw outputs under `private/`. Record publication permission separately before releasing a sample.

## Project references

The [master plan](docs/MASTER_PLAN.md) and the early entries in the [decision record](docs/DECISIONS.md) are pre-event planning materials. Implementation began on 17 December 2026 after the opening. Codex assisted with implementation, tests, frontend and evaluation documentation. The stack uses React, Vite, FFmpeg, boto3, Strands Agents and the other dependencies listed in the lockfiles.

## Compare the baseline and the no-agent pipeline

The [evaluation guide](evaluation/README.md) covers frozen input preparation, capture of both arms, offline scoring, human review and pooling across recordings. The test suite exercises all three arms with synthetic fixtures. The [saved replay instructions](evaluation/README.md#replay-a-saved-three-arm-fixture-without-media) reproduce the fixture comparison without AWS. Real performance results require independently labelled, consented recordings and live captures.

## Credits

See [credits and third-party notices](docs/CREDITS.md) for tools, media and bundled frontend licenses.

## Contributing

Use the [contribution guide](agents/contribution.md) and the workstream assigned in GitHub Issues.
