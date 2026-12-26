import type { z } from 'zod';

export interface StructuredRequest<T> {
  model: string;
  schema: z.ZodType<T>;
  schemaName: string;
  messages: { role: 'system' | 'user'; content: string }[];
}

export interface LLMProvider {
  completeStructured<T>(req: StructuredRequest<T>): Promise<{ data: T }>;
}
