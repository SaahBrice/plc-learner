/** Raw C code: backslashes kept as typed (so "\n" stays \n), leading/trailing blank line trimmed. */
export const c = (s: TemplateStringsArray, ...v: unknown[]) =>
  String.raw(s, ...v).replace(/^\n/, '').replace(/\n[ \t]*$/, '');
