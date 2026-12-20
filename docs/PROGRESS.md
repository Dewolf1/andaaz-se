# M0 progress

## 17 December 2026 · Offline review screen

Built a local editor for original utterances, visible actions, cue windows and speech/action links. Starting from revision `b8b5da7`, generated a temporary two-second synthetic MP4 and used `python -m evaluation.annotations prepare` and `edit` to open a review sheet. A local headless Chrome run tested playback timestamps, rejection of a late cue, link creation, duplicate prevention, JSON download and layout at 375 px. Artifact references are `evaluation/editor.html` and the edit command in the README. This is offline tooling verification. Real annotation and the live M0 gate still require the inputs recorded below.

## 17 December 2026, event kickoff

Started the fresh local repository at approximately 12:36 IST. The verified kickoff time is after the event opening. The first implementation commit contains the locked environment, local annotation utility, offline checks and CI definition. No remote repository or hosted CI execution has been established.

| Command | Observed outcome |
| --- | --- |
| `git -C andaaz-se init -b main` from the planning workspace | Initialized a fresh event repository. |
| `UV_CACHE_DIR=/tmp/andaaz-m0-uv uv sync --python 3.12` | Downloaded public dependencies after the sandbox DNS restriction was cleared for this command. CPython 3.12.12, uv 0.12.10, boto3/botocore 1.45.2, Strands 1.70.0 and Pydantic 2.14.4. Artifact: `uv.lock`. |
| `UV_CACHE_DIR=/tmp/andaaz-m0-uv uv run --locked --offline python -m unittest discover -s tests -v` | Four tests passed after correcting boto3 client cleanup. Covers SDK operation names and provider construction, delayed and unmatched observations, invalid labels, and the annotation CLI with temporary synthetic media. Artifact: `tests/test_m0.py`. |
| `ffprobe -version` | FFmpeg/ffprobe n9.0.1 available. Actual phone-video timing and orientation still require a real recording. |
| `uv run --locked python -c 'import boto3; print(len(boto3.Session().available_profiles))'` | Local SDK profile inventory returned zero. No account identity or service permission was verified. |

**Live gate open.** The workspace contains no supplied cooking recording or gold labels. AWS identity, private bucket/prefix, usage and out-of-pocket caps, approved processing geography and consent scope are pending. No service calls, model outputs, baseline predictions, AWS usage measurements or benchmark scores have been recorded.

**Clean-checkout verification.** Tested revision `23adb48` in a fresh local clone using `UV_CACHE_DIR=/tmp/andaaz-m0-uv uv sync --locked --offline --python 3.12` followed by the offline test command above. All four tests passed with the locally cached packages.

**Next action.** Once a consented recording is supplied, prepare and check development annotations using the [README](../README.md). This can proceed independently of AWS access. With authorized access and a budget, verify identity and the chosen profile, then run private S3, Hindi batch transcription, Nova image/video, a Strands tool round-trip and the single-prompt baseline. Preserve private raw outputs and record redacted references, actual timings and measured usage here.

## Offline baseline and no-agent evaluation

From revision `a4d611a`, added a versioned baseline prompt, frozen whole-video/ASR request, raw-response adapter, pre-relook snapshot adapter, deterministic scorer, optional human-review scoring and pooling. Local verification used `uv run --locked --offline python -m unittest discover -s tests -v` with the project environment. Eight tests passed, including an end-to-end synthetic comparison, provenance rejection, scorer edge cases and repeatable report generation. See the [evaluation guide](../evaluation/README.md) and `tests/test_comparison.py` for the runnable fixture. Test inputs and responses were synthetic. No AWS request or real evaluation was performed. Next, collect independent human labels, record the first approved ASR and visual run, and connect the real pre-relook producer to the capture contract.

## Synthetic no-agent alignment

