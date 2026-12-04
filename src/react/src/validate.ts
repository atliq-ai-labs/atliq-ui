import { yamlLanguage } from "@codemirror/lang-yaml";

/** The lint marker format used by CodeEditor (`diagnostics`). Positions are document offsets. */
export interface EditorDiagnostic {
  from: number;
  to: number;
  severity: "error" | "warning" | "info";
  message: string;
}

/** Parses JSON and reports a syntax error with its position, or no diagnostics when valid. */
export function validateJson(text: string): EditorDiagnostic[] {
  if (!text.trim()) return [];
  try {
    JSON.parse(text);
    return [];
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    let position = text.length;
    const byOffset = /position (\d+)/.exec(message);
    const byLine = /line (\d+) column (\d+)/.exec(message);
    if (byOffset?.[1]) {
      position = Number(byOffset[1]);
    } else if (byLine?.[1] && byLine[2]) {
      const lines = text.split("\n");
      const line = Number(byLine[1]) - 1;
      position = lines.slice(0, line).reduce((sum, l) => sum + l.length + 1, 0) + Number(byLine[2]) - 1;
    }
    const from = Math.min(Math.max(position, 0), Math.max(text.length - 1, 0));
    return [{ from, to: Math.min(from + 1, text.length), severity: "error", message }];
  }
}

/** Parses YAML with the editor's grammar and reports syntax errors (no schema checks). */
export function validateYaml(text: string): EditorDiagnostic[] {
  if (!text.trim()) return [];
  const diagnostics: EditorDiagnostic[] = [];
  const tree = yamlLanguage.parser.parse(text);
  tree.iterate({
    enter(node) {
      if (node.type.isError) {
        const from = node.from;
        const to = Math.max(node.to, Math.min(from + 1, text.length));
        diagnostics.push({ from, to, severity: "error", message: "Syntax error" });
      }
    },
  });
  return diagnostics;
}
