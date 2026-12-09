"use client";
/** Monaco (the VS Code editor) wrapped for our shared-editor page. */
import Editor from "@monaco-editor/react";

const LANGUAGES = ["python", "javascript", "typescript", "java", "cpp", "html", "css", "json"];

interface Props {
  code: string;
  language: string;
  onCodeChange: (value: string) => void;
  onLanguageChange: (language: string) => void;
}

export default function CodeEditor({ code, language, onCodeChange, onLanguageChange }: Props) {
  return (
    <div className="panel flex h-full min-h-[420px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-sm font-medium">Shared editor</span>
        <label className="flex items-center gap-2 text-sm text-muted">
          Language
          <select
            className="rounded border border-line bg-white px-2 py-1 text-ink"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
          >
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          theme="vs-dark"
          language={language}
          value={code}
          onChange={(v) => onCodeChange(v ?? "")}
          options={{ minimap: { enabled: false }, fontSize: 14, scrollBeyondLastLine: false }}
        />
      </div>
    </div>
  );
}
