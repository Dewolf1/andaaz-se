type Time = number | null;
export type Step = {
  instruction: string;
  speech_ms: Time;
  action_ms: Time;
  cue_ms: Time;
  cue_description: string | null;
  cue_image_url?: string | null;
};
type Ingredient = {
  name: string;
  original_phrase: string | null;
  quantity_status: "stated" | "unspecified" | "relative_estimate";
  quantity_text: string | null;
  relative_reference: string | null;
  speech_ms: Time;
  visual_ms: Time;
};
export type Result = {
  mode: "fixture" | "upload";
  media_url: string;
  recipe: {
    title: string;
    steps: Step[];
    ingredients: Ingredient[];
    uncertainties: string[];
  };
  alignment: { match_type: string }[];
  excerpts?: { text: string; start_ms: number; end_ms: number }[];
  reviews?: {
    quote: string;
    speech_ms: number;
    candidate_ms: number[];
    matched_ms: Time;
    frame_count: number;
    outcome: "resolved" | "abstained";
    reason: string;
  }[];
};
export type RequestJob = {
  file?: File;
  key?: string;
  url?: string;
  resume?: boolean;
};

export function savedJob(search: string): RequestJob | null {
  const params = new URLSearchParams(search);
  if (!params.has("job")) return null;
  const id = params.get("job") ?? "";
  if (!/^[0-9a-f]{32}$/.test(id)) {
    throw new Error("Invalid saved job link. Open a local job ID.");
  }
  return { url: "/api/jobs/" + id, resume: true };
}
export class TerminalError extends Error {}
const errors: Record<string, string> = {
  aws_processing_unavailable:
    "Cloud processing is off. The worker cannot extract a recipe from this upload.",
  aws_config_changed:
    "Processing settings changed or could not be verified. Check approval before starting a new upload.",
  duration_limit: "Choose a video no longer than five minutes.",
  recipe_unavailable: "The recipe is unavailable. Check the job again.",
  idempotency_key_conflict: "Choose the video again to start a new upload.",
  invalid_media: "Choose a playable MP4 up to five minutes long.",
  upload_size_limit: "Choose an MP4 up to 150 MiB.",
  expected_mp4: "Choose an MP4 video.",
  not_found: "This job is no longer available.",
};
async function request<T>(
  url: string,
  signal: AbortSignal,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const Failure =
      [400, 404, 413, 415].includes(response.status) ||
      data?.error === "idempotency_key_conflict"
        ? TerminalError
        : Error;
    throw new Failure(
      errors[data?.error] ??
        data?.error ??
        "Check that the local worker is running.",
    );
  }
  return data;
}
export async function run(
  job: RequestJob,
  signal: AbortSignal,
  update: (message: string) => void,
) {
  const { file, key } = job;
  if (!job.url) {
    const created = await request<{ id: string; status_url: string }>(
      file ? "/api/jobs" : "/api/fixtures",
      signal,
      {
        method: "POST",
        body: file,
        headers: file
          ? { "Content-Type": "video/mp4", "Idempotency-Key": key! }
          : undefined,
      },
    );
    if (
      !/^[0-9a-f]{32}$/.test(created.id) ||
      created.status_url !== "/api/jobs/" + created.id
    )
      throw new Error("The worker returned an invalid job URL.");
    job.url = created.status_url;
  }
  const url: string = job.url;
  while (!signal.aborted) {
    const state = await request<{
      id: string;
      mode: Result["mode"];
      status: string;
      error: string | null;
    }>(url, signal);
    if (
      url !== "/api/jobs/" + state.id ||
      !["upload", "fixture"].includes(state.mode) ||
      (!job.resume && state.mode !== (file ? "upload" : "fixture"))
    )
      throw new Error("Unexpected job source.");
    if (state.status === "failed")
      throw new TerminalError(
        (state.error && errors[state.error]) ||
          "Processing failed. " + (state.error ?? ""),
      );
    if (state.status === "ready") {
      const data = await request<Result>(url + "/recipe", signal);
      if (data.mode !== state.mode)
        throw new Error("Unexpected recipe source.");
      if (
        data.media_url !== url + "/media" ||
        typeof data.recipe?.title !== "string" ||
        !Array.isArray(data.recipe?.steps) ||
        !Array.isArray(data.recipe.ingredients) ||
        !Array.isArray(data.recipe.uncertainties) ||
        !Array.isArray(data.alignment)
      )
        throw new Error("The worker returned an incomplete recipe.");
      if (!data.recipe.steps.length)
        throw new TerminalError("No cooking steps were found.");
      const validTime = (ms: Time) =>
        ms === null || (Number.isSafeInteger(ms) && ms >= 0);
      if (
        data.reviews !== undefined &&
        (!Array.isArray(data.reviews) ||
          data.reviews.some(
            (review) =>
              typeof review?.quote !== "string" ||
              !Array.isArray(review.candidate_ms) ||
              !review.candidate_ms.every((ms) => ms != null && validTime(ms)) ||
              review.speech_ms == null ||
              !validTime(review.speech_ms) ||
              !validTime(review.matched_ms) ||
              !Number.isSafeInteger(review.frame_count) ||
              review.frame_count < 0 ||
              !["resolved", "abstained"].includes(review.outcome),
          ))
      )
        throw new Error("Invalid evidence review.");
      for (const step of data.recipe.steps) {
        if (
          typeof step?.instruction !== "string" ||
          ![step.speech_ms, step.action_ms, step.cue_ms].every(validTime)
        )
          throw new Error("Invalid recipe step.");
        if (
          step.cue_image_url &&
          (!step.cue_image_url.startsWith(url + "/cues/") ||
            !/^[0-9]{1,9}\.jpg$/.test(
              step.cue_image_url.slice((url + "/cues/").length),
            ))
        )
          step.cue_image_url = null;
      }
      return data;
    }
    if (!["queued", "processing"].includes(state.status))
      throw new Error("Unknown worker status.");
    update(
      state.status === "queued" ? "Queued for processing" : "Processing video",
    );
    await new Promise((resolve) => setTimeout(resolve, 850));
  }
  throw signal.reason;
}