From revision `b0ab8b5`, implemented deterministic alignment, source bounds and quote validation, constrained cue projection, and evaluator-compatible snapshot generation in `backend/no_agent.py`. Ran `python -m evaluation.run_alignment_fixture` in the locked environment. The fixture scorer observed three of three expected links, one explicit abstention, zero wrong links and one of one annotated cue windows hit. The different-shot cue was omitted. Evidence artifacts are `upstream.json`, `no-agent.json` and `report.json` from the fixture command documented in the [evaluation guide](../evaluation/README.md). These are regression results on authored events. AWS, live extraction, genuine cooking footage and baseline comparison are pending.

## Offline Strands re-look

From revision `2df23c0`, added the bounded Strands tool loop and deterministic proposal validation in `backend/relook.py`. The ambiguous carrot fixture invoked the inspection tool, returned two plausible frames, recorded an explicit abstention and retained the no-agent prediction. Tests also exercised a forced unsupported choice, distinguishing evidence, an out-of-window request and the model turn ceiling. Run `uv run --locked --offline python -m unittest discover -s tests -v` in the locked environment. Artifact references are `tests/test_relook.py` and the [evaluation guide](../evaluation/README.md). No AWS calls or live frame extraction were performed. Live integration requires the approved model and an inspector tied to the approved recording and its timestamps.

## Re-look arm evaluation

From revision `8d704e1`, extended the evaluator with an optional re-look arm and paired gain reports. The fixture with two plausible carrot actions stayed at three of three annotated links in both arms, with one abstention each. The separate clear-evidence fixture added a fourth gold link. The no-agent arm recovered three of four links and abstained once. Re-look recovered four of four with zero abstentions and zero wrong links. Both fixtures ran through the scripted Strands loop and evaluator. The test verifies pairing, pooling, three-arm output and rejection of edited projections. Run `uv run --locked --offline python -m unittest discover -s tests -v`. See `tests/test_relook.py` and the [evaluation guide](../evaluation/README.md). These are synthetic regression results. Live footage and AWS execution remain pending.

## Issue 3 · Independent evaluation and release preparation

At revision `4257640`, the source annotation procedure and fully reviewed three-arm replay command are in [the rubric](../evaluation/RUBRIC.md). The [release draft](../evaluation/RELEASE.md) identifies the shots, evidence and permissions needed for a 2:50 edit. No recording was supplied for this milestone. Zero real recordings have been evaluated here. No real failure case, measured AWS usage, excerpt clearance or signed-out demo check is available.

Fresh local checkout from PowerShell:

```powershell
git clone --quiet --no-local --branch codex/issue-3-evaluation-release . "$env:TEMP/andaaz-issue3-4257640"
Set-Location "$env:TEMP/andaaz-issue3-4257640"
git rev-parse HEAD
git status --porcelain
git diff --check HEAD^ HEAD
git diff --exit-code HEAD^ HEAD -- backend 'evaluation/*.py' tests .github/workflows pyproject.toml uv.lock
uv run --offline --locked python -m unittest discover -s tests -v
```

