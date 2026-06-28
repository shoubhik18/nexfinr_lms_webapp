'use client';

import { useCallback, useRef, useState } from 'react';
import type { Terminal } from '@xterm/xterm';

import { COMPILER_SETUP_HINT, getCompilerWsUrl } from '@/lib/codeLab/config';

export type CodeRunStatus = 'idle' | 'running' | 'success' | 'error';

export interface UseCodeCompilerOptions {
  terminalRef: React.RefObject<Terminal | null>;
}

export function useCodeCompiler({ terminalRef }: UseCodeCompilerOptions) {
  const socketRef = useRef<WebSocket | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<CodeRunStatus>('idle');

  const closeSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ action: 'stop' }));
    }
    closeSocket();
    setLoading(false);
    setStatus('idle');
    terminalRef.current?.writeln('\r\n\x1b[31mExecution stopped.\x1b[0m');
  }, [closeSocket, terminalRef]);

  const run = useCallback(
    (language: string, code: string) => {
      if (loading) return;

      const term = terminalRef.current;
      if (!term) return;

      closeSocket();
      setLoading(true);
      setStatus('running');
      term.clear();
      term.writeln('\x1b[33mExecuting code...\x1b[0m');

      let wsUrl: string;
      try {
        wsUrl = getCompilerWsUrl();
      } catch {
        term.writeln(`\r\n\x1b[31m${COMPILER_SETUP_HINT}\x1b[0m`);
        setLoading(false);
        setStatus('error');
        return;
      }

      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            action: 'run',
            language,
            code,
          }),
        );
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as {
            type: string;
            data: string | number;
          };

          if (data.type === 'output') {
            term.write(String(data.data));
          } else if (data.type === 'exit') {
            const exitCode = Number(data.data);
            setLoading(false);
            setStatus(exitCode === 0 ? 'success' : 'error');
            term.writeln(
              `\r\n\x1b[33m--- Process finished with exit code ${exitCode} ---\x1b[0m`,
            );
            closeSocket();
          } else if (data.type === 'error') {
            term.writeln(`\r\n\x1b[31mError: ${data.data}\x1b[0m`);
            setLoading(false);
            setStatus('error');
          }
        } catch {
          term.writeln('\r\n\x1b[31mInvalid message from compiler.\x1b[0m');
          setLoading(false);
          setStatus('error');
        }
      };

      socket.onerror = () => {
        term.writeln(
          '\r\n\x1b[31mCould not connect to the code compiler service.\x1b[0m',
        );
        term.writeln(`\x1b[90m${COMPILER_SETUP_HINT}\x1b[0m`);
        setLoading(false);
        setStatus('error');
      };

      socket.onclose = () => {
        setLoading(false);
        socketRef.current = null;
      };
    },
    [closeSocket, loading, terminalRef],
  );

  const handleTerminalInput = useCallback((data: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          action: 'input',
          data,
        }),
      );
    }
  }, []);

  return {
    run,
    stop,
    handleTerminalInput,
    loading,
    status,
  };
}
