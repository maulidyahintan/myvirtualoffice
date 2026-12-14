import { describe, expect, it } from 'vitest';
import { agentResultProblem } from './agentResult.ts';

describe('agentResultProblem', () => {
  it('accepts a result that carries structured output', () => {
    expect(agentResultProblem({ is_error: false, result: '', structured_output: { summary: 'ok' } })).toBeUndefined();
  });

  it("tells the API's own error when the result is an error", () => {
    expect(agentResultProblem({ is_error: true, result: 'Not logged in · Please run /login' })).toBe(
      'Claude menolak permintaan: Not logged in · Please run /login',
    );
    expect(agentResultProblem({ is_error: true, result: '' })).toBe('Claude menolak permintaan: tanpa keterangan');
  });

  it("keeps the agent's text when it answered without structured output", () => {
    expect(agentResultProblem({ is_error: false, result: 'Saya tidak bisa.' })).toBe('Agen selesai tanpa jawaban terstruktur: Saya tidak bisa.');
    expect(agentResultProblem({ is_error: false, result: '' })).toBe('Agen selesai tanpa jawaban terstruktur');
  });

  it('cuts a long error text short', () => {
    const problem = agentResultProblem({ is_error: true, result: 'x'.repeat(1000) });
    expect(problem?.length).toBeLessThan(400);
  });
});
