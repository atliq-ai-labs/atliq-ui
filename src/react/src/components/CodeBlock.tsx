import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { splitTokenLines, TOKEN_CLASS, tokenizeJson, tokenizeYaml } from "../highlight";
import type { CodeToken } from "../highlight";

/** Wraps tokens in `au-tok-*` spans. */
export function renderTokens(tokens: CodeToken[]): ReactNode {
  return tokens.map((token, index) => {
    const cls = TOKEN_CLASS[token.type];
    return cls ? (
      <span key={index} className={cls}>
        {token.text}
      </span>
    ) : (
      token.text
    );
  });
}

/** JSON text as monochrome token spans. */
export function highlightJson(text: string): ReactNode {
  return renderTokens(tokenizeJson(text));
}

/** YAML text as monochrome token spans. */
export function highlightYaml(text: string): ReactNode {
  return renderTokens(tokenizeYaml(text));
}

/** Copies text to the clipboard; falls back to a hidden textarea. Resolves true on success. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "title" | "onCopy"> {
  code: string;
  /** Language label ("yaml", "json", "shell"). JSON and YAML are highlighted. */
  language?: string;
  /** A file name; replaces the language label in the bar. */
  title?: ReactNode;
  lineNumbers?: boolean;
  /** Turn highlighting off. */
  plain?: boolean;
  wrap?: boolean;
  maxHeight?: number | string;
  /** A 1-based list of lines to mark. */
  markedLines?: number[];
  onCopy?: (code: string) => void;
}

/** A code block with a copy button, optional line numbers and monochrome syntax (JSON and YAML). */
export function CodeBlock({
  code,
  language,
  title,
  lineNumbers,
  plain,
  wrap,
  maxHeight,
  markedLines,
  onCopy,
  className,
  style,
  ...rest
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const tokens = useMemo<CodeToken[]>(() => {
    if (plain) return [{ type: "text", text: code }];
    const lang = language?.toLowerCase();
    if (lang === "json") return tokenizeJson(code);
    if (lang === "yaml" || lang === "yml") return tokenizeYaml(code);
    return [{ type: "text", text: code }];
  }, [code, language, plain]);
  const lines = useMemo(() => (lineNumbers || markedLines?.length ? splitTokenLines(tokens) : null), [tokens, lineNumbers, markedLines]);

  async function copy() {
    const ok = await copyToClipboard(code);
    if (!ok) return;
    onCopy?.(code);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  }

  const showBar = title !== undefined || language !== undefined;
  const copyButton = (
    <button type="button" className={cx("au-code__copy", copied && "is-copied")} onClick={copy}>
      <span>{copied ? "Copied" : "Copy"}</span>
      <span className="au-sr-only"> code</span>
    </button>
  );
  const preStyle = maxHeight !== undefined ? ({ "--au-code-max-h": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } as CSSProperties) : undefined;
  // Code can overflow sideways: keep it reachable with the keyboard.
  const scrollable = true;

  return (
    <div {...rest} style={style} className={cx("au-code", lineNumbers && "au-code--lines", wrap && "au-code--wrap", !showBar && "au-code--float", className)}>
      {showBar ? (
        <div className="au-code__bar">
          {title !== undefined ? <span className="au-code__name">{title}</span> : <span className="au-code__lang">{language}</span>}
          {copyButton}
        </div>
      ) : (
        copyButton
      )}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be keyboard reachable (WCAG 2.1.1) */}
      <pre className="au-code__pre" style={preStyle} tabIndex={scrollable ? 0 : undefined}>
        <code>
          {lines
            ? lines.map((line, index) => (
                <span key={index} className={cx("au-code__line", markedLines?.includes(index + 1) && "is-marked")}>
                  {renderTokens(line)}
                </span>
              ))
            : renderTokens(tokens)}
        </code>
      </pre>
      <span className="au-sr-only" role="status">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}
