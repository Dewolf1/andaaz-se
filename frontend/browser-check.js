async (page) => {
  await page.unrouteAll();
  const button = (name) => page.getByRole("button", { name });
  const check = (ok, label) => {
    if (!ok) throw Error(label);
  };
  const text = (value) =>
    page.getByText(value, { exact: true }).first().waitFor({ timeout: 6000 });
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("http://127.0.0.1:5173");
    await text("Step 1 of 5");
    await page
      .locator("video")
      .evaluate(
        (v) =>
          v.readyState >= 1 ||
          new Promise((resolve) => (v.onloadedmetadata = () => resolve(true))),
      );
    await page.locator(".cue img").evaluate((img) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    const capture = async (suffix = "") => {
      await page.waitForFunction(() => {
        const video = document.querySelector("video");
        return video.readyState >= 2 && !video.seeking;
      });
      await page.screenshot({
        path: "output/playwright/" + width + suffix + ".png",
        fullPage: true,
      });
    };
    await capture();
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow",
    );
    for (const [name, ms] of [
      ["Find the words", 100],
      ["See the action", 600],
      ["Before the action", 500],
    ]) {
      const v = page.locator("video");
      await v.evaluate(
        (el) =>
          (el.onseeking = () => (el.dataset.seek = String(el.currentTime))),
      );
      if (name === "Find the words") await button(name).press("Enter");
      else await button(name).click();
      await page.waitForFunction(
        (t) =>
          Math.abs(
            Number(document.querySelector("video").dataset.seek) * 1000 - t,
          ) < 100,
        ms,
        { timeout: 2500 },
      );
      if (name === "Find the words") {
        await page
          .locator(".demo-line")
          .filter({ hasText: "Thoda doodh daalo" })
          .waitFor();
        await capture("-words");
      } else if (name === "See the action") {
        await page.waitForFunction(
          () => document.querySelector("video").currentTime >= 0.9,
        );
        await capture("-pour");
      } else {
        await capture("-cue");
        check(
          await v.evaluate((el) => el.paused && el.currentTime === 0.5),
          "cue must pause before the pour",
        );
      }
    }
    await button("Guided cooking").click();
    await button("Next step").press("Enter");
    await text("Step 2 of 5");
    await capture("-guided");
    await button("Next step").click();
    check(await button("Find the words").isDisabled(), "missing speech");
    await text("Strands re-look · Scripted model");
    await page.getByText(/2 extra frames inspected/).waitFor();
    await capture("-review");
    await button("Action 2 · 0:02.6").click();
    check(
      await page
        .locator("video")
        .evaluate((v) => v.paused && Math.abs(v.currentTime - 2.6) < 0.01),
      "review candidate seek",
    );
    await capture("-second");
    await button("Exit guided mode").click();
    await button("5 Add sugar").click();
    await text("No pre-action cue available");
    await capture("-cut");
    await text("Quantity unspecified");
    check(
      (await page
        .locator("#review")
        .getByText("milk · Quantity unspecified", { exact: true })
        .count()) === 1,
      "quantity warnings",
    );
    await page.getByText("Source transcript excerpts").click();
    await text("0:04.2 · I added sugar");
    const source = await page.locator("video").evaluate((v) => v.currentSrc);
    const fixture = await page.request.get(source);
    await button("Upload video").click();
    const file = page.getByLabel("Cooking video");
    const consent = page.getByRole("checkbox");
    const create = button("Create recipe");
    // Different recordings can have the same filename.
    await file.setInputFiles({
      name: "sample.mp4",
      mimeType: "video/mp4",
      buffer: await fixture.body(),
    });
    await consent.check();
    check(await create.isEnabled(), "consent should enable upload");
    await file.setInputFiles("output/playwright/sample.mp4");
    check(
      !(await consent.isChecked()) && (await create.isDisabled()),
      "permission carried over to a replacement recording",
    );
    await consent.check();
    await create.click();
    await page.getByText(/Cloud processing is off/).waitFor({ timeout: 10000 });
  }
  // Reopen a finished local fixture by ID. Neither loading nor refreshing should create a second job.
  const saved = await (
    await page.request.post("http://127.0.0.1:5173/api/fixtures")
  ).json();
  const savedId = saved.status_url.split("/").pop();
  const posts = [];
  const observe = (request) => {
    if (request.method() === "POST" && request.url().includes("/api/"))
      posts.push(request.url());
  };
  page.on("request", observe);
  await page.goto("http://127.0.0.1:5173/?job=" + savedId);
  await text("Step 1 of 5");
  await page.reload();
  await text("Step 1 of 5");
  check(posts.length === 0, "saved recipe queued an extra job");
  // A cached saved fixture must leave resume mode even when the recipe object is already on screen.
  await button("Synthetic demo").click();
  await button("Upload video").waitFor({ timeout: 3000 });
  check(
    !new URL(page.url()).searchParams.has("job"),
    "saved fixture link retained",
  );
  check(
    posts.length === 0,
    "returning to a cached fixture created another job",
  );
  await page.goto("http://127.0.0.1:5173/?job=" + savedId);
  await text("Step 1 of 5");

  // Exercise the saved-upload mode using an intercepted result of the same synthetic job.
  const savedResult = await (
    await page.request.get(
      "http://127.0.0.1:5173" + saved.status_url + "/recipe",
    )
  ).json();
  savedResult.mode = "upload";
  await page.route("**" + saved.status_url, (route) =>
    route.fulfill({
      json: { id: savedId, mode: "upload", status: "ready", error: null },
    }),
  );
  let recipeReads = 0;
  await page.route("**" + saved.status_url + "/recipe", (route) => {
    recipeReads++;
    return route.fulfill({ json: savedResult });
  });
  const media = "**" + savedResult.media_url;
  let mediaDown = true;
  await page.route(media, (route) =>
    mediaDown ? route.fulfill({ status: 503 }) : route.continue(),
  );
  await page.reload();
  await text("Uploaded video");
  await page
    .getByRole("img", {
      name: savedResult.recipe.steps[0].cue_description ?? "Before the action",
    })
    .evaluate((img) => img.decode());
  await text("This video could not be loaded.");
  // A second failure via Play must leave a usable retry control.
  const retryResponse = page.waitForResponse(media);
  await button("Play video").click();
  check((await retryResponse).status() === 503, "play did not retry media");
  await text("This video could not be loaded.");
  await button("Guided cooking").click();
  await button("Next step").click();
  await text("Step 2 of 5");
  const target = savedResult.recipe.steps[1];
  const player = page.locator("video");
  await player.evaluate((v) => {
    v.onplaying = () => (v.dataset.start = String(v.currentTime));
  });
  mediaDown = false;
  await button("Retry video").click();
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return !v.error && !v.paused && v.currentTime > Number(v.dataset.start);
  });
  await button("Pause video").click();
  const startMs = await player.evaluate((v) => Number(v.dataset.start) * 1000);
  check(
    Math.abs(startMs - (target.speech_ms ?? target.action_ms)) < 100,
    "media retry lost the selected step timestamp",
  );
  await text("Step 2 of 5");
  check(await button("Exit guided mode").isVisible(), "lost guided mode");
  check(await button("Retry video").isHidden(), "stale media error");
  check(recipeReads === 1, "media retry reloaded the recipe");
  check(posts.length === 0, "saved upload queued an extra job");
  await page.unrouteAll();
  await button("Synthetic demo").click();
  await text("Step 1 of 5");
  await button("Upload video").waitFor();
  check(
    !new URL(page.url()).searchParams.has("job"),
    "saved recipe link was retained",
  );
  posts.length = 0;
  await page.goto("http://127.0.0.1:5173/?job=invalid");
  await text("Invalid saved job link. Open a local job ID.");
  check(posts.length === 0, "invalid recipe link queued a job");
  page.off("request", observe);
  await page.goto("http://127.0.0.1:5173");
  await text("Step 1 of 5");
  // Simulate a successful upload without contacting AWS. Use the worker's
  // generated MP4 to exercise the real media and cue routes.
  const demo = await (
    await page.request.post("http://127.0.0.1:5173/api/fixtures")
  ).json();
  const url = "http://127.0.0.1:5173" + demo.status_url;
  for (let retry = 0; retry < 50; retry++) {
    const status = await (await page.request.get(url)).json();
    if (status.status === "ready") break;
    await page.waitForTimeout(200);
  }
  const result = await (await page.request.get(url + "/recipe")).json();
  result.mode = "upload";
  const [first, second, third] = result.recipe.steps;
  Object.assign(result.recipe.ingredients[0], {
    speech_ms: first.speech_ms,
    visual_ms: first.action_ms,
    quantity_status: "relative_estimate",
    quantity_text: "half",
    relative_reference: "the bowl",
  });
  check(
    second.cue_image_url && second.cue_image_url !== first.cue_image_url,
    "distinct fixture cues",
  );
  Object.assign(third, { action_ms: null, cue_ms: 500, cue_image_url: null });
  await page.route("**" + second.cue_image_url, (route) =>
    route.fulfill({ status: 404 }),
  );
  // Two instructions in one transcript segment, only one visible addition.
  result.recipe.ingredients[0].original_phrase = "Add milk";
  result.recipe.steps.push({
    instruction: "Stir",
    speech_ms: first.speech_ms,
    action_ms: null,
    cue_ms: null,
    cue_description: null,
    cue_image_url: null,
  });
  let key;
  await page.route("**/api/jobs", (route) => {
    const headers = route.request().headers();
    const next = headers["idempotency-key"];
    if (!key) {
      key = next;
      return route.fulfill({
        status: 503,
        json: { error: "temporary_failure" },
      });
    }
    check(
      next === key && headers["content-type"] === "video/mp4",
      "upload retry",
    );
    return route.fulfill({
      status: 202,
      json: demo,
    });
  });
  let count = 0;
  await page.route("**" + demo.status_url, (route) =>
    route.fulfill({
      json: {
        id: demo.id,
        mode: "upload",
        error: null,
        status: ["queued", "processing"][count++] ?? "ready",
      },
    }),
  );
  let reads = 0;
  await page.route("**" + demo.status_url + "/recipe", (route) =>
    ++reads === 1
      ? route.fulfill({ status: 409, json: { error: "recipe_unavailable" } })
      : route.fulfill({ json: result }),
  );
  await button("Upload video").click();
  await page
    .getByLabel("Cooking video")
    .setInputFiles("output/playwright/sample.mp4");
  await page.getByRole("checkbox").check();
  await button("Create recipe").click();
  await button("Retry").waitFor();
  check(Boolean(key), "idempotency key");
  await button("Retry").click();
  await text("Queued for processing…");
  await text("Processing video…");
  await text("The recipe is unavailable. Check the job again.");
  await button("Retry").click();
  await text("Uploaded video");
  check(count === 4 && reads === 2, "retry status and recipe");
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 850 });
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "upload overflow",
    );
  }
  await page
    .getByRole("img", { name: first.cue_description ?? "Before the action" })
    .evaluate((img) => img.decode());
  await text("Estimated · half · the bowl");
  await text("“Add milk”");
  await button("Hear the cook").click();
  check(
    await page.locator("video").evaluate((v) => !v.paused),
    "uploaded playback",
  );
  await button("Guided cooking").click();
  for (let step = 1; step < 6; step++) {
    await button("Next step").click();
    if (step === 2)
      check(await button("See the action").isDisabled(), "missing action");
    if (step === 1 || step === 2) {
      await page.locator(".cue svg.lucide-lightbulb").waitFor();
      await page.locator(".cue").click();
      check(
        await page
          .locator("video")
          .evaluate(
            (v, ms) => v.paused && Math.abs(v.currentTime * 1000 - ms) < 1,
            step === 1 ? second.cue_ms : third.cue_ms,
          ),
        "cue fallback",
      );
    }
  }
  await text("Step 6 of 6");
  check(
    (await page.locator(".active .quote").innerText()) === "“Stir”" &&
      (await page.locator(".active .amount").innerText()) ===
        "Quantity unspecified",
    "speech-only step borrowed the milk quote or amount",
  );
  check(
    (await button("Hear the cook").isEnabled()) &&
      (await button("See the action").isDisabled()),
    "speech-only playback controls",
  );
  await button("Synthetic demo").click();
  await text("Step 1 of 5");
  await button("Guided cooking").waitFor();
  await page.locator(".cue img").evaluate((img) => img.decode());
  check(
    await page
      .locator("video")
      .evaluate((v) => v.paused && v.currentTime === 0),
    "reset playback",
  );
  check(await button("Previous step").isDisabled(), "reset selected step");
  await page.unrouteAll();
  return "Desktop, mobile and simulated upload passed";
};
