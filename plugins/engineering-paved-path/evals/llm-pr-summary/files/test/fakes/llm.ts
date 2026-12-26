import type { LLMProvider, StructuredRequest } from '../../src/llm.js';

/** Answers every structured request with the given fixture, parsed by the request schema. */
export class FakeLLMProvider implements LLMProvider {
  readonly requests: StructuredRequest<unknown>[] = [];

  constructor(private readonly fixture: unknown) {}

  async completeStructured<T>(req: StructuredRequest<T>): Promise<{ data: T }> {
    this.requests.push(req as StructuredRequest<unknown>);
    return { data: req.schema.parse(this.fixture) };
  }
}
