import { useEffect, useState } from 'react';
import { Check, Copy, Download, Package, Wand2, X } from 'lucide-react';
import { AGENT_RECIPES } from '../data/seed';
import type { Agent } from '../types';
import { AgentAvatar } from './AgentAvatar';

type FileTab = 'soul' | 'agents' | 'memory';

interface AgentFilesModalProps {
  agent: Agent | null;
  onClose: () => void;
  onSave: (
    agentId: string,
    patch: Pick<Agent, 'soulMd' | 'agentsMd' | 'memoryMd'>
  ) => void;
  onNotify: (msg: string) => void;
}

const FILE_META: Record<FileTab, { filename: string; desc: string }> = {
  soul: {
    filename: 'SOUL.md',
    desc: 'Kepribadian, gaya ngobrol, dan cara agent menjelaskan sesuatu ke kamu.',
  },
  agents: {
    filename: 'AGENTS.md',
    desc: 'Aturan kerja, batas folder, dan perintah mana saja yang wajib minta izin dulu.',
  },
  memory: {
    filename: 'MEMORY.md',
    desc: 'Catatan penting soal project atau VPS supaya nggak perlu diulang tiap hari.',
  },
};

export function AgentFilesModal({
  agent,
  onClose,
  onSave,
  onNotify,
}: AgentFilesModalProps) {
  const [tab, setTab] = useState<FileTab>('soul');
  const [soulMd, setSoulMd] = useState('');
  const [agentsMd, setAgentsMd] = useState('');
  const [memoryMd, setMemoryMd] = useState('');
  const [copied, setCopied] = useState(false);

  const [showHelper, setShowHelper] = useState(false);
  const [qTone, setQTone] = useState('');
  const [qFocus, setQFocus] = useState('');
  const [qRules, setQRules] = useState('');

  useEffect(() => {
    if (agent) {
      setSoulMd(agent.soulMd);
      setAgentsMd(agent.agentsMd);
      setMemoryMd(agent.memoryMd);
      setTab('soul');
      setShowHelper(false);
      setCopied(false);
    }
  }, [agent?.id]);

  if (!agent) return null;

  const currentContent = tab === 'soul' ? soulMd : tab === 'agents' ? agentsMd : memoryMd;
  const setCurrentContent = (val: string) => {
    if (tab === 'soul') setSoulMd(val);
    else if (tab === 'agents') setAgentsMd(val);
    else setMemoryMd(val);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      onNotify(`${FILE_META[tab].filename} disalin`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Gagal menyalin otomatis.');
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([currentContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agent.name}-${FILE_META[tab].filename}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Mengunduh ${FILE_META[tab].filename}`);
  };

  const handleExportCard = () => {
    const payload = {
      name: agent.name,
      role: agent.role,
      model: agent.model,
      workspace: agent.workspace,
      ramMb: agent.ramMb,
      avatarStyle: agent.avatarStyle,
      avatarShape: agent.avatarShape,
      soulMd,
      agentsMd,
      memoryMd,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-${agent.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Kartu agent ${agent.name} diunduh`);
  };

  const handleGenerateFromQuestions = (e: React.FormEvent) => {
    e.preventDefault();
    const tone = qTone.trim() || 'santai, ramah, dan ringkas';
    const focus = qFocus.trim() || agent.role || 'bantu urus kode dan server';
    const rules = qRules.trim() || 'hapus file, git push, migrasi database, atau reload service';

    setSoulMd(`# SOUL.md

## Identitas & Gaya Bicara
- Nama: ${agent.name}
- Gaya ngobrol: ${tone}
- Bahasa utama: Indonesia yang mudah dipahami dari layar HP.`);

    setAgentsMd(`# AGENTS.md

## Fokus Kerja
- Tugas utama: ${focus}
- Folder project: ${agent.workspace}

## Wajib Minta Izin Dulu Sebelum:
- ${rules}`);

    setShowHelper(false);
    setTab('soul');
    onNotify('SOUL.md & AGENTS.md disusun otomatis — bebas diubah');
  };

  const applyRecipe = (recipeId: string) => {
    const found = AGENT_RECIPES.find((r) => r.id === recipeId);
    if (!found) return;
    setSoulMd(found.soulMd);
    setAgentsMd(found.agentsMd);
    setMemoryMd(found.memoryMd);
    onNotify(`Patokan "${found.title}" dimuat — silakan ubah sesukamu`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Edit SOUL.md dan AGENTS.md"
    >
      <button
        type="button"
        aria-label="Tutup editor file agent"
        onClick={onClose}
        className="flex-1 cursor-default"
      />
      <aside className="relative flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-[#252830] dark:bg-[#141519]">
        <header className="shrink-0 border-b border-slate-200 px-5 py-4 dark:border-[#24272F]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AgentAvatar agent={agent} size="md" />
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-900 dark:text-[#F5F5F7]">
                  File Agent · {agent.name}
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-[#8E929C]">
                  Kepribadian, aturan kerja, dan catatan memori
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-[#9CA0AA] dark:hover:bg-[#23262E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#1E2026]">
            {(['soul', 'agents', 'memory'] as FileTab[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTab(k);
                  setCopied(false);
                }}
                className={`min-h-[38px] rounded-lg font-mono text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === k
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B2E36] dark:text-[#F5F5F7]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-[#8E929C]'
                }`}
              >
                {FILE_META[k].filename}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9CA0AA]">
              {FILE_META[tab].desc}
            </p>
          </div>

          {/* Optional helper controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHelper((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#2E323C] dark:bg-[#1E2026] dark:text-[#E5E7EB]"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              {showHelper ? 'Tutup Bantu Isi' : 'Bantu Susun (3 Tanya)'}
            </button>

            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) applyRecipe(e.target.value);
                e.target.value = '';
              }}
              aria-label="Muat patokan resep opsional"
              className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-[#2E323C] dark:bg-[#1E2026] dark:text-[#D3D6DD]"
            >
              <option value="">Muat patokan (opsional)…</option>
              {AGENT_RECIPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          {showHelper && (
            <form
              onSubmit={handleGenerateFromQuestions}
              className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2B2F39] dark:bg-[#191B20]"
            >
              <p className="text-xs font-medium text-slate-800 dark:text-[#E5E7EB]">
                Jawab singkat untuk menyusun draf awal (nanti bebas diedit lagi):
              </p>
              <input
                type="text"
                value={qTone}
                onChange={(e) => setQTone(e.target.value)}
                placeholder="1. Gaya ngobrolnya mau gimana? (mis. santai & ringkas)"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
              <input
                type="text"
                value={qFocus}
                onChange={(e) => setQFocus(e.target.value)}
                placeholder="2. Fokus bantu apa? (mis. cek log VPS & perbaiki API)"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
              <input
                type="text"
                value={qRules}
                onChange={(e) => setQRules(e.target.value)}
                placeholder="3. Apa yang dilarang tanpa izin? (mis. hapus file, reload nginx)"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-500"
              >
                Susun Otomatis
              </button>
            </form>
          )}

          <textarea
            value={currentContent}
            onChange={(e) => setCurrentContent(e.target.value)}
            rows={14}
            spellCheck={false}
            aria-label={`Isi file ${FILE_META[tab].filename}`}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#2A2D36] dark:bg-[#0F1013] dark:text-[#E5E7EB]"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#2E323C] dark:text-[#D3D6DD] dark:hover:bg-[#1E2026]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin {FILE_META[tab].filename}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadMd}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#2E323C] dark:text-[#D3D6DD] dark:hover:bg-[#1E2026]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh .md
            </button>
            <button
              type="button"
              onClick={handleExportCard}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#2E323C] dark:text-[#D3D6DD] dark:hover:bg-[#1E2026]"
            >
              <Package className="h-3.5 w-3.5" />
              Export Kartu (.json)
            </button>
          </div>
        </div>

        <footer className="shrink-0 flex gap-2.5 border-t border-slate-200 px-5 py-4 pb-safe dark:border-[#24272F]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#323640] dark:bg-[#22252D] dark:text-[#E5E7EB]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(agent.id, { soulMd, agentsMd, memoryMd });
              onClose();
            }}
            className="min-h-[46px] flex-1 rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-500"
          >
            Simpan Perubahan
          </button>
        </footer>
      </aside>
    </div>
  );
}
