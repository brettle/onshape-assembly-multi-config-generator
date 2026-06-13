import React, { useEffect, useRef } from 'react';
import { AppLogEntry } from '../types';
import { Terminal, AlertCircle, PlayCircle, Layers, CheckCircle2, RefreshCcw } from 'lucide-react';

interface OnshapeLiveLogsProps {
  logs: AppLogEntry[];
  totalSteps: number;
  currentStep: number;
  isGenerating: boolean;
  onClearLogs?: () => void;
}

export default function OnshapeLiveLogs({
  logs,
  totalSteps,
  currentStep,
  isGenerating,
  onClearLogs
}: OnshapeLiveLogsProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new logs
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const getLogColor = (type: AppLogEntry['type']) => {
    switch (type) {
      case 'success': return 'text-green-400';
      case 'warning': return 'text-amber-400 font-semibold';
      case 'error': return 'text-red-400 font-bold';
      case 'debug': return 'text-slate-500 font-mono';
      default: return 'text-[#fbf4f4]';
    }
  };

  const percentComplete = totalSteps > 0 ? Math.round((currentStep / totalSteps) * 100) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Header section */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-150">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-[#1A73E8]" />
          <h3 className="text-gray-950 font-bold">Live Execution Dashboard</h3>
        </div>
        
        {onClearLogs && (
          <button
            id="clear-logs-btn"
            onClick={onClearLogs}
            disabled={isGenerating}
            className="text-[11px] text-gray-500 hover:text-gray-700 bg-gray-50 border border-gray-200 hover:bg-gray-100 rounded px-2.5 py-1 disabled:opacity-40 transition-colors"
          >
            Clear Terminal
          </button>
        )}
      </div>

      {/* Progress indicators */}
      {(isGenerating || percentComplete > 0) && (
        <div id="logs-progress-container" className="bg-gray-50 p-4 border border-gray-200 rounded-lg space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-gray-600 flex items-center gap-1.5">
              <RefreshCcw className={`w-3.5 h-3.5 text-[#1A73E8] ${isGenerating ? 'animate-spin' : ''}`} />
              {isGenerating ? `Processing transition step: ${currentStep} of ${totalSteps}` : 'Automation completed'}
            </span>
            <span className={percentComplete === 100 ? 'text-emerald-600 font-bold' : 'text-[#1A73E8] font-bold'}>
              {percentComplete}% Complete
            </span>
          </div>
          
          <div className="h-2 w-full bg-gray-250 rounded-full overflow-hidden border border-gray-200">
            <div
              id="progress-bar-inner"
              className={`h-full transition-all duration-500 ease-out rounded-full ${
                percentComplete === 100 ? 'bg-emerald-500 shadow-sm' : 'bg-[#1A73E8] shadow-sm'
              }`}
              style={{ width: `${percentComplete}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-gray-500 pt-1">
            <div className="border border-gray-200 py-1.5 rounded-lg bg-white">
              <div className="font-semibold text-gray-500">Copies Created</div>
              <div className="font-mono text-xs font-bold text-blue-600 mt-0.5">{currentStep}</div>
            </div>
            <div className="border border-gray-200 py-1.5 rounded-lg bg-white">
              <div className="font-semibold text-gray-500">Parts Inserted</div>
              <div className="font-mono text-xs font-bold text-amber-600 mt-0.5">{currentStep}</div>
            </div>
            <div className="border border-gray-200 py-1.5 rounded-lg bg-white">
              <div className="font-semibold text-gray-500">Mates Cloned</div>
              <div className="font-mono text-xs font-bold text-emerald-600 mt-0.5">{currentStep}</div>
            </div>
          </div>
        </div>
      )}

      {/* Terminal View */}
      <div className="rounded-lg overflow-hidden border border-gray-300 bg-[#1D1F21] p-4 relative shadow-inner">
        {/* Visual glass sheen */}
        <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/[0.015] to-transparent pointer-events-none" />

        <div className="h-64 overflow-y-auto font-mono text-xs space-y-1.5 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {logs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-1 select-none">
              <Terminal className="w-6 h-6 text-gray-600" />
              <span>Terminal dormant. Run a command to begin tracking logs.</span>
            </div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="flex items-start gap-2 border-b border-dashed border-[#151718] pb-1 leading-normal">
                <span className="text-gray-500 shrink-0 select-none">[{log.timestamp}]</span>
                
                {log.type === 'error' && <span className="text-red-500 shrink-0 font-bold">●</span>}
                {log.type === 'success' && <span className="text-emerald-500 shrink-0 font-bold">●</span>}
                {log.type === 'warning' && <span className="text-amber-500 shrink-0 font-bold">●</span>}
                {log.type === 'info' && <span className="text-blue-450 shrink-0">○</span>}
                {log.type === 'debug' && <span className="text-gray-600 shrink-0 font-bold">#</span>}

                <span className={getLogColor(log.type)}>{log.message}</span>
              </div>
            ))
          )}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
}
