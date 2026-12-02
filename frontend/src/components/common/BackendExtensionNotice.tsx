import { useState } from 'react';
import { ChevronDown, ChevronUp, Plug } from 'lucide-react';
import type { BackendExtensionContract } from '../../types/api';

interface BackendExtensionNoticeProps {
  contract: BackendExtensionContract;
  compact?: boolean;
}

/**
 * Transparent boundary notice displayed where a discovery view awaits
 * a dedicated v3.2+ FastAPI route, documenting the expected contract cleanly.
 */
export function BackendExtensionNotice({
  contract,
  compact = false,
}: BackendExtensionNoticeProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg bg-[#161616] border border-white/10 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#A7A7A7]">
            <Plug className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
            <span>
              {contract.status === 'partial_via_v3_2'
                ? 'Bridged via existing v3.2.0 API'
                : 'Planned backend extension'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#D4D4D4]">
              {contract.method} {contract.proposedPath}
            </span>
          </div>
          {!compact && (
            <h3 className="text-sm font-semibold text-[#F5F5F5]">{contract.feature}</h3>
          )}
          <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed max-w-3xl">
            {contract.currentWorkaround}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#E5E5E5] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          {expanded ? 'Hide contract' : 'View API contract'}
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-white/8 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[#A7A7A7] mb-1.5 font-medium">Expected request</p>
            <pre className="rounded-md bg-[#0C0C0C] border border-white/8 p-3 overflow-x-auto font-mono text-[11px] text-[#E5E5E5]">
              {contract.requestExample}
            </pre>
          </div>
          <div>
            <p className="text-[#A7A7A7] mb-1.5 font-medium">Expected response</p>
            <pre className="rounded-md bg-[#0C0C0C] border border-white/8 p-3 overflow-x-auto font-mono text-[11px] text-[#E5E5E5]">
              {contract.responseExample}
            </pre>
          </div>
          <p className="lg:col-span-2 text-[#A7A7A7] leading-relaxed">{contract.notes}</p>
        </div>
      )}
    </div>
  );
}
