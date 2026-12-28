"use client";

import React, { useMemo, useRef } from "react";
import type { ContentFileDto, FindingInput } from "@/lib/types";

export interface ParsedDiffLine {
  lineNumber: number;
  kind: "add" | "del" | "ctx";
  signal: "+" | "-" | " ";
  text: string;
}

export function parseDiffLines(diff: string): ParsedDiffLine[] {
  const normalized = diff.replace(/\r\n/g, "\n").replace(/\n+$/, "");
  if (!normalized) return [];
  return normalized.split("\n").map((raw, idx) => {
    const first = raw[0];
    if (first === "+") {
      return { lineNumber: idx + 1, kind: "add", signal: "+", text: raw.slice(1) };
    }
    if (first === "-") {
      return { lineNumber: idx + 1, kind: "del", signal: "-", text: raw.slice(1) };
    }
    return { lineNumber: idx + 1, kind: "ctx", signal: " ", text: raw };
  });
}

export function DiffLineViewer({
  file,
  selectedFrom,
  selectedTo,
  onSelectRange,
  findings = [],
  disabled = false,
}: {
  file: ContentFileDto;
  selectedFrom: number;
  selectedTo: number;
  onSelectRange: (fromLine: number, toLine: number) => void;
  findings?: FindingInput[];
  disabled?: boolean;
}) {
  const lines = useMemo(() => parseDiffLines(file.diff), [file.diff]);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const findingCountByLine = useMemo(() => {
    const map = new Map<number, number>();
    for (const f of findings) {
      if (f.file !== file.path) continue;
      for (let ln = f.fromLine; ln <= f.toLine; ln++) {
        map.set(ln, (map.get(ln) ?? 0) + 1);
      }
    }
    return map;
  }, [findings, file.path]);

  function handleLineActivate(lineNumber: number, shiftKey: boolean) {
    if (disabled) return;
    if (shiftKey && selectedFrom >= 1) {
      const low = Math.min(selectedFrom, lineNumber);
      const high = Math.max(selectedFrom, lineNumber);
      onSelectRange(low, high);
      return;
    }
    onSelectRange(lineNumber, lineNumber);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number, lineNumber: number) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(lines.length - 1, index + 1);
      buttonRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = Math.max(0, index - 1);
      buttonRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttonRefs.current[lines.length - 1]?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleLineActivate(lineNumber, e.shiftKey);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="empty-box" style={{ margin: 16 }}>
        No diff lines available for <code className="mono">{file.path}</code>.
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <p id="diff-kbd-hint" className="sr-only">
        Use Up and Down arrows to move across diff lines. Press Enter or Space to select a start line, or Shift plus
        Enter to extend the line range.
      </p>
      <table className="diff-table" aria-label={`Diff viewer for ${file.path}`} aria-describedby="diff-kbd-hint">
        <thead className="sr-only">
          <tr>
            <th scope="col">Line</th>
            <th scope="col">Change</th>
            <th scope="col">Code</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => {
            const isSelected = line.lineNumber >= selectedFrom && line.lineNumber <= selectedTo;
            const count = findingCountByLine.get(line.lineNumber) ?? 0;
            const rowClass = [
              line.kind === "add" ? "row-add" : line.kind === "del" ? "row-del" : "",
              isSelected ? "row-selected" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <tr key={line.lineNumber} className={rowClass}>
                <td style={{ width: 54, padding: "2px 4px" }}>
                  <button
                    ref={(el) => {
                      buttonRefs.current[index] = el;
                    }}
                    type="button"
                    className="ln-btn"
                    disabled={disabled}
                    aria-pressed={isSelected}
                    aria-label={`Line ${line.lineNumber}${count > 0 ? `, ${count} finding(s)` : ""}`}
                    onClick={(e) => handleLineActivate(line.lineNumber, e.shiftKey)}
                    onKeyDown={(e) => handleKeyDown(e, index, line.lineNumber)}
                  >
                    {line.lineNumber}
                  </button>
                </td>
                <td className="sig" aria-hidden="true">
                  {line.signal}
                </td>
                <td className="code-cell">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <code>{line.text || " "}</code>
                    {count > 0 ? (
                      <span
                        className="pill pill-lavender mono"
                        style={{ fontSize: 11, padding: "1px 7px", flexShrink: 0 }}
                        title={`${count} draft finding(s) on this line`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
