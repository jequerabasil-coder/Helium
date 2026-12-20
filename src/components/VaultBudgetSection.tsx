import { useState } from 'react';
import { EyeOff, KeyRound, MoonStar, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import type { Agent, SecretItem, VpsSettings } from '../types';
import { formatTokens } from '../utils/format';

interface VaultBudgetSectionProps {
  agents: Agent[];
  secrets: SecretItem[];
  vps: VpsSettings;
  savedRamMb: number;
  sleepingCount: number;
  totalTokensToday: number;
  totalTokenLimit: number;
  onUpdateVps: (patch: Partial<VpsSettings>) => void;
  onUpdateAgentLimit: (agentId: string, limit: number) => void;
  onResetDailyTokens: () => void;
  onAddSecret: (keyName: string, rawValue: string, allowedAgentIds: string[]) => void;
  onToggleSecretAgent: (secretId: string, agentId: string) => void;
  onDeleteSecret: (secretId: string) => void;
}

const SLEEP_OPTIONS = [
  { value: 0, label: 'Mati' },
  { value: 5, label: '5 mnt' },
  { value: 10, label: '10 mnt' },
  { value: 15, label: '15 mnt' },
  { value: 30, label: '30 mnt' },
];

export function VaultBudgetSection({
  agents,
  secrets,
  vps,
  savedRamMb,
  sleepingCount,
  totalTokensToday,
  totalTokenLimit,
  onUpdateVps,
  onUpdateAgentLimit,
  onResetDailyTokens,
  onAddSecret,
  onToggleSecretAgent,
  onDeleteSecret,
}: VaultBudgetSectionProps) {
  const [keyName, setKeyName] = useState('');
  const [rawVal, setRawVal] = useState('');
  const [allowedIds, setAllowedIds] = useState<string[]>([]);
  const [showAddSecret, setShowAddSecret] = useState(false);

  const handleAddSecret = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim() || !rawVal.trim()) return;
    onAddSecret(keyName, rawVal, allowedIds);
    setKeyName('');
    setRawVal('');
    setAllowedIds([]);
    setShowAddSecret(false);
  };

  const toggleDraftAllowed = (id: string) => {
    setAllowedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalPct =
    totalTokenLimit > 0
      ? Math.min(100, Math.round((totalTokensToday / totalTokenLimit) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* Mode Tidur Otomatis + Default Rencana 3 Poin */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-[#252830] dark:bg-[#181A1F]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
                <MoonStar className="h-4 w-4 text-blue-500" aria-hidden="true" />
                Mode Tidur Otomatis
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#8E929C]">
                Agent yang nganggur otomatis diistirahatkan agar RAM VPS 4 GB tetap lega. Riwayat & MEMORY.md tetap aman.
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
              Hemat {savedRamMb} MB
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SLEEP_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateVps({ autoSleepMinutes: opt.value })}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors ${
                  vps.autoSleepMinutes === opt.value
                    ? 'bg-slate-900 text-white dark:bg-[#F5F5F7] dark:text-[#111214]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#22252D] dark:text-[#B9BDC7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-[#8E929C] tabular-nums">
            {sleepingCount} agent sedang tidur sekarang. Saat diberi tugas baru, otomatis bangun lagi.
          </p>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between border-t border-slate-100 pt-3 dark:border-[#24272F]">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-[#E5E7EB]">
                Rencana 3 poin sebagai default
              </p>
              <p className="text-xs text-slate-500 dark:text-[#8E929C]">
                Tanya persetujuan rencana dulu sebelum ubah file
              </p>
            </div>
            <input
              type="checkbox"
              checked={vps.defaultRequirePlan}
              onChange={(e) => onUpdateVps({ defaultRequirePlan: e.target.checked })}
              className="h-5 w-5 rounded border-slate-300 accent-blue-600"
            />
          </label>
        </section>

        {/* Rem Biaya Token */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-[#252830] dark:bg-[#181A1F]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
                <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Rem Biaya Token Harian
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#8E929C]">
                Otomatis jeda agent kalau batas harian tercapai supaya tidak looping semalaman.
              </p>
            </div>
            <input
              type="checkbox"
              aria-label="Aktifkan rem biaya token"
              checked={vps.budgetStopEnabled}
              onChange={(e) => onUpdateVps({ budgetStopEnabled: e.target.checked })}
              className="mt-1 h-5 w-5 rounded border-slate-300 accent-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-[#9CA0AA]">Total terpakai hari ini</span>
              <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-[#F5F5F7]">
                {formatTokens(totalTokensToday)} / {formatTokens(totalTokenLimit)} ({totalPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#262932]">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  totalPct >= 90
                    ? 'bg-rose-600'
                    : totalPct >= 70
                    ? 'bg-amber-500'
                    : 'bg-blue-600'
                }`}
                style={{ width: `${totalPct}%` }}
              />
            </div>
          </div>

          {agents.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-[#24272F]">
              {agents.map((ag) => {
                const pct =
                  ag.dailyTokenLimit > 0
                    ? Math.min(100, Math.round((ag.tokensUsedToday / ag.dailyTokenLimit) * 100))
                    : 0;
                return (
                  <div key={ag.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-slate-800 dark:text-[#E5E7EB]">
                        {ag.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums text-[11px] text-slate-500 dark:text-[#8E929C]">
                        <span>{formatTokens(ag.tokensUsedToday)}</span>
                        <span>/</span>
                        <select
                          aria-label={`Batas token harian ${ag.name}`}
                          value={ag.dailyTokenLimit}
                          onChange={(e) => onUpdateAgentLimit(ag.id, Number(e.target.value))}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-800 dark:border-[#30343E] dark:bg-[#111214] dark:text-[#E5E7EB]"
                        >
                          <option value={50_000}>50K</option>
                          <option value={100_000}>100K</option>
                          <option value={150_000}>150K</option>
                          <option value={250_000}>250K</option>
                          <option value={500_000}>500K</option>
                        </select>
                        <span className={pct >= 90 ? 'text-rose-500' : ''}>{pct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={onResetDailyTokens}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#30343E] dark:text-[#D3D6DD] dark:hover:bg-[#23262E]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Hitungan Hari Ini
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Brankas Rahasia */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-[#252830] dark:bg-[#181A1F]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-[#F5F5F7]">
              <KeyRound className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Brankas Rahasia
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#8E929C]">
              Simpan nama kunci API/token di sini agar agent hanya memakainya lewat environment VPS—tidak pernah ikut dikirim mentah ke chat AI. <strong className="font-medium text-slate-700 dark:text-[#D3D6DD]">Di prototipe browser ini, gunakan contoh dummy saja (jangan masukkan kunci produksi asli).</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddSecret((v) => !v)}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-[#F5F5F7] dark:text-[#111214] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showAddSecret ? 'Tutup' : 'Tambah Kunci'}
          </button>
        </div>

        {showAddSecret && (
          <form
            onSubmit={handleAddSecret}
            className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2B2F39] dark:bg-[#141519]"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Nama variabel (mis. OPENROUTER_KEY)"
                required
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
              <input
                type="password"
                value={rawVal}
                onChange={(e) => setRawVal(e.target.value)}
                placeholder="Isi dummy contoh (otomatis disamarkan)"
                required
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
            </div>

            {agents.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E929C]">
                  Agent yang boleh mengakses nama kunci ini:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {agents.map((ag) => {
                    const checked = allowedIds.includes(ag.id);
                    return (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={() => toggleDraftAllowed(ag.id)}
                        className={`min-h-[34px] rounded-lg px-2.5 text-xs font-medium ${
                          checked
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-300 bg-white text-slate-700 dark:border-[#323640] dark:bg-[#1E2026] dark:text-[#D3D6DD]'
                        }`}
                      >
                        {ag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddSecret(false)}
                className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs text-slate-600 dark:border-[#323640] dark:text-[#D3D6DD]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[38px] rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-500"
              >
                Simpan Tersembunyi
              </button>
            </div>
          </form>
        )}

        {secrets.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-slate-500 dark:border-[#2C2F38] dark:text-[#7F838D]">
            Belum ada kunci tersimpan di Brankas.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#24272F]">
            {secrets.map((sec) => (
              <div
                key={sec.id}
                className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-[#F5F5F7]">
                      {sec.keyName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-[#8E929C]">
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                      {sec.maskedHint}
                    </span>
                  </div>
                  {agents.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {agents.map((ag) => {
                        const allowed = sec.allowedAgentIds.includes(ag.id);
                        return (
                          <button
                            key={ag.id}
                            type="button"
                            onClick={() => onToggleSecretAgent(sec.id, ag.id)}
                            className={`min-h-[28px] rounded-md px-2 text-[11px] font-medium transition-colors ${
                              allowed
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-500 dark:bg-[#22252D] dark:text-[#7F838D]'
                            }`}
                          >
                            {ag.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSecret(sec.id)}
                  aria-label={`Hapus ${sec.keyName}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
