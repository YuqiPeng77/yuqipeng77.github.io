/** Browser contracts for review. This file has no runtime side effects. */
export type SceneOptions = {
  /** Home follows Tucson. Every other view uses the same fixed morning. */
  readonly mode: 'tucson' | 'morning'
}

/** Safe to call twice. Releases listeners, observers, timers and animation frames. */
export type Cleanup = () => void

/**
 * Mount once after the canvas enters the document. Measure it again on resize.
 * The scene owns time, painting, reduced motion and input. If 2D canvas is
 * unavailable, leave the static CSS background and return a no-op cleanup.
 */
export declare function mountScene(canvas: HTMLCanvasElement, options: SceneOptions): Cleanup

/**
 * Read headings with IDs in document order after Jekyll has rendered the CV.
 * Link to native fragments. Keep the index hidden when there are no targets.
 * Cleanup removes generated links and restores the original hidden state.
 */
export declare function mountCvIndex(body: HTMLElement, index: HTMLElement): Cleanup
