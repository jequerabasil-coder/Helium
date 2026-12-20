import type { AgentTask, RiskLevel, TaskStatus } from '../types';

export function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hr lalu`;
}

export function formatClockTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}.${mm}`;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0 dtk';
  if (seconds < 60) return `${seconds} dtk`;
  const min = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${min}m ${rem}d` : `${min}m`;
}

export function formatRamGb(mb: number): string {
  return `${(mb / 1024).toFixed(1)} GB`;
}

export function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K`;
  return String(count);
}

export function statusLabel(status: TaskStatus): string {
  switch (status) {
    case 'queued':
      return 'Antre';
    case 'needs_plan':
      return 'Cek Rencana';
    case 'running':
      return 'Berjalan';
    case 'needs_approval':
      return 'Butuh Izin';
    case 'done':
      return 'Selesai';
    case 'paused':
      return 'Dijeda';
  }
}

export function riskLabel(risk: RiskLevel): string {
  switch (risk) {
    case 'rendah':
      return 'Risiko rendah';
    case 'sedang':
      return 'Risiko sedang';
    case 'tinggi':
      return 'Risiko tinggi';
  }
}

export function statusTextClass(status: TaskStatus): string {
  switch (status) {
    case 'needs_approval':
      return 'text-amber-700 dark:text-amber-400';
    case 'needs_plan':
      return 'text-sky-700 dark:text-sky-400';
    case 'running':
      return 'text-blue-700 dark:text-blue-400';
    case 'done':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'paused':
      return 'text-slate-600 dark:text-slate-400';
    case 'queued':
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function riskTextClass(risk: RiskLevel): string {
  switch (risk) {
    case 'tinggi':
      return 'text-rose-700 dark:text-rose-400';
    case 'sedang':
      return 'text-amber-700 dark:text-amber-400';
    case 'rendah':
      return 'text-emerald-700 dark:text-emerald-400';
  }
}

export function totalDiffStats(task: AgentTask): { added: number; removed: number; files: number } {
  return task.diffs.reduce(
    (acc, d) => ({
      added: acc.added + d.added,
      removed: acc.removed + d.removed,
      files: acc.files + 1,
    }),
    { added: 0, removed: 0, files: 0 }
  );
}

export function getBranchNodes(task: AgentTask, branchId: string) {
  const branchMap = new Map(task.branches.map((b) => [b.id, b]));
  const nodeMap = new Map(task.nodes.map((n) => [n.id, n]));
  const active = branchMap.get(branchId);

  // Collect ancestor nodes from parent branches when forked
  const result = [];
  const direct = task.nodes
    .filter((n) => n.branchId === branchId)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (active?.createdFromNodeId) {
    const ancestors = [];
    let cursor = nodeMap.get(active.createdFromNodeId) ?? null;
    while (cursor) {
      ancestors.unshift(cursor);
      cursor = cursor.parentId ? nodeMap.get(cursor.parentId) ?? null : null;
    }
    result.push(...ancestors);
  }

  result.push(...direct);
  return result;
}
