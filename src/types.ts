export type TabKey = 'board' | 'approvals' | 'agents' | 'vps';

export type TaskStatus = 'queued' | 'running' | 'needs_approval' | 'done' | 'paused';

export type RiskLevel = 'rendah' | 'sedang' | 'tinggi';

export type AvatarStyle = 'berry' | 'cobalt' | 'sage' | 'amber' | 'plum' | 'slate';

export type AvatarShape = 'circle' | 'diamond' | 'rounded';

export type SessionNodeKind =
  | 'prompt'
  | 'read'
  | 'edit'
  | 'bash'
  | 'approval'
  | 'note'
  | 'done';

export interface SessionBranch {
  id: string;
  label: string;
  createdFromNodeId?: string;
  createdAt: number;
}

export interface SessionNode {
  id: string;
  branchId: string;
  parentId: string | null;
  kind: SessionNodeKind;
  title: string;
  detail: string;
  command?: string;
  riskLevel?: RiskLevel;
  timestamp: number;
  approvedState?: 'pending' | 'approved' | 'rejected';
  diffStat?: string;
}

export interface DiffLine {
  type: 'ctx' | 'add' | 'del';
  lineNo: string;
  content: string;
}

export interface FileDiff {
  path: string;
  added: number;
  removed: number;
  lines: DiffLine[];
}

export interface PendingApproval {
  nodeId: string;
  actionType: 'bash' | 'edit' | 'deploy';
  summary: string;
  command: string;
  reason: string;
  riskLevel: RiskLevel;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  model: string;
  workspace: string;
  ramMb: number;
  enabled: boolean;
  systemHint: string;
  soulMd: string;
  agentsMd: string;
  memoryMd: string;
  avatarUrl?: string;
  avatarStyle?: AvatarStyle;
  avatarShape?: AvatarShape;
}

export interface AgentRecipe {
  id: string;
  title: string;
  summary: string;
  role: string;
  workspace: string;
  avatarStyle: AvatarStyle;
  avatarShape: AvatarShape;
  ramMb: number;
  soulMd: string;
  agentsMd: string;
  memoryMd: string;
}

export interface AgentTask {
  id: string;
  agentId: string;
  title: string;
  prompt: string;
  status: TaskStatus;
  progress: number;
  currentStepLabel: string;
  createdAt: number;
  updatedAt: number;
  activeBranchId: string;
  branches: SessionBranch[];
  nodes: SessionNode[];
  diffs: FileDiff[];
  pendingApproval?: PendingApproval;
  durationSec: number;
  scriptCursor: number;
}

export interface VpsSettings {
  providerLabel: string;
  region: string;
  vcpu: number;
  ramTotalMb: number;
  osOverheadMb: number;
  maxConcurrent: number;
  autoNotifyTelegram: boolean;
  theme: 'light' | 'dark';
  setupComplete: boolean;
  vpsConnected: boolean;
  pairingCode?: string;
  apiProvider?: string;
}

export interface AppState {
  agents: Agent[];
  tasks: AgentTask[];
  vps: VpsSettings;
}
