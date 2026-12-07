/** At most one expensive job runs at a time; retain only the latest requested view. */
export class LatestJob<T> {
  private running = false;
  private pending: T | undefined;
  constructor(private readonly start: (job: T) => void) {}
  request(job: T): void {
    if (this.running) { this.pending = job; return; }
    this.running = true;
    this.start(job);
  }
  complete(): void {
    this.running = false;
    if (this.pending !== undefined) {
      const next = this.pending;
      this.pending = undefined;
      this.request(next);
    }
  }
}
