// Frames are compiled once. Changing narration never replays a domain operation.
export class Player {
  constructor(frames) {
    this.frames = frames;
    this.mode = "story";
    this.reset();
  }
  reset() {
    this.index = -1;
    this.status = "ready";
    this.feedback = "";
  }
  get frame() {
    return this.frames[this.index];
  }
  get view() {
    const f = this.frame,
      s = f?.step,
      q = s?.awaitingInput;
    return {
      scene: f?.scene,
      frame: this.index,
      stepId: s?.id,
      status: this.status,
      mode: this.mode,
      text: this.mode === "story" ? s?.kidText : s?.formalText,
      analogyBoundary: this.mode === "story" ? s?.analogyBoundary : undefined,
      awaitingInput:
        this.status === "awaitingInput"
          ? {
              prompt: q.prompt,
              choices: q.choices,
              feedback: this.feedback,
              retries: q.retries,
              scored: false,
            }
          : undefined,
    };
  }
  seek(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.frames.length)
      throw Error("step");
    this.index = i;
    this.feedback = "";
    this.status = this.frame.step.awaitingInput
      ? "awaitingInput"
      : this.frame.step.next === null
        ? "completed"
        : "paused";
  }
  next() {
    if (!["awaitingInput", "completed"].includes(this.status))
      this.seek(this.index + 1);
  }
  back() {
    if (this.index > 0) this.seek(this.index - 1);
    else this.reset();
  }
  play() {
    if (["ready", "paused"].includes(this.status)) this.status = "playing";
  }
  pause() {
    if (this.status === "playing") this.status = "paused";
  }
  tick() {
    if (this.status === "playing") {
      this.next();
      this.play();
    }
  }
  answer(choice) {
    if (this.status !== "awaitingInput") throw Error("no prompt");
    const q = this.frame.step.awaitingInput,
      ok = q.answer === choice;
    this.feedback = (ok ? q.onCorrect : q.onWrong).feedback;
    if (ok) this.status = q.onCorrect.next === null ? "completed" : "paused";
    return this.feedback;
  }
}
export function transition(previous, current, t, reduced = false) {
  return {
    previous,
    current,
    progress: reduced ? 1 : Math.max(0, Math.min(1, t)),
  };
}
