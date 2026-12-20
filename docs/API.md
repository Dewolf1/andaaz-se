# Local API contract

Run from the repository root with FFmpeg installed:

```sh
uv run --locked python -m backend.local_api
```

The service listens on `127.0.0.1:8765`. Run one process per data directory. The worker persists job state in SQLite and resumes interrupted jobs on restart. Files default to the ignored `private/local-api/` directory. Use this service on your own machine. For a Vite UI on loopback, proxy `/api` to `http://127.0.0.1:8765` and use relative URLs for requests and video.

| Method and path | Request and response |
| --- | --- |
| `POST /api/fixtures` | Empty body. Returns 202 with `id` and `status_url`. Queues the existing synthetic alignment run. |
| `POST /api/jobs` | Raw MP4 body with `Content-Type: video/mp4`. Returns the same 202 shape. Input limit is 150 MiB and five minutes. With no AWS configuration a valid upload ends with `aws_processing_unavailable`. With AWS enabled it queues extraction and produces the no-agent recipe. |
| `GET /api/jobs/{id}` | Returns `id`, `mode` (`fixture` or `upload`), `status` (`queued`, `processing`, `ready`, `failed`) and nullable `error`. Poll until terminal. |
| `GET /api/jobs/{id}/recipe` | A ready job returns `mode`, `media_url`, `recipe` and `alignment`. Recipe follows `evaluation.protocol.Prediction`. A non-ready job returns 409. |
| `GET /api/jobs/{id}/media` | Ready source MP4 with support for a single forward byte range. |

For upload retries, generate an `Idempotency-Key` per intended job (for example a UUID). Send the same key with the same MP4 bytes on every retry. The API returns the original job ID with 202, even after restart. Different bytes with the same key return 409 `idempotency_key_conflict`. Uploads without a key and fixture requests create separate jobs. Unknown job IDs return 404. Error responses use `{"error":"code"}`.

The queue records offline mode or a fingerprint of the AWS settings when it accepts an upload. Recovery requires matching profile name, region, bucket, prefix, model, call limit, evaluation settings and extraction revision. Interrupted uploads with missing or changed settings fail with `aws_config_changed` before any service request. This includes pending uploads from older databases. Completed jobs remain readable. Confirm approval before making a fresh submission with a new key. A matching profile name alone cannot verify the current AWS account or role.

Render the `fixture` mode as synthetic. New examples use a silent five-second animated MP4 with authored timestamps. Older saved jobs may contain a blank clip. The optional `excerpts` array supplies synthetic words with `start_ms` and `end_ms` only for the animated example. Recipe steps expose independently nullable `speech_ms`, `action_ms`, `cue_ms` and `cue_description`. Convert milliseconds to seconds when setting the player's `currentTime`. Match decisions are in `alignment`, including `uncertain_match`. The fixture worker writes the evaluator's `events.json`, `upstream.json`, `no-agent.json`, `relook.json` and `report.json` into `private/local-api/{id}/fixture/`.


## Enable the AWS worker

After approving the account, private prefix, processing geography, budget and recording consent, run:

```sh
uv run --locked python -m backend.local_api \
  --aws-profile "$AWS_PROFILE_NAME" --aws-region "$AWS_REGION_NAME" \
  --aws-bucket "$PRIVATE_BUCKET" --aws-prefix "$PRIVATE_PREFIX" \
  --aws-model "$APPROVED_MODEL_PROFILE" --aws-max-calls 2
```

The numeric option is a per-job Bedrock extraction call ceiling. Two allows one speech call and one vision batch of up to five images. Higher values sample more frames. S3 and Transcribe also consume AWS usage. The CLI creates AWS clients only when all options are supplied. Use a bucket in the Transcribe region and a least-privilege profile. Use a private bucket lifecycle rule for the job prefix. The local API does not provision AWS resources.

