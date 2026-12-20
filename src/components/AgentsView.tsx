import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FileText,
  ImagePlus,
  MoonStar,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatTokens } from '../utils/format';
import {
  AGENT_RECIPES,
  DEFAULT_AGENTS_TEMPLATE,
  DEFAULT_MEMORY_TEMPLATE,
  DEFAULT_SOUL_TEMPLATE,
  MODEL_OPTIONS,
} from '../data/seed';
import type { Agent, AgentTask, AvatarShape, AvatarStyle } from '../types';
import { compressAvatarFromFile } from '../utils/image';
import { AVATAR_SHAPES, AVATAR_STYLES, AgentAvatar } from './AgentAvatar';

interface AgentsViewProps {
  agents: Agent[];
  tasks: AgentTask[];
  defaultOpenForm?: boolean;
  onClearDefaultOpenForm?: () => void;
  onAddAgent: (agent: Omit<Agent, 'id'>) => void;
  onUpdateAgent: (agentId: string, patch: Partial<Omit<Agent, 'id'>>, message?: string) => void;
  onToggleEnabled: (agentId: string) => void;
  onToggleSleep: (agentId: string) => void;
  onUpdateModel: (agentId: string, model: string) => void;
  onLaunchForAgent: (agentId: string) => void;
  onOpenFiles: (agentId: string) => void;
  onNotify: (msg: string) => void;
}