The clean checkout resolved to `4257640b7f32a81340f9dbff8dd8adee3f397dc1`. The status and diff checks passed. The offline test command stopped before discovery because this Windows host lacked Python 3.12. The unchanged evaluator, fixtures and lockfile passed the [base revision's CI workflow](https://github.com/Dewolf1/andaaz-se/actions/runs/50050362493) at `459610e`. The [PR workflow at 4257640](https://github.com/Dewolf1/andaaz-se/actions/runs/50053538262) reported `action_required`. These checks concern synthetic fixtures only.

Next, obtain the private consented development source, label and freeze it before opening predictions, and reserve separate recordings if available. The AWS owner supplies the saved captures and usage. The UI owner supplies the source-linked workflow. Confirm excerpt permissions with Dewolf1 before editing the public demo.

## Issue 1 local API and worker

Added a loopback HTTP API and SQLite-backed single worker. The fixture endpoint runs the existing deterministic pipeline and serves recipe, source playback and evaluator artifacts. Uploads accept bounded MP4 bytes and validate locally. Live AWS execution remains pending and returns an explicit status. See the [shared API contract](API.md). The HTTP integration test exercises queue completion, timestamps, byte ranges, origin checks and invalid upload behavior.

## Issue 1 AWS worker adapter

Wired opt-in S3 upload, Hindi batch Transcribe, FFmpeg frame extraction and independent Bedrock extraction into the existing local worker. The mocked test exercises the actual worker and FFmpeg and verifies checkpoint reuse, timestamps and the no-agent result. See [the API contract](API.md) for launch settings. Live AWS calls, usable model outputs, consented recording and spend validation remain pending.

## Issue 1 baseline and Strands inspection

Added opt-in worker evaluation with `--aws-evaluate`. The worker captures the first baseline response for the frozen video and transcript, branches re-look from the no-agent snapshot, and stores private inspection frames and responses. The evaluator includes inspection calls in added usage. The integration test uses FFmpeg on the synthetic carrot fixture, mocked Bedrock responses and a scripted Strands model to verify the tool loop, abstention and artifact reuse. Live input, AWS access and the first consented run remain pending.

## Issue 1 pre-action cue selection

Added FFmpeg hard-cut detection, shot IDs and a deterministic timing and same-shot filter for Bedrock-proposed cues. The mocked AWS worker test uses a synthetic video with a detectable cut. It verifies that a same-shot earlier candidate is retained and that later and cross-cut candidates are omitted from the final recipe. Real-video cue usefulness and missed-cut behavior remain pending.

## Issue 1 upload retry safety

Added optional upload idempotency keys to the shared API. SQLite maps each key and source digest to one job using the same transaction that queues it. Offline integration tests cover HTTP replay and conflicts, concurrent retries and reuse after worker restart. Live AWS execution remains pending.

## Issue 1 cue images in the local API

Added nullable cue image URLs to served recipe steps and a job-scoped JPEG route. The offline HTTP test fetches the synthetic cue and verifies null and 404 behavior for unavailable cues. The mocked AWS worker test checks that image lookup returns the actual selected sampled JPEG. Saved evaluation artifacts retain their original schema.

## Issue 3 · Completed offline verification

A fresh Windows checkout of upstream merge `ddbcce8` passed all 19 tests. A second fresh checkout of `9eb7768` passed all 20 tests in 15.526 seconds, including replay of the saved synthetic three-arm comparison. The checkout was clean afterward. Both runs used CPython 3.12.16 with the locked dependencies and FFmpeg Essentials 9.0.2 on PATH.

```powershell
git clone --no-local --branch codex/issue-3-offline-verification . "$env:TEMP/andaaz-offline-9eb7768"
Set-Location "$env:TEMP/andaaz-offline-9eb7768"
$env:PATH = (Get-ChildItem "$env:LOCALAPPDATA/Microsoft/WinGet/Packages/Gyan.FFmpeg*" -Recurse -Filter ffmpeg.exe).DirectoryName + ';' + $env:PATH
uv sync --locked --offline --python 3.12
uv run --locked --offline python -m unittest discover -s tests -v
git status --porcelain
```

The [saved report](../evaluation/fixtures/clear/expected.json) contains the frozen fixture inputs' hashes, counts, synthetic semantic reviews and local re-look timing. The [replay instructions and failure case](../evaluation/README.md#replay-a-saved-three-arm-fixture-without-media) describe its limits. Live recording annotation, AWS usage, publication clearance and demo verification are deferred at the operator's request. Resume with source-only annotation when the operator supplies the private recording and consent scope.

## Recipe source navigation fix

From merged UI revision `09c75cc`, reproduced a source-switch regression using intercepted synthetic responses in headless Chrome. Returning from step six of an uploaded recipe to the five-step demo failed to render demo step one with the original component. Keying the recipe view by its media URL resets the selected step and guided state for each source.

`npm --prefix frontend run typecheck` and `npm --prefix frontend run build` passed. The targeted browser check passed at 375 px and 1366 px with no page errors after the fix. The same check failed against the original code. The persistent regression is included in `frontend/browser-check.js`, using its existing successful-upload fixture. This is local synthetic verification. The real recording and demo checks remain pending under issue #3.

At revision 1b07994, the required backend command, python -m unittest discover -s tests -v, also passed all 20 tests in 45.415 seconds using the locked temporary Python environment with FFmpeg on PATH.

## Issue 1 repeatable AWS smoke test

Added `python -m backend.aws_smoke` using the same worker and AWS configuration as the local API. The command requires explicit live confirmation, verifies private artifacts and emits counts and hashes suitable for a redacted progress note. The offline integration test verifies the command with mocked S3, Transcribe and Bedrock, plus the confirmation and required-inspection failure paths. See the [runbook](API.md). Live execution awaits approved inputs.

## 19 December · Integrated offline quickstart

From merged main revision `b156394`, checked the public README against the merged worker and frontend. Ran `UV_CACHE_DIR=/tmp/andaaz-m0-uv uv run --locked --offline python -m unittest discover -s tests -v` with loopback enabled: all 21 tests passed. Ran `npm --prefix frontend ci`, `npm --prefix frontend run typecheck` and `npm --prefix frontend run build`: all passed. Started local API and Vite in temporary processes and checked the fixture job, recipe JSON, cue JPEG and 206 byte-range playback through Vite's proxy. An initial request reached the proxy before the backend started; the readiness-aware rerun passed. The temporary processes and data were cleaned up. This is integrated synthetic verification. Live cooking footage and AWS checks remain open.

## 19 December · Demo and submission rehearsal

Starting from merged revision `8acac03`, updated the [demo and writeup draft](../evaluation/RELEASE.md) to match the verified frontend controls and current consent and live-run status. Added a report-driven comparison card that displays denominators, explicit synthetic provenance, missing measurements and additional re-look work. Verified the offline fixture render and reviewed a local Chrome screenshot. Ran the locked offline suite with loopback enabled using `uv run --locked --offline python -m unittest discover -s tests -v`; all 24 tests passed. No live footage or AWS service data was used. The final cut, scores and submission are pending issues #1, #3, #12, #13 and #14.

## 19 December · Reopen the measured recipe for the demo

From merged revision `1006312`, added a local `?job=<id>` frontend entry point and runbook steps for opening a completed smoke job using its private data directory. This allows the demonstration to use the same artifacts as the evaluated run. Verified `npm --prefix frontend run typecheck`, `npm --prefix frontend run build` and the complete `frontend/browser-check.js` suite using local API, Vite, Playwright and Chrome. Browser discovery of a real synthetic fixture and a simulated saved upload passed, including refresh, source switching, cue decoding and rejection of invalid links; no POST was issued while reopening those jobs. Ran `uv run --locked --offline python -m unittest discover -s tests -v` with loopback enabled; 24 tests passed. The live measured job and final demo remain pending.

## Issue 13 frontend verification, 18 December 2026

Tested the working tree based on `b15639441e12d9fd762b2c85c1287e9f1682f53c` on Windows with Node 22.14, Python 3.12.10, FFmpeg and headless Edge. The existing recipe player and Vite proxy were retained.

| Check | Result | Evidence |
| --- | --- | --- |
| Backend | PASS | 21 offline tests in 25.874 s, AWS services mocked |
| TypeScript and production bundle | PASS | tsc and Vite completed |
| Local API with synthetic media | PASS | Fixture POST, status polling, ready recipe, JPEG 200 and MP4 206. Raw generated MP4 upload reached the expected cloud-disabled failure at both widths. |
| Independent seeks | PASS | Synthetic speech 100 ms, action 600 ms and paused cue 500 ms. Missing speech and missing action disabled their own controls. |
| Simulated upload success | PASS | Intercepted 503 then retry with the same key, queued, processing, ready and playback using worker fixture media |
| Cues and uncertainty | PASS | JPEG decoded, null and 404 image fallbacks retained seeking, unspecified and estimated amounts labeled, duplicate warnings collapsed |
| Source change | PASS | Simulated upload step six to demo step one, guided mode cleared, demo image decoded and playback paused at zero |
| Responsive layout | PASS | Fixture at 1366 x 850 and 375 x 850 without horizontal overflow. Simulated success ran at 375 px. |
| Approved live recording | NOT RUN | No AWS calls or approved live evidence. Real extraction, speech accuracy and cue relevance remain unverified. |

Commands from the repository root after dependency installation

```powershell
.venv/Scripts/python.exe -m unittest discover -s tests -v 2> frontend/output/tests.log
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build
git diff --check
Set-Location frontend
ffmpeg -loglevel error -f lavfi -i color=size=320x180:duration=1 -f lavfi -i anullsrc -shortest output/playwright/sample.mp4
node output/check.mjs
```

The local-only Playwright runner started Vite and the worker with `--data private/issue13b` and no AWS options, then ran [browser-check.js](../frontend/browser-check.js). For a fresh checkout use the [browser instructions](../frontend/README.md). Local screenshots are in `frontend/output/playwright/1366.png` and `375.png`. An initial assertion incorrectly assumed the sugar step lacked an action. Its action is at 3800 ms, so the missing-action case now uses an explicit simulated null.

Next, verify an approved recording against independent annotations once geography, consent, spend and AWS access are explicitly authorized.

## Issue 13 verification report, 19 December 2026

Tested the local working tree on issue/13-recipe-experience at b15639441e12d9fd762b2c85c1287e9f1682f53c. Integrated the saved-job frontend behavior and checks from origin/main (8cba328) without rebasing the dirty checkout. Backend results cover this branch only.

| Local or synthetic check | Result | Observed evidence |
| --- | --- | --- |
| Offline backend | PASS | 21 tests in 22.529 seconds, including mocked cloud adapters |
| TypeScript and production build | PASS | tsc and Vite succeeded |
| Local API and generated media | PASS | Fixture creation 202, polling and recipe 200, JPEG 200 and MP4 range 206. Raw generated MP4 uploads reached the expected cloud-disabled failure at both widths. |
| Saved jobs | PASS | Reopening and refreshing a local fixture issued no POST. Intercepted saved upload opened correctly. Invalid ID rejected without submission. |
| Simulated upload and recovery | PASS | 503 retry reused the same upload key. Queued and processing states appeared. A recipe 409 retried via status and loaded the ready recipe. |
| Independent seeks | PASS | Speech 100 ms, action 600 ms, cue 500 ms. Missing speech and action disabled their respective controls. |
| Cues and amounts | PASS | Synthetic blank JPEG decoded. Separate 404 and null images retained paused cue seeking. Unspecified amounts, deduplicated warnings and a simulated estimate with its reference appeared. |
| Source switch | PASS | Guided step six to demo step one restored the demo cue, exited guided mode and paused at zero. |
| Layout | PASS | No horizontal overflow for the fixture and simulated upload at 1366 x 850 and 375 x 850 in headless Edge. |

**Approved live verification — NOT RUN.** No approved recording was processed or evaluated. No AWS calls were made. Successful upload extraction was simulated. Actual audio/action alignment, visual cue relevance and quantity accuracy remain open. Next, compare an authorized saved job with independent annotations.

Commands from the project root in PowerShell

~~~powershell
$env:AWS_EC2_METADATA_DISABLED='true'
.venv/Scripts/python.exe -m unittest discover -s tests -v
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build
Set-Location frontend
node output/verify13.mjs
Set-Location ..
git diff --check
~~~

The ignored local runner launched Vite, Edge and a new isolated worker directory with no AWS options. It reused the generated sample from the previous run. See [browser-check.js](../frontend/browser-check.js) and the [fresh checkout instructions](../frontend/README.md). Local screenshots are frontend/output/playwright/1366.png and 375.png. The first browser run intercepted the valid first cue while testing a 404. Targeting only the second cue fixed the test and the full rerun passed.

## Issue 13 PR verification, 20 December 2026

Reapplied the frontend changes from 9f38e48 on upstream 8cba328. Repeated the 19 December commands above with AWS disabled. All 24 backend tests passed in 12.311 seconds. TypeScript, Vite, diff checks and Edge desktop, mobile and simulated upload checks passed. Approved live verification remains pending.

## Issue 14 offline smoke usage estimate, 20 December 2026

From `5eb7b52`, added an [offline estimate and private review checklist](API.md#estimate-one-smoke-run-offline). The estimator reads the worker's review limits and exits before opening media or building an AWS adapter. Live execution requires the full `--confirm-live-aws` flag. No AWS requests or media uploads were made.

```powershell
$env:AWS_EC2_METADATA_DISABLED='true'
.venv/Scripts/python.exe -m backend.aws_smoke --estimate-only --aws-max-calls 2 --model-call-budget 21
.venv/Scripts/python.exe -m backend.aws_smoke --estimate-only --model-call-budget 20
.venv/Scripts/python.exe -m unittest discover -s tests -v
git diff --check
```

Both examples estimated up to 21 model calls, one transcription job and two S3 objects. The example limit of 21 returned 0 and 20 returned 1 as expected. All 27 offline tests passed in 12.851 seconds. See `tests/test_aws_smoke.py` for boundary, redaction and mixed-mode checks.

**Live readiness remains unverified.** The example limits are synthetic. Obtain the approved configuration and spending limits from #1, verify identity, permissions, location and routing privately, and compare expected costs before the handoff to #12.

## 20 December · Deadline readiness and offline release finish

Starting from main revision `5eb7b52`, reviewed all five open issues and recent verification comments. Issues #3 and #13 have completed offline work but their live recording acceptance remains outstanding; #1, #12 and #14 remain dependent on consent and approved AWS inputs. Posted deadline and dependency handoffs on each issue. Added the [credits record](CREDITS.md), original notice texts for bundled frontend dependencies and a clearly synthetic fallback rehearsal plan in [release notes](../evaluation/RELEASE.md). Ran `npm --prefix frontend run typecheck` and `npm --prefix frontend run build`, then verified that the built third-party notice matches the source file. Replayed the saved three-arm fixture using the documented comparison command, generated the HTML card, and verified equality with the committed expected JSON. Ran `uv run --locked --offline python -m unittest discover -s tests -v` with loopback enabled; all 24 tests passed. No actual cooking recording or paid service call was used.

## Issue 3 synthetic rehearsal, 20 December

At upstream revision `fbe414b`, ran `python -m unittest discover -s tests -v` in the locked Python 3.12 environment. All 27 tests passed in 26.213 seconds. Ran `python -m backend.local_api --data private/issue3-rehearsal/jobs` with AWS disabled, served the frontend using `node node_modules/vite/bin/vite.js --port 5181` from frontend, and generated the card with `python -m evaluation.demo_card evaluation/fixtures/clear/expected.json --out private/issue3-rehearsal/card.html`. Captured five captioned views of the UI and card and one view of the actual offline test summary. No private footage appears in the captures.

Exported from the repository root with `ffmpeg -v error -framerate 1/8 -i private/issue3-rehearsal/%d.png -vf fps=24 -c:v libx264 -pix_fmt yuv420p -movflags +faststart evaluation/synthetic-rehearsal.mp4`. Verified all frames decoded with `ffmpeg -v error -xerror -i evaluation/synthetic-rehearsal.mp4 -f null -`. ffprobe reported 48.000 seconds and 527893 bytes. The public repo opened in a fresh signed-out Chrome context with HTTP 200. See [release status](../evaluation/RELEASE.md#synthetic-rehearsal-and-current-status). Next action is independent source annotation upon receipt of the consented excerpt, followed by scoring the #12 handoff and verifying the final permitted demo.

## Issues 22–26, offline regression checks, 20 December 2026

Based on `d502f99`. All 32 Python tests passed in 14.009 seconds. TypeScript, Vite, formatting, diff checks and headless Edge checks passed. All service responses were mocked. No recording or live AWS access was used.

| Issue | Observed result |
| --- | --- |
| #22 | An offline upload resumed under cloud settings made zero adapter calls. Changed or missing settings blocked recovery, matching settings resumed, and same-key retries returned the original job. |
| #23 | Required inspection failed on a mocked service error and invalid frame IDs. A valid inspection followed by abstention passed. A skipped round made no inspection request. |
| #24 | The 60-second synthetic 10 fps clip produced five frames, one eligible pair at 29.8 and 30.8 seconds and one JPEG with two extraction requests. Actual cue usefulness remains untested. |
| #25 | At a shared speech timestamp, the audio-only step retained its own quote and no milk estimate. Browser checks covered the fixture and simulated upload at 1366 and 375 px. |
| #26 | Pooling the saved clear fixture and rendering the card preserved model calls of 1, 0 and 3. Missing elapsed times remained unavailable. |

Commands from the repository root in PowerShell

```powershell
$env:AWS_EC2_METADATA_DISABLED='true'
.venv/Scripts/python.exe -m unittest discover -s tests -v
git diff --check
Set-Location frontend
node_modules/.bin/prettier.cmd --check --end-of-line auto src/main.tsx src/api.ts browser-check.js
npm.cmd run typecheck
npm.cmd run build
node output/verify13.mjs
```

The ignored Windows runner invokes [browser-check.js](../frontend/browser-check.js) against Vite and a local worker with AWS disabled. See the [frontend instructions](../frontend/README.md) for a fresh checkout. Next, verify identity and permissions privately under #14 and check real cue relevance only after #1 approval.

## Issue #13, upload consent and playback recovery, 20 December 2026

Tested revision `2e4aca1` on base `ac0b40f`. All 32 backend tests, TypeScript, production build, Prettier and whitespace checks passed.

| Check | Result |
| --- | --- |
| Synthetic upload in Edge at 1366 and 375 px | Pass. Replacing an MP4 with another recording of the same name cleared permission and disabled Create recipe until permission was confirmed again. |
| Simulated saved upload at 375 px | Pass. The initial media request and a Play retry returned HTTP 503. After recovery, Retry video started within 100 ms of step 2's timestamp and kept guided mode active. The page fetched the recipe once and created no job. |
| Approved live recipe | Pending the handoff from #12. No AWS calls or private recordings were used. Repeat the #13 checklist with the approved job and share redacted results with #3. |

PowerShell commands from the repository root

```powershell
$env:AWS_EC2_METADATA_DISABLED='true'
.venv/Scripts/python.exe -m unittest discover -s tests -v
git diff --check
Set-Location frontend
node_modules/.bin/prettier.cmd --check --end-of-line auto src/main.tsx browser-check.js
npm.cmd run typecheck
npm.cmd run build
node output/verify13.mjs
```

The local Edge runner executes the tracked [browser checks](../frontend/browser-check.js) with cloud processing disabled. The [frontend README](../frontend/README.md#browser-checks) describes how to run them from a clean checkout.

## Complete frame inspection responses

On base `9b789c0`, added mocked smoke regressions for an empty answer and an answer that omits one of two requested frame IDs. Both originally exited successfully. Require every requested ID and preserve explicit null for an unidentifiable ingredient. Raw responses and attempted call counts are retained. With FFmpeg on PATH, `uv sync --locked --offline --python 3.12`, `uv run --locked --offline python -m unittest discover -s tests -v` (32 tests, 34.929 seconds), and `git diff --check` passed after the fix. Live verification remains in #12.

## AWS smoke failure diagnostics

From `0c6ada9`, reproduced a mocked Bedrock baseline denial that returned only `artifact_verification_failed` and lost the AWS request ID. The smoke runner now reports the baseline stage. It also reports service failures during upload, transcription, extraction and re-look, and records failed inspection requests. AWS codes and request IDs stay in private job artifacts. The regression exercises baseline, upload and inspection failures and checks the summary excludes those details. With FFmpeg on PATH, `uv sync --locked --offline --python 3.12`, `uv run --locked --offline python -m unittest discover -s tests -v` (32 passed in 37.262 seconds), and `git diff --check` passed. Live AWS verification remains in #12.

## 20 December 2026 · Issue 3 illustrated player and Strands review

On base `26d1073`, implemented the illustrated fixture and local Strands replay in `1fdd9bf`. Follow-up player checks keep the paused play control away from the pan. The initial restricted run failed on socket-dependent tests. With loopback enabled, `AWS_EC2_METADATA_DISABLED=true .venv/bin/python -m unittest discover -s tests -v` passed 32 tests including the actual fixture API, two candidate times and an abstention. `npm --prefix frontend run typecheck`, `npm --prefix frontend run build` and `git diff --check` passed. Ran `.venv/bin/python -m backend.local_api --data private/submission/qa` and `npm --prefix frontend run dev -- --host 127.0.0.1 --strictPort` with the repository's `frontend/browser-check.js` via a local Playwright runner. Chrome passed at 1366 and 375 px including the word, cue and candidate seeks, simulated upload retry and saved-job recovery. Screens are under ignored `frontend/output/playwright/`.

The synthetic tool loop used authored observations and a scripted model. The real AWS path remains with #14 and #12. No family recording or live accuracy result was used. Next, verify the narrated release, public repository and signed-out YouTube link before submitting.

## 20 December 2026 · Narrated release

Captured the local React player from revision `4c80339` during a passing Chrome run of `frontend/browser-check.js`. The browser recording uses only the team's illustrated timing scenario. The local Strands review inspected two authored observations and abstained. The film also shows the separate regression with a distinguishing observation, including the remaining wrong instruction. [Submission writeup](../evaluation/SUBMISSION.md) · [Film](../evaluation/andaaz-se-winter-hacks.mp4) · [Timed captions](../evaluation/andaaz-se-winter-hacks.srt) · [Production credits](CREDITS.md)

`ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,duration,nb_frames -of compact evaluation/andaaz-se-winter-hacks.mp4` measured 112.8 seconds, 1440×810, H.264 and AAC. `ffmpeg -v error -xerror -i evaluation/andaaz-se-winter-hacks.mp4 -f null -` exited 0. `ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of compact evaluation/andaaz-se-winter-hacks.srt` returned 21 captions. Reviewed the source jumps, narration, scope labels and closing frame. SHA-256 begins `d408b762e116f57a`. Next, publish the final YouTube link, verify signed-out playback and confirm the single team entry. Cloud usage and real-recording performance remain unverified.

## 20 December 2026 · Issue 3 README demo

Revision `ff53aa4` on `e013527` links the [YouTube demo](https://youtu.be/IgKy8Zfev-c), [Winter Cut](../evaluation/Winter-Cut.mp4) and [40 captions](../evaluation/Winter-Cut.srt) from `ae6314d`. The signed-out response to `curl.exe -sSL 'https://www.youtube.com/watch?v=IgKy8Zfev-c'` reported OK and 168 seconds. The thumbnail matches the closing sequence. The synthetic demo uses mocked AWS calls.

Local checks passed. `uv sync --locked --python 3.12` and `uv run --locked python -m unittest discover -s tests -v` ran 32 tests in 20.668 seconds. `ffmpeg -v error -xerror -i evaluation/Winter-Cut.mp4 -f null -` decoded the full film. `ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of compact evaluation/Winter-Cut.srt` returned 40. `git diff --cached --check` passed. Next, review the README and confirm signed-out browser playback before submission.