The worker uploads under the job ID, requests Hindi batch transcription, and calls Bedrock independently for speech and visual events. It writes private raw responses, a frozen pack, event records and the no-agent snapshot in the job directory. Restart reuses completed captures and the Transcribe job name. A lost model response before checkpointing can still incur an extra request on restart. Examples of failed job codes are `aws_service_error`, `transcription_timeout`, `invalid_extraction` and `aws_config_changed`.

The live adapter uses coarse frame observations. Cue selection uses local hard-cut detection and model-proposed pre-action observations. Mocked tests exercise service integration and do not establish model quality, permissions or real cost.

### Capture baseline and re-look

Add `--aws-evaluate` to the approved AWS launch command to capture all three arms. The existing `--aws-max-calls` controls extraction only. Evaluation can add one baseline request, up to twelve Strands model turns and up to six frame-inspection model requests per upload. Include these calls in your budget before enabling the flag. The baseline sends the full private source MP4 and the same transcript used for extraction.

The private job folder contains `baseline.json` (or `baseline-error.json` for a service failure), `no-agent.json`, `relook.json` and the original `events.json`. Actual inspected JPEGs and raw inspection observations are saved in `inspection/`. The recipe route serves the reviewed projection when available. Use the [evaluation guide](../evaluation/README.md) to score the saved captures. The evaluator includes the dense inspection requests in re-look call totals.

### Pre-action cues

When the normal frame spacing reaches two seconds, the worker targets a one-second gap between the third and fourth frames in each five-frame batch. Other gaps widen to maintain coverage without adding calls. Actual timestamps depend on the video. This sampling plan is recorded as `aws-extraction-v2` to keep older results separate during pooling.

The AWS worker detects hard cuts locally with FFmpeg and supplies shot IDs with the sampled frames. A model-proposed cue survives only if its frame is in the action's batch and shot, strictly earlier than the observed action, and no more than two seconds away. Frames with missing or ambiguous visual evidence can leave the cue null. Hard-cut detection and coarse sampling can miss transitions. Validate the selected state on real footage before presenting cue quality claims.

### Cue images for the recipe UI

Every recipe step returned over HTTP has a nullable `cue_image_url`. Render it directly as an image source when present and use `cue_description` as the alt text. Keep `cue_ms` for seeking in the original video. The relative URL uses the same `/api` development proxy as playback. The API serves only selected cues for that ready job, as JPEG with `Cache-Control: no-store`. Missing images return 404 and have a null URL in the recipe. Recreate older fixture jobs to generate their synthetic JPEGs. Saved evaluator predictions keep their existing schema.

## Estimate one smoke run offline

For #14, run this from the repository root with the locked environment installed. No recording, AWS profile or network access is needed.

```sh
uv run --locked --offline python -m backend.aws_smoke --estimate-only --aws-max-calls 2
```

The estimate covers one fresh run of up to 60 seconds. The default extraction limit allows one speech request and one vision batch. Evaluation adds one baseline request and, for up to three ambiguous cases, four model turns and two inspection requests per case. That gives **at most 21 planned model calls** (2 + 1 + 12 + 6). A clear clip can skip all 18 review calls. The live summary's `relook_model_calls` already includes `inspection_model_calls`. Add extraction, baseline and re-look once when reconciling usage.

Optionally pass `--model-call-budget N` to compare the total against a proposed call limit. Exit 1 means the plan exceeds it. Exit 0 means the calculation completed within that limit or no limit was supplied (`model_call_budget_exceeded` is then null). Exit 2 indicates invalid arguments. The estimate ignores profile and routing settings. It cannot authorize a run, verify access or enforce a spending cap.

### Private review before the live run

Keep evidence and identifiers out of GitHub. Record each item as verified, blocked or unknown. A policy review and a successful service request are separate evidence.

