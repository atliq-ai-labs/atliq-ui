/**
 * Monochrome tokenizers for JSON and YAML. Tokens map to the `au-tok-*` classes, which style by
 * weight, italics and underline only (keys bold, strings regular, numbers underlined, comments italic).
 */

export type CodeTokenType = "key" | "str" | "num" | "bool" | "null" | "punct" | "com" | "text";

export interface CodeToken {
  type: CodeTokenType;
  text: string;
}

export const TOKEN_CLASS: Record<CodeTokenType, string | undefined> = {
  key: "au-tok-key",
  str: "au-tok-str",
  num: "au-tok-num",
  bool: "au-tok-bool",
  null: "au-tok-null",
  punct: "au-tok-punct",
  com: "au-tok-com",
  text: undefined,
};

/** Splits JSON text into tokens (it never throws, malformed input just yields plain tokens). */
export function tokenizeJson(source: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const re = /("(?:[^"\\\n]|\\.)*"?)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b|([{}[\],:])|(\s+)|([^\s"{}[\],:]+)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    const [, str, num, bool, nul, punct, space, other] = match;
    if (str !== undefined) {
      const isKey = /^\s*:/.test(source.slice(re.lastIndex));
      tokens.push({ type: isKey ? "key" : "str", text: str });
    } else if (num !== undefined) tokens.push({ type: "num", text: num });
    else if (bool !== undefined) tokens.push({ type: "bool", text: bool });
    else if (nul !== undefined) tokens.push({ type: "null", text: nul });
    else if (punct !== undefined) tokens.push({ type: "punct", text: punct });
    else if (space !== undefined) tokens.push({ type: "text", text: space });
    else if (other !== undefined) tokens.push({ type: "text", text: other });
  }
  return tokens;
}

function scalarType(raw: string): CodeTokenType {
  const value = raw.trim();
  if (/^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*')$/.test(value)) return "str";
  if (/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(value) || /^0x[0-9a-fA-F]+$/.test(value)) return "num";
  if (/^(true|false)$/i.test(value)) return "bool";
  if (/^(null|~)$/i.test(value)) return "null";
  return "str";
}

/** Splits "value # comment" into the value and the comment (a "#" inside a quoted value is not a comment). */
function splitComment(rest: string): [string, string] {
  const start = rest.length - rest.trimStart().length;
  const quote = rest[start];
  let from = 0;
  if (quote === '"' || quote === "'") {
    for (let i = start + 1; i < rest.length; i++) {
      if (quote === '"' && rest[i] === "\\") i += 1;
      else if (rest[i] === quote) {
        from = i + 1;
        break;
      }
    }
  }
  const match = /(^|\s)#/.exec(rest.slice(from));
  if (!match) return [rest, ""];
  const at = from + match.index + (match[1]?.length ?? 0);
  return [rest.slice(0, at), rest.slice(at)];
}

function tokenizeYamlValue(rest: string, out: CodeToken[]): void {
  if (!rest) return;
  const [valuePart, commentPart] = splitComment(rest);
  const lead = /^\s*/.exec(valuePart)?.[0] ?? "";
  const trail = /\s*$/.exec(valuePart.slice(lead.length))?.[0] ?? "";
  const core = valuePart.slice(lead.length, valuePart.length - trail.length);
  if (lead) out.push({ type: "text", text: lead });
  if (core) {
    if (/^[[\]{},]+$/.test(core) || /^[|>][+-]?\d*$/.test(core)) out.push({ type: "punct", text: core });
    else if (/^[[{].*[\]}]$/.test(core)) out.push(...tokenizeJson(core));
    else out.push({ type: scalarType(core), text: core });
  }
  if (trail) out.push({ type: "text", text: trail });
  if (commentPart) out.push({ type: "com", text: commentPart });
}

/** Splits YAML text into tokens: keys, scalars, list dashes, comments. Line-based and forgiving. */
export function tokenizeYaml(source: string): CodeToken[] {
  const out: CodeToken[] = [];
  const lines = source.split("\n");
  lines.forEach((line, index) => {
    const newline = index < lines.length - 1 ? "\n" : "";
    if (/^\s*#/.test(line)) {
      const indent = /^\s*/.exec(line)?.[0] ?? "";
      if (indent) out.push({ type: "text", text: indent });
      out.push({ type: "com", text: line.slice(indent.length) });
    } else if (/^(---|\.\.\.)\s*$/.test(line)) {
      out.push({ type: "punct", text: line });
    } else {
      let rest = line;
      const lead = /^(\s*)((?:-\s+)*)/.exec(rest);
      if (lead) {
        if (lead[1]) out.push({ type: "text", text: lead[1] });
        if (lead[2]) {
          for (const part of lead[2].match(/-\s+/g) ?? []) {
            out.push({ type: "punct", text: "-" });
            out.push({ type: "text", text: part.slice(1) });
          }
        }
        rest = rest.slice(lead[0].length);
      }
      const key = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s:#'"[\]{},&*!|>%@`-][^:#]*?|-[^\s:#][^:#]*?)(\s*)(:)(?=\s|$)/.exec(rest);
      if (key) {
        out.push({ type: "key", text: key[1] ?? "" });
        if (key[2]) out.push({ type: "text", text: key[2] });
        out.push({ type: "punct", text: ":" });
        tokenizeYamlValue(rest.slice(key[0].length), out);
      } else {
        tokenizeYamlValue(rest, out);
      }
    }
    if (newline) out.push({ type: "text", text: newline });
  });
  return out;
}

/** Splits tokens at newlines so each line can be wrapped (line numbers, marked lines). */
export function splitTokenLines(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split("\n");
    parts.forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1]?.push({ type: token.type, text: part });
    });
  }
  return lines;
}
