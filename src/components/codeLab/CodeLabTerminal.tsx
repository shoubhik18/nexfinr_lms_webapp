'use client';

import { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export interface CodeLabTerminalProps {
  onInput: (data: string) => void;
  terminalRef: React.RefObject<Terminal | null>;
  className?: string;
}

export function CodeLabTerminal({
  onInput,
  terminalRef,
  className = '',
}: CodeLabTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputHandlerRef = useRef(onInput);

  useEffect(() => {
    inputHandlerRef.current = onInput;
  }, [onInput]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const terminal = new Terminal({
      cursorBlink: true,
      theme: {
        background: '#0f172a',
        foreground: '#34d399',
        cursor: '#38bdf8',
      },
      fontSize: 13,
      fontFamily: "'Consolas', 'Fira Code', monospace",
      convertEol: true,
    });

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(container);

    const fit = () => {
      try {
        fitAddon.fit();
      } catch {
        // container may have zero size during layout
      }
    };

    const resizeObserver = new ResizeObserver(() => fit());
    resizeObserver.observe(container);
    requestAnimationFrame(fit);

    terminal.onData((data) => {
      inputHandlerRef.current(data);
    });

    terminalRef.current = terminal;

    return () => {
      resizeObserver.disconnect();
      terminal.dispose();
      terminalRef.current = null;
    };
  }, [terminalRef]);

  return (
    <div
      ref={containerRef}
      className={`h-full min-h-[160px] w-full bg-slate-900 p-2 ${className}`}
    />
  );
}

export default CodeLabTerminal;
