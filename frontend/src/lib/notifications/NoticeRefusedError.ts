// The mailer did not take a notice. `temporary` failures (an outage, no
// answer) are worth another try within seconds; a rate limit is not.
export class NoticeRefusedError extends Error {
  constructor(
    detail: string,
    readonly temporary: boolean,
  ) {
    super(`Submission notice refused: ${detail}`);
    this.name = 'NoticeRefusedError';
  }
}
