import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CookingPot,
  Upload,
  ChevronRight,
  ChevronLeft,
  AudioLines,
  Eye,
  Scan,
  Flag,
  Play,
  Pause,
  Lightbulb,
  LoaderCircle,
  ArrowLeft,
  Clock3,
  ListOrdered,
  TriangleAlert,
  Check,
  Volume2,
  VolumeX,
  Maximize,
} from "lucide-react";
import {
  run,
  savedJob,
  TerminalError,
  type Step,
  type Result,
  type RequestJob,
} from "./api";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "./style.css";

function App() {
  const [result, setResult] = useState<Result>();
  const [upload, setUpload] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<Error>();
  const current = useRef<AbortController | null>(null);
  const last = useRef<RequestJob>({});
  const demo = useRef<Result | null>(null);
  async function start(job: RequestJob) {
    current.current?.abort();
    const controller = (current.current = new AbortController());
    last.current = job;
    setResult(undefined);
    setUpload(false);
    setError(undefined);
    setStatus(
      job.url
        ? "Checking status"
        : job.file
          ? "Uploading video"
          : "Opening synthetic demo",
    );
    try {
      const data = await run(job, controller.signal, (message) => {
        if (!controller.signal.aborted) setStatus(message);
      });
      if (controller.signal.aborted) return;
      if (data.mode === "fixture") demo.current = data;
      setResult(data);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e : new Error("Connection failed"));
    }
  }
  function clearSavedLink() {
    const url = new URL(window.location.href);
    if (url.searchParams.has("job")) {
      url.searchParams.delete("job");
      window.history.replaceState(null, "", url);
    }
  }
  useEffect(() => {
    try {
      start(savedJob(window.location.search) ?? {});
    } catch (e) {
      clearSavedLink();
      setError(
        new TerminalError("Invalid saved job link. Open a local job ID."),
      );
    }
    return () => current.current?.abort();
  }, []);
  function back() {
    clearSavedLink();
    current.current?.abort();
    setUpload(false);
    setError(undefined);
    last.current = {};
    if (demo.current) setResult({ ...demo.current });
    else start({});
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <CookingPot size={34} />
            Andaaz Se
          </div>
          {upload || result?.mode === "upload" || last.current.resume ? (
            <button onClick={back}>
              <ArrowLeft />
              Synthetic demo
            </button>
          ) : (
            <button
              className="solid"
              onClick={() => {
                clearSavedLink();
                current.current?.abort();
                setResult(undefined);
                last.current = {};
                setUpload(true);
              }}
            >
              <Upload />
              Upload video
            </button>
          )}
        </div>
      </header>
      <main className="wrap">
        {upload ? (
          <UploadForm submit={start} />
        ) : result ? (
          <Recipe key={result.media_url} data={result} />
        ) : (
          <section className="panel center" role="status">
            {error ? (
              <>
                <TriangleAlert />
                <h1>Recipe unavailable</h1>
                <p>{error.message}</p>
                {error instanceof TerminalError ? (
                  last.current.file ? (
                    <button onClick={() => setUpload(true)}>
                      Choose another video
                    </button>
                  ) : (
                    <button onClick={back}>Restart demo</button>
                  )
                ) : (
                  <button onClick={() => start(last.current)}>Retry</button>
                )}
                {last.current.file && (
                  <button onClick={back}>Synthetic demo</button>
                )}
              </>
            ) : (
              <>
                <LoaderCircle className="spin" />
                <h2>{status}…</h2>
                {last.current.file && (
                  <button onClick={back}>Leave job and view demo</button>
                )}
              </>
            )}
          </section>
        )}
      </main>
    </>
  );
}
function UploadForm({ submit }: { submit: (job: RequestJob) => void }) {
  const [file, setFile] = useState<File>();
  const [consented, setConsented] = useState(false);
  const invalid =
    file &&
    (!file.size ||
      !file.name.toLowerCase().endsWith(".mp4") ||
      file.size > 150 * 1024 ** 2);
  const canSubmit = file && !invalid && consented;
  return (
    <form
      className="panel center"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) submit({ file, key: crypto.randomUUID() });
      }}
    >
      <h1>Upload a cooking video</h1>
      <p>MP4 · Up to 5 minutes · 150 MiB maximum</p>
      <input
        aria-label="Cooking video"
        type="file"
        required
        accept="video/mp4,.mp4"
        onChange={(e) => {
          setFile(e.currentTarget.files?.[0]);
          setConsented(false);
        }}
      />
      {invalid && (
        <p role="alert">Choose a non-empty MP4 within the size limit.</p>
      )}
      <p>
        The local worker stores your video. Recipe extraction requires AWS and
        sends the video there when enabled.
      </p>
      <label>
        <input
          type="checkbox"
          required
          disabled={!file || invalid}
          checked={consented}
          onChange={(e) => setConsented(e.currentTarget.checked)}
        />{" "}
        I have permission to process this recording.
      </label>
      <button className="solid" disabled={!canSubmit}>
        Create recipe <ChevronRight />
      </button>
    </form>
  );
}
const clock = (seconds: number) =>
  Math.floor(seconds / 60) +
  ":" +
  String(Math.floor(seconds % 60)).padStart(2, "0");