export function AgentsView({
  agents,
  tasks,
  defaultOpenForm,
  onClearDefaultOpenForm,
  onAddAgent,
  onUpdateAgent,
  onToggleEnabled,
  onToggleSleep,
  onUpdateModel,
  onLaunchForAgent,
  onOpenFiles,
  onNotify,
}: AgentsViewProps) {
  const [showForm, setShowForm] = useState(Boolean(defaultOpenForm));
  const [selectedRecipe, setSelectedRecipe] = useState<string>('blank');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [workspace, setWorkspace] = useState('~/projects/');
  const [model, setModel] = useState<string>(MODEL_OPTIONS[0]);
  const [ramMb, setRamMb] = useState(380);
  const [systemHint, setSystemHint] = useState('');
  const [soulMd, setSoulMd] = useState(DEFAULT_SOUL_TEMPLATE);
  const [agentsMd, setAgentsMd] = useState(DEFAULT_AGENTS_TEMPLATE);
  const [memoryMd, setMemoryMd] = useState(DEFAULT_MEMORY_TEMPLATE);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>('slate');
  const [avatarShape, setAvatarShape] = useState<AvatarShape>('circle');
  const [draftFileTab, setDraftFileTab] = useState<'soul' | 'agents'>('soul');

  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');

  const newPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const existingPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const pendingPhotoAgentRef = useRef<string | null>(null);

  useEffect(() => {
    if (defaultOpenForm) {
      setShowForm(true);
      onClearDefaultOpenForm?.();
    }
  }, [defaultOpenForm, onClearDefaultOpenForm]);

  const applyRecipe = (recipeId: string) => {
    const r = AGENT_RECIPES.find((item) => item.id === recipeId);
    if (!r) return;
    setSelectedRecipe(r.id);
    if (r.role) setRole(r.role);
    setWorkspace(r.workspace);
    setRamMb(r.ramMb);
    setAvatarStyle(r.avatarStyle);
    setAvatarShape(r.avatarShape);
    setSoulMd(r.soulMd);
    setAgentsMd(r.agentsMd);
    setMemoryMd(r.memoryMd);
  };

  const handleNewPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressAvatarFromFile(file);
      setAvatarUrl(compressed);
      onNotify('Foto profil dipilih dari galeri');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat foto');
    }
  };

  const handleExistingPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetId = pendingPhotoAgentRef.current;
    pendingPhotoAgentRef.current = null;
    if (!file || !targetId) return;
    try {
      const compressed = await compressAvatarFromFile(file);
      onUpdateAgent(targetId, { avatarUrl: compressed }, 'Foto profil agent diperbarui');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat foto');
    }
  };

  const handleImportCard = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<Agent>;
      if (!parsed.name) {
        onNotify('File JSON tidak memiliki nama agent.');
        return;
      }
      onAddAgent({
        name: parsed.name,
        role: parsed.role || 'Agent Pi CLI',
        model: parsed.model || MODEL_OPTIONS[0],
        workspace: parsed.workspace || '~/projects/app',
        ramMb: typeof parsed.ramMb === 'number' ? parsed.ramMb : 380,
        enabled: true,
        systemHint: parsed.systemHint || '',
        soulMd: parsed.soulMd || DEFAULT_SOUL_TEMPLATE,
        agentsMd: parsed.agentsMd || DEFAULT_AGENTS_TEMPLATE,
        memoryMd: parsed.memoryMd || DEFAULT_MEMORY_TEMPLATE,
        avatarStyle: parsed.avatarStyle || 'cobalt',
        avatarShape: parsed.avatarShape || 'circle',
        isSleeping: false,
        dailyTokenLimit: typeof parsed.dailyTokenLimit === 'number' ? parsed.dailyTokenLimit : 150_000,
        tokensUsedToday: 0,
      });
    } catch {
      onNotify('Gagal membaca file kartu agent (.json).');
    }
  };

  const triggerPhotoForAgent = (agentId: string) => {
    pendingPhotoAgentRef.current = agentId;
    existingPhotoInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddAgent({
      name: name.trim(),
      role: role.trim() || 'Asisten Pribadi',
      workspace: workspace.trim() || '~/projects/app',
      model,
      ramMb,
      enabled: true,
      systemHint: systemHint.trim(),
      soulMd,
      agentsMd,
      memoryMd,
      avatarUrl,
      avatarStyle,
      avatarShape,
      isSleeping: false,
      dailyTokenLimit: 150_000,
      tokensUsedToday: 0,
    });
    setName('');
    setRole('');
    setWorkspace('~/projects/');
    setSystemHint('');
    setSelectedRecipe('blank');
    setSoulMd(DEFAULT_SOUL_TEMPLATE);
    setAgentsMd(DEFAULT_AGENTS_TEMPLATE);
    setMemoryMd(DEFAULT_MEMORY_TEMPLATE);
    setAvatarUrl(undefined);
    setAvatarStyle('slate');
    setAvatarShape('circle');
    setShowForm(false);
  };

  const startEdit = (ag: Agent) => {
    setEditingAgentId(ag.id);
    setEditName(ag.name);
    setEditRole(ag.role);
  };

  const saveEdit = (agentId: string) => {
    if (!editName.trim()) return;
    onUpdateAgent(
      agentId,
      { name: editName.trim(), role: editRole.trim() || 'Agent Pi CLI' },
      'Profil agent disimpan'
    );
    setEditingAgentId(null);
  };

  return (
    <div className="space-y-6">
      <input
        ref={existingPhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleExistingPhotoChange}
      />
      <input
        ref={importJsonRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportCard}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7]">
            Profil Agen
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#8E929C]">
            Atur foto galeri, <span className="font-mono text-xs">SOUL.md</span>, <span className="font-mono text-xs">AGENTS.md</span>, dan <span className="font-mono text-xs">MEMORY.md</span> untuk tiap agent.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => importJsonRef.current?.click()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#1E2026] dark:text-[#E5E7EB] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            {showForm ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
            {showForm ? 'Tutup Form' : 'Tambah Agen'}
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 dark:border-[#252830] dark:bg-[#181A1F]"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
              Buat Agen Baru
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#8E929C]">
              Patokan di bawah opsional—kamu bebas mulai kosong dan tulis sendiri.
            </p>
          </div>

          {/* Optional recipe references */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {AGENT_RECIPES.map((r) => {
              const active = selectedRecipe === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => applyRecipe(r.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-50/70 dark:border-blue-500/80 dark:bg-blue-950/25'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-[#2A2D36] dark:bg-[#1E2026]'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F5F7]">
                    {r.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-[#8E929C]">
                    {r.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Avatar picker */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => newPhotoInputRef.current?.click()}
                className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-blue-500"
                aria-label="Pilih foto profil dari galeri"
              >
                <AgentAvatar
                  agent={{ name: name || 'baru', avatarUrl, avatarStyle, avatarShape }}
                  size="xl"
                />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white dark:border-[#181A1F]">
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              <input
                ref={newPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleNewPhotoChange}
              />

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => newPhotoInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Pilih dari Galeri
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(undefined)}
                    className="flex items-center gap-1 text-xs text-rose-600 hover:underline dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Hapus foto
                  </button>
                )}
              </div>
            </div>

            {!avatarUrl && (
              <div className="space-y-2 sm:pl-4 sm:border-l sm:border-slate-200 dark:sm:border-[#262932]">
                <div className="flex items-center gap-2">
                  {AVATAR_STYLES.map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setAvatarStyle(st.key)}
                      aria-label={`Warna ${st.label}`}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        avatarStyle === st.key
                          ? 'scale-110 ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-[#181A1F]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: st.bg }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {AVATAR_SHAPES.map((sh) => (
                    <button
                      key={sh.key}
                      type="button"
                      onClick={() => setAvatarShape(sh.key)}
                      className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium ${
                        avatarShape === sh.key
                          ? 'bg-slate-900 text-white dark:bg-[#F5F5F7] dark:text-[#111214]'
                          : 'bg-slate-100 text-slate-600 dark:bg-[#23262E] dark:text-[#9CA0AA]'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ag-name" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Nama panggilan
              </label>
              <input
                id="ag-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. Luna atau db-helper"
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
            </div>
            <div>
              <label htmlFor="ag-role" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Tugas utama
              </label>
              <input
                id="ag-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="mis. Urus Backend & Database"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
            </div>
            <div>
              <label htmlFor="ag-ws" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Folder project di VPS
              </label>
              <input
                id="ag-ws"
                type="text"
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
            </div>
            <div>
              <label htmlFor="ag-model" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Model AI
              </label>
              <select
                id="ag-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Inline SOUL.md & AGENTS.md editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                Persona & Aturan (bebas ubah sekarang atau nanti)
              </p>
              <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#22252D]">
                <button
                  type="button"
                  onClick={() => setDraftFileTab('soul')}
                  className={`min-h-[30px] rounded-md px-2.5 font-mono text-[11px] font-medium ${
                    draftFileTab === 'soul'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#313540] dark:text-[#F5F5F7]'
                      : 'text-slate-500 dark:text-[#8E929C]'
                  }`}
                >
                  SOUL.md
                </button>
                <button
                  type="button"
                  onClick={() => setDraftFileTab('agents')}
                  className={`min-h-[30px] rounded-md px-2.5 font-mono text-[11px] font-medium ${
                    draftFileTab === 'agents'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#313540] dark:text-[#F5F5F7]'
                      : 'text-slate-500 dark:text-[#8E929C]'
                  }`}
                >
                  AGENTS.md
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={draftFileTab === 'soul' ? soulMd : agentsMd}
              onChange={(e) =>
                draftFileTab === 'soul' ? setSoulMd(e.target.value) : setAgentsMd(e.target.value)
              }
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#2C303A] dark:bg-[#0F1013] dark:text-[#E5E7EB]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 dark:border-[#323640] dark:text-[#D3D6DD]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-500"
            >
              Simpan Agen
            </button>
          </div>
        </form>
      )}

      {agents.length === 0 && !showForm ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-[#2E323C]">
          <p className="text-sm font-medium text-slate-700 dark:text-[#E5E7EB]">
            Belum ada profil agent
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#8E929C]">
            Tekan Tambah Agen untuk bikin agent pertamamu lengkap dengan SOUL.md & foto galeri.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Agent Pertama
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {agents.map((ag) => {
            const activeCount = tasks.filter(
              (t) => t.agentId === ag.id && (t.status === 'running' || t.status === 'needs_approval')
            ).length;
            const totalCount = tasks.filter((t) => t.agentId === ag.id).length;
            const isEditing = editingAgentId === ag.id;

            return (
              <article
                key={ag.id}
                className={`rounded-2xl border p-5 transition-colors ${
                  ag.enabled
                    ? 'border-slate-200 bg-white dark:border-[#252830] dark:bg-[#181A1F]'
                    : 'border-slate-200/70 bg-slate-50 opacity-75 dark:border-[#22252C] dark:bg-[#141519]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => triggerPhotoForAgent(ag.id)}
                        aria-label={`Ganti foto profil ${ag.name} dari galeri`}
                        className="block rounded-full focus-visible:outline-2 focus-visible:outline-blue-500"
                      >
                        <AgentAvatar agent={ag} size="xl" />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-800 text-white dark:border-[#181A1F] dark:bg-[#2F3440]">
                          <Camera className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </button>
                    </div>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="min-h-[36px] w-full rounded-lg border border-blue-500 bg-white px-2.5 text-sm font-semibold text-slate-900 dark:bg-[#111214] dark:text-[#F5F5F7]"
                          />
                          <input
                            type="text"
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-700 dark:border-[#323640] dark:bg-[#111214] dark:text-[#C7CBD4]"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(ag.id)}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-xs font-medium text-white"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAgentId(null)}
                              className="min-h-[32px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-600 dark:border-[#323640] dark:text-[#C7CBD4]"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[#8E929C]">
                            <span>
                              {!ag.enabled ? 'Nonaktif' : ag.isSleeping ? 'Tidur' : 'Aktif'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {ag.isSleeping ? '0 MB' : `~${ag.ramMb} MB`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{activeCount}/{totalCount} task</span>
                          </div>
                          <h2 className="mt-0.5 truncate text-lg font-bold text-slate-900 dark:text-[#F5F5F7]">
                            {ag.name}
                          </h2>
                          <p className="truncate text-sm text-slate-600 dark:text-[#9CA0AA]">
                            {ag.role}
                          </p>
                          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#7F838D]">
                            Token hari ini: {formatTokens(ag.tokensUsedToday)} / {formatTokens(ag.dailyTokenLimit)}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => onToggleEnabled(ag.id)}
                      className="min-h-[36px] shrink-0 rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#30343E] dark:text-[#D3D6DD] dark:hover:bg-[#23262E]"
                    >
                      {ag.enabled ? 'Off' : 'On'}
                    </button>
                  )}
                </div>

                {/* Quick controls: SOUL/AGENTS/MEMORY + gallery photo + rename */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenFiles(ag.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    SOUL.md & Aturan
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSleep(ag.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-[#23262E] dark:text-[#D3D6DD] dark:hover:bg-[#2D313B]"
                  >
                    <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
                    {ag.isSleeping ? 'Bangunkan' : 'Tidurkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPhotoForAgent(ag.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-[#23262E] dark:text-[#D3D6DD] dark:hover:bg-[#2D313B]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Foto Galeri
                  </button>
                  {ag.avatarUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAgent(ag.id, { avatarUrl: undefined }, 'Kembali ke karakter bawaan')
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset Foto
                    </button>
                  )}
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(ag)}
                      className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-[#8E929C] dark:hover:bg-[#23262E]"
                    >
                      Edit Nama
                    </button>
                  )}
                </div>

                <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_auto] sm:items-end dark:border-[#24272F]">
                  <div>
                    <label
                      htmlFor={`model-${ag.id}`}
                      className="block text-[11px] font-medium text-slate-500 dark:text-[#8E929C]"
                    >
                      Folder <span className="font-mono">{ag.workspace}</span>
                    </label>
                    <select
                      id={`model-${ag.id}`}
                      value={ag.model}
                      onChange={(e) => onUpdateModel(ag.id, e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-[#2E323C] dark:bg-[#111214] dark:text-[#E5E7EB]"
                    >
                      {MODEL_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={!ag.enabled}
                    onClick={() => onLaunchForAgent(ag.id)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-[#F5F5F7] dark:text-[#111214] dark:hover:bg-white whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Kirim Task
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