- [ ] Compare the approved profile's account and role with #1. Check that the private bucket and intended job prefix are correct, the bucket location matches the Transcribe region and retention is approved.
- [ ] Check the selected Bedrock model or inference profile and every possible routing destination against the approved geography. Block the handoff if any destination is unknown or outside it.
- [ ] Review access for the worker to write the source MP4 and read the transcript, Transcribe to read the source and write the result, and the role to start and poll transcription and invoke the model for extraction, baseline, review and inspection. Leave policy changes to the owner.
- [ ] Price one Hindi transcription job, model input and output (including full video for the baseline), storage of the MP4 (up to 150 MiB) and transcript, and associated requests. Record model, regional rates, assumed tokens, object sizes, retention and any unknowns privately. Include any repeated attempts separately. Check both the total and out-of-pocket limits with #1.
- [ ] Share only a redacted result or blocker on #14. After verification, send the profile name, region, model or inference profile, private bucket and prefix, and extraction and total call limits privately to #12. Wait for #1 to approve the recording, geography and spend before execution.

## Run the live AWS smoke test

Use a consented MP4 excerpt of at most 60 seconds with an audible Hindi instruction and at least one visible cooking action. Supply the approved AWS settings from the worker setup above. Run it from the repository root:

```sh
uv run --locked python -m backend.aws_smoke private/smoke.mp4 \
  --aws-profile "$AWS_PROFILE_NAME" --aws-region "$AWS_REGION_NAME" \
  --aws-bucket "$PRIVATE_BUCKET" --aws-prefix "$PRIVATE_PREFIX" \
  --aws-model "$APPROVED_MODEL_PROFILE" --aws-max-calls 2 --confirm-live-aws
```

The confirmation applies to media consent, permitted processing geography and approved spend. Live runs always enable evaluation and use the same worker as the API. Each live invocation creates a fresh job under `private/aws-smoke/` and can incur new charges. [Estimate usage and complete the private review](#estimate-one-smoke-run-offline) first.

Exit status 0 means the worker produced timestamped speech, visual events, a recipe, a parseable raw baseline result and a re-look snapshot linked to its no-agent input. The summary reports hashes, counts and the private artifact location. A failed run returns nonzero and leaves any captured evidence in the private run directory. This is a feasibility check. Human annotations and offline scoring establish accuracy separately.

For upload, transcription, extraction, baseline and re-look AWS request failures, the smoke summary identifies the stage and a safe error code. Look in the private job's `baseline-error.json`, `aws-error.json`, or `inspection/inspection-N-error.json` for the AWS error code and request ID when provided. Share only the stage and safe error code in public updates.

`inspection_model_calls` counts attempted model requests. `inspection_outcomes` counts successful rounds with validated frames, failed rounds and skipped rounds with no eligible frames. All three counts are zero if no round ran. With `--require-inspection`, at least one round must succeed, even if the reviewer ultimately abstains. With no success, a failed round produces `inspection_failed`, while no rounds or only skipped rounds produce `inspection_not_exercised`.

### Reopen an existing smoke-test job in the UI

Use the private `artifacts` path and `job_id` printed by the smoke command. On the machine holding the approved run, start the backend with the run directory (the parent of the job's artifact directory), then start the frontend.

```sh
uv run --locked python -m backend.local_api --data private/aws-smoke/run-YOUR_RUN_DIRECTORY
npm --prefix frontend run dev
```

Open `http://127.0.0.1:5173/?job=YOUR_JOB_ID` with the 32-character job ID. The app polls and fetches that existing job without creating a new upload. A ready job works with the worker's AWS configuration disabled. The synthetic demo button returns to the normal demo. Use a completed approved run and retain its original source and artifacts privately.

## Evidence review in the player

The recipe response includes a `reviews` array. Each entry has the quoted instruction, `speech_ms`, `candidate_ms`, nullable `matched_ms`, inspected `frame_count`, `outcome` and `reason`. The worker derives the summary from that job's observations, alignment and recorded Strands calls. Earlier jobs without a review return an empty array. The local illustrated example uses scripted responses and authored observations. Uploaded jobs expose their own stored results. Seeking a candidate does not change the prediction or issue another model request.
