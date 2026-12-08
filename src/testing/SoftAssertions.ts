export class SoftAssertions {
  private readonly failures: string[] = [];

  check(condition: unknown, message: string): void {
    if (!condition) this.failures.push(message);
  }

  expectStatus(actual: number, expected: number): void {
    this.check(actual === expected, `HTTP status esperado ${expected}, recibido ${actual}`);
  }

  expectProperty(value: unknown, message: string): void {
    this.check(value !== undefined && value !== null, message);
  }

  assertAll(): void {
    if (this.failures.length === 0) return;
    throw new Error(
      `Soft assertions fallidas (${this.failures.length}):\n- ${this.failures.join('\n- ')}`
    );
  }

  get failuresSnapshot(): readonly string[] {
    return [...this.failures];
  }
}