const stamp = (ms: number) =>
  clock(ms / 1000) +
  "." +
  String(ms % 1000)
    .padStart(3, "0")
    .replace(/0{1,2}$/, "");
function quantity(ingredient?: Result["recipe"]["ingredients"][number]) {
  return !ingredient || ingredient.quantity_status === "unspecified"
    ? "Quantity unspecified"
    : ingredient.quantity_status === "relative_estimate"
      ? "Estimated · " +
        ([ingredient.quantity_text, ingredient.relative_reference]
          .filter(Boolean)
          .join(" · ") || "Unresolved")
      : (ingredient.quantity_text ?? "Quantity unresolved");
}
function CueImage({ step }: { step: Step }) {
  const [failed, setFailed] = useState(false);
  return step.cue_image_url && !failed ? (
    <img
      src={step.cue_image_url}
      alt={step.cue_description ?? "Before the action"}
      onError={() => setFailed(true)}
    />
  ) : (
    <Lightbulb />
  );
}
function Recipe({ data }: { data: Result }) {
  const { recipe, alignment } = data;
  const { steps, ingredients } = recipe;
  const demo = data.mode === "fixture";
  const [index, set] = useState(0),
    [guided, guide] = useState(false),
    [done, finish] = useState(false);
  const [playing, play] = useState(false),
    [time, tick] = useState(0),
    [duration, length] = useState(0),
    [muted, mute] = useState(false),
    [problem, warn] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const player = video.current;
    return () => player?.pause();
  }, []);
  const step = steps[index];
  const activeReviews = data.reviews?.filter(
    (r) => step.action_ms != null && r.candidate_ms.includes(step.action_ms),
  );
  const demoLine =
    demo &&
    !playing &&
    data.excerpts?.find(
      (line) => line.start_ms <= time * 1000 && time * 1000 < line.end_ms,
    );
  // Multiple instructions may share a transcript segment. Only a linked
  // action can identify an ingredient for the active step.
  const ingredient =
    step.action_ms == null
      ? undefined
      : ingredients.find(
          (i) =>
            i.visual_ms === step.action_ms && i.speech_ms === step.speech_ms,
        );
  const phrase =
    step.action_ms === null && step.speech_ms !== null
      ? step.instruction
      : ingredient?.original_phrase;
  const uncertainMatch = alignment.some(
    (a) => a.match_type === "uncertain_match",
  );
  const quantityWarnings = new Set(
    ingredients
      .filter((i) => i.quantity_status !== "stated" || !i.quantity_text)
      .map((i) => i.name + " · " + quantity(i)),
  );
  const review =
    uncertainMatch ||
    quantityWarnings.size > 0 ||
    recipe.uncertainties.length > 0;
  function seek(ms: number, auto = true) {
    const v = video.current!;
    // A failed media element needs a fresh request before play() can succeed.
    if (auto && v.error) v.load();
    v.currentTime = ms / 1000;
    tick(v.currentTime);
    if (!auto) {
      v.pause();
      return;
    }
    warn("");
    v.parentElement?.scrollIntoView({ block: "nearest" });
    v.play().catch((e) => {
      if (e.name !== "AbortError" && !v.error)
        warn("Playback could not start. Try again.");
    });
  }
  function inspect(ms: number) {
    seek(ms, false);
    video.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }
  function startPlayback() {
    seek(duration > 0 && time >= duration ? 0 : time * 1000);
  }
  function select(n: number) {
    set(n);
    finish(false);
    const s = steps[n];
    seek(s.speech_ms ?? s.action_ms ?? 0, false);
  }
  return (
    <div className={guided ? "guided" : ""}>
      <div className="intro">
        <div>
          <div className="meta">
            <span className="tag">
              {demo ? "Synthetic demo" : "Uploaded video"}
            </span>
            <ListOrdered />
            {steps.length} steps <Clock3 />
            {clock(duration)}
          </div>
          <h1>
            {demo && data.excerpts?.length ? "Gajar ka halwa" : recipe.title}
          </h1>
        </div>
        <button aria-pressed={guided} onClick={() => guide(!guided)}>
          <Scan />
          {guided ? "Exit guided mode" : "Guided cooking"}
        </button>
      </div>
      <div className="layout">
        <div className="source">
          <div className="player">
            <video
              ref={video}
              aria-label={
                demo ? "Silent synthetic timeline" : "Original recording"
              }
              src={data.media_url}
              playsInline
              muted={muted}
              onLoadedMetadata={(e) => length(e.currentTarget.duration)}
              onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
              onPlay={() => play(true)}
              onPause={() => play(false)}
              onError={() => {
                play(false);
                warn("This video could not be loaded.");
              }}
            />
            {demo && !data.excerpts?.length && <div className="art" />}
            {demoLine && <span className="demo-line">“{demoLine.text}”</span>}
            <button
              className={time > 0 && !playing ? "toggle inspecting" : "toggle"}
              aria-label={playing ? "Pause video" : "Play video"}
              onClick={() =>
                playing ? video.current?.pause() : startPlayback()
              }
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <div className="controls">
              <span>
                {stamp(Math.round(time * 1000))} / {clock(duration)}
              </span>
              <input
                aria-label="Video position"
                type="range"
                min="0"
                max={duration}
                step=".001"
                value={time}
                onChange={(e) => seek(+e.target.value * 1000, playing)}
              />
              {!demo && (
                <button
                  aria-label={muted ? "Unmute" : "Mute"}
                  onClick={() => mute(!muted)}
                >
                  {muted ? <VolumeX /> : <Volume2 />}
                </button>
              )}
              <button
                aria-label="Full screen"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : video.current?.parentElement?.requestFullscreen?.()
                }
              >
                <Maximize />
              </button>
            </div>
          </div>
          {problem && (
            <div>
              <p role="alert">{problem}</p>
              <button onClick={startPlayback}>Retry video</button>
            </div>
          )}
          {demo && (
            <small>
              {data.excerpts?.length
                ? "Silent animation · The words and actions are scripted for this example."
                : "Illustrated demo · The sample video has no sound or footage."}
            </small>
          )}
        </div>
        <section className="panel active">
          <div aria-live="polite">
            <div className="eyebrow">
              {done ? "Complete" : `Step ${index + 1} of ${steps.length}`}
              <div className="dots">
                {steps.map((_, i) => (
                  <i key={i} className={i <= index ? "filled" : ""} />
                ))}
              </div>
            </div>
            <h2>{done ? "All steps reviewed" : step.instruction}</h2>
            {!done && (
              <>
                <p className="quote">
                  {phrase
                    ? "“" + phrase + "”"
                    : step.speech_ms == null
                      ? "Needs review · No linked speech"
                      : "Transcript excerpt unavailable"}
                </p>
                <p className="amount">{quantity(ingredient)}</p>
              </>
            )}
          </div>
          {!done && (
            <>
              <div className="actions">
                {(
                  [
                    [
                      demo ? "Find the words" : "Hear the cook",
                      step.speech_ms,
                      AudioLines,
                      !demo,
                    ],
                    ["See the action", step.action_ms, Eye, true],
                  ] as const
                ).map(([label, ms, Icon, autoplay]) => (
                  <button
                    key={label}
                    disabled={ms == null}
                    onClick={() =>
                      ms != null && (autoplay ? seek(ms) : inspect(ms))
                    }
                  >
                    <Icon />
                    {label}
                    <small>{ms == null ? "Unavailable" : stamp(ms)}</small>
                  </button>
                ))}
              </div>
              {step.cue_ms != null || step.cue_image_url ? (
                <button
                  className="cue"
                  disabled={step.cue_ms == null}
                  onClick={() => step.cue_ms != null && inspect(step.cue_ms)}
                >
                  <CueImage key={index} step={step} />
                  <span>
                    <b>
                      Before the action{" "}
                      {step.cue_ms != null && "· " + stamp(step.cue_ms)}
                    </b>
                    {step.cue_description}
                  </span>
                  <ChevronRight />
                </button>
              ) : (
                <p className="missing">No pre-action cue available</p>
              )}
            </>
          )}
          <div className="nav">
            <button
              disabled={!index && !done}
              aria-label="Previous step"
              onClick={() => select(done ? index : index - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="solid"
              onClick={() =>
                done
                  ? select(0)
                  : index + 1 < steps.length
                    ? select(index + 1)
                    : (video.current?.pause(), finish(true))
              }
            >
              {done
                ? "Start again"
                : index + 1 === steps.length
                  ? "Finish"
                  : "Next step"}
              {index + 1 === steps.length && !done ? (
                <Check />
              ) : (
                <ChevronRight />
              )}
            </button>
          </div>
        </section>
      </div>
      {!done &&
        activeReviews?.map((review, i) => (
          <section
            className="evidence"
            key={i}
            aria-label="Strands evidence review"
          >
            <div className="eyebrow">
              Strands re-look {demo && " · Scripted model"}
            </div>
            <h3>“{review.quote}”</h3>
            <p>
              {review.frame_count} extra{" "}
              {review.frame_count === 1 ? "frame" : "frames"} inspected.{" "}
              {review.outcome === "resolved" && review.matched_ms != null
                ? `Evidence supports the action at ${stamp(review.matched_ms)}.`
                : review.reason === "ambiguous_after_inspection"
                  ? "More than one action still fits. The words stay unlinked."
                  : "The review could not verify a match. Check the source."}
            </p>
            <div className="evidence-times">
              <button
                onClick={() =>
                  demo ? inspect(review.speech_ms) : seek(review.speech_ms)
                }
              >
                <AudioLines /> Words · {stamp(review.speech_ms)}
              </button>
              {review.candidate_ms.map((ms, n) => (
                <button key={n} onClick={() => inspect(ms)}>
                  <Eye /> Action {n + 1} · {stamp(ms)}
                </button>
              ))}
            </div>
          </section>
        ))}
      <div className="sub">
        <h3>Recipe steps</h3>
        {review && (
          <a href="#review">
            <Flag />
            Needs review
          </a>
        )}
      </div>
      {!guided && (
        <nav>
          {steps.map((s, i) => (
            <button
              key={i}
              aria-current={index === i ? "step" : undefined}
              onClick={() => {
                select(i);
                video.current?.parentElement?.scrollIntoView({
                  block: "nearest",
                });
              }}
            >
              <b>{i + 1}</b>
              <span>
                {s.instruction}
                <small>
                  {s.speech_ms == null || s.action_ms == null
                    ? "Needs review"
                    : s.action_ms != null
                      ? stamp(s.action_ms)
                      : ""}
                </small>
              </span>
            </button>
          ))}
        </nav>
      )}
      <details>
        <summary>Source transcript excerpts</summary>
        {steps
          .filter((s) => s.action_ms === null && s.speech_ms != null)
          .map((s, i) => (
            <button key={i} onClick={() => seek(s.speech_ms!)}>
              {stamp(s.speech_ms!)} · {s.instruction}
            </button>
          ))}
        {ingredients
          .filter((i) => i.original_phrase && i.speech_ms != null)
          .map((i, n) => (
            <button key={n} onClick={() => seek(i.speech_ms!)}>
              {stamp(i.speech_ms!)} · {i.original_phrase}
            </button>
          ))}
        <p>Only linked excerpts are available.</p>
      </details>
      {review && (
        <aside id="review">
          <strong>Needs review</strong> ·{" "}
          {uncertainMatch &&
            "Some words could not be matched confidently to an action. "}
          Check the source before cooking.
          {Array.from(quantityWarnings, (warning) => (
            <div key={warning}>{warning}</div>
          ))}
          {recipe.uncertainties.map((u, i) => (
            <div key={i}>{u}</div>
          ))}
        </aside>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
