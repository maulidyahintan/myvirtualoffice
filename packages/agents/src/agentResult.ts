// Reading an Agent SDK result message. Pure, unit-tested.

/** How much of the agent's own text is kept in an error message. */
const RESULT_EXCERPT_CHARS = 300;

/** The parts of an Agent SDK "success" result that tell whether the agent really answered. */
export interface AgentSuccessResult {
  is_error: boolean;
  result: string;
  structured_output?: unknown;
}

/**
 * Why a "success" result holds no answer, or undefined when it does. An API error (logged out, usage limit,
 * no credit) still arrives as "success", with `is_error` set and the error text in `result`.
 */
export function agentResultProblem(message: AgentSuccessResult): string | undefined {
  const said = message.result?.trim().slice(0, RESULT_EXCERPT_CHARS);
  if (message.is_error) return `Claude menolak permintaan: ${said || 'tanpa keterangan'}`;
  if (message.structured_output === undefined) return `Agen selesai tanpa jawaban terstruktur${said ? `: ${said}` : ''}`;
  return undefined;
}
