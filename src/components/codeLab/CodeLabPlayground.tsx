'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { Terminal } from '@xterm/xterm';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiChevronDown,
  FiPlay,
  FiSearch,
  FiSquare,
  FiTerminal,
} from 'react-icons/fi';

import { CodeLabTerminal } from '@/components/codeLab/CodeLabTerminal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { useCodeCompiler } from '@/hooks/useCodeCompiler';
import { COMPILER_SETUP_HINT } from '@/lib/codeLab/config';
import {
  CODE_LANGUAGE_LIST,
  CODE_LANGUAGES,
} from '@/lib/codeLab/languages';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[320px] items-center justify-center bg-slate-900">
      <Spinner size="lg" color="#a5b4fc" />
    </div>
  ),
});

export interface CodeLabPlaygroundProps {
  /** Smaller layout for embedding in lesson assignments. */
  compact?: boolean;
  initialLanguage?: string;
  initialCode?: string;
  onCodeChange?: (code: string) => void;
  onLanguageChange?: (language: string) => void;
  hideLanguageSelect?: boolean;
  language?: string;
  code?: string;
}

export function CodeLabPlayground({
  compact = false,
  initialLanguage = 'python',
  initialCode,
  onCodeChange,
  onLanguageChange,
  hideLanguageSelect = false,
  language: controlledLanguage,
  code: controlledCode,
}: CodeLabPlaygroundProps) {
  const terminalRef = useRef<Terminal | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [language, setLanguage] = useState(initialLanguage);
  const [code, setCode] = useState(
    initialCode ?? CODE_LANGUAGES[initialLanguage]?.defaultCode ?? '',
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');

  const activeLanguage = controlledLanguage ?? language;
  const activeCode = controlledCode ?? code;
  const langConfig =
    CODE_LANGUAGES[activeLanguage] ?? CODE_LANGUAGES.python;

  const { run, stop, handleTerminalInput, loading, status } = useCodeCompiler({
    terminalRef,
  });

  useEffect(() => {
    if (controlledLanguage !== undefined) return;
    const config = CODE_LANGUAGES[language];
    if (config) {
      setCode(config.defaultCode);
      terminalRef.current?.clear();
      terminalRef.current?.writeln(
        `\x1b[34m--- Switched to ${config.name} ---\x1b[0m`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, controlledLanguage]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function selectLanguage(next: string) {
    if (controlledLanguage === undefined) {
      setLanguage(next);
    }
    onLanguageChange?.(next);
    setDropdownOpen(false);
    setSearch('');
  }

  function updateCode(value: string) {
    if (controlledCode === undefined) {
      setCode(value);
    }
    onCodeChange?.(value);
  }

  const filtered = CODE_LANGUAGE_LIST.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase()),
  );

  const editorHeight = compact ? '280px' : '100%';
  const terminalMinH = compact ? 'min-h-[180px]' : 'min-h-[240px]';

  const statusBadge =
    status === 'running' ? (
      <Badge variant="warning">Running</Badge>
    ) : status === 'success' ? (
      <Badge variant="success">Success</Badge>
    ) : status === 'error' ? (
      <Badge variant="danger">Error</Badge>
    ) : null;

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      {!hideLanguageSelect ? (
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            disabled={loading}
            onClick={() => setDropdownOpen((o) => !o)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 disabled:opacity-60"
          >
            {langConfig.name}
            <FiChevronDown className="h-4 w-4 text-slate-400" />
          </button>
          {dropdownOpen ? (
            <div className="absolute left-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-lg">
              <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
                <FiSearch className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search language..."
                  className="w-full text-sm outline-none"
                  autoFocus
                />
              </div>
              <div className="max-h-48 overflow-y-auto py-1">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectLanguage(item.id)}
                    className={[
                      'block w-full px-3 py-2 text-left text-sm transition',
                      activeLanguage === item.id
                        ? 'bg-indigo-50 font-medium text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50',
                    ].join(' ')}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {statusBadge}

      {loading ? (
        <Button variant="danger" size="sm" onClick={stop}>
          <FiSquare className="h-4 w-4" />
          Stop
        </Button>
      ) : (
        <Button
          variant="primary"
          size="sm"
          onClick={() => run(activeLanguage, activeCode)}
        >
          <FiPlay className="h-4 w-4" />
          Run
        </Button>
      )}
    </div>
  );

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Run your code
          </p>
          {toolbar}
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <CodeLabTerminal
            terminalRef={terminalRef}
            onInput={handleTerminalInput}
            className={terminalMinH}
          />
        </div>
        <p className="text-xs text-slate-500">
          Requires the Code Compiler service. {COMPILER_SETUP_HINT}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-12rem)] min-h-[560px] flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Code Lab</h2>
            {status === 'success' ? (
              <FiCheckCircle className="h-4 w-4 text-emerald-600" />
            ) : null}
            {status === 'error' ? (
              <FiAlertCircle className="h-4 w-4 text-red-600" />
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Write code, run it in a sandbox, and interact via the terminal.
          </p>
        </div>
        {toolbar}
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
        <Card padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Editor
          </div>
          <div className="min-h-[320px] flex-1 bg-slate-900">
            <MonacoEditor
              height={editorHeight}
              language={langConfig.monaco}
              theme="vs-dark"
              value={activeCode}
              onChange={(v) => updateCode(v ?? '')}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 16 },
              }}
            />
          </div>
        </Card>

        <Card padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <FiTerminal className="h-3.5 w-3.5" />
            Output
          </div>
          <div className={`min-h-0 flex-1 ${terminalMinH}`}>
            <CodeLabTerminal
              terminalRef={terminalRef}
              onInput={handleTerminalInput}
            />
          </div>
        </Card>
      </div>

      <p className="text-xs text-slate-500">{COMPILER_SETUP_HINT}</p>
    </div>
  );
}

export default CodeLabPlayground;
