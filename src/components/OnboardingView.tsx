import { useState } from 'react';
import { ArrowLeft, Check, Copy, Plus, Server, Sparkles } from 'lucide-react';
import { API_PROVIDER_OPTIONS } from '../data/seed';

interface OnboardingViewProps {
  onConnectVps: (code: string, apiProvider: string) => void;
  onStartEmpty: () => void;
  onLoadDemo: () => void;
  onNotify: (msg: string) => void;
}

const ONE_LINE_INSTALL = `curl -fsSL https://pideck.app/install.sh | bash`;

export function OnboardingView({
  onConnectVps,
  onStartEmpty,
  onLoadDemo,
  onNotify,
}: OnboardingViewProps) {
  const [step, setStep] = useState<'welcome' | 'pair'>('welcome');
  const [code, setCode] = useState('');
  const [apiProvider, setApiProvider] = useState<string>(API_PROVIDER_OPTIONS[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ONE_LINE_INSTALL);
      setCopied(true);
      onNotify('Perintah install disalin');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Gagal menyalin otomatis. Salin manual teks perintahnya.');
    }
  };

  const handlePairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      onNotify('Masukkan 6 digit kode pairing (contoh: 482910)');
      return;
    }
    onConnectVps(clean, apiProvider);
  };

  if (step === 'pair') {
    return (
      <div className="mx-auto max-w-md space-y-6 py-6 sm:py-12">
        <button
          type="button"
          onClick={() => setStep('welcome')}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-[#9CA0AA] dark:hover:text-[#F5F5F7]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali
        </button>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7]">
            Hubungkan VPS dengan Pi CLI
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-[#9CA0AA]">
            Cukup pasang satu mesin <span className="font-mono text-xs">pi</span> di VPS Tencent SGP kamu — nggak perlu install banyak CLI AI terpisah.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#252830] dark:bg-[#181A1F]">
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
              1. Jalankan 1 baris ini di SSH VPS
            </p>
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#0F1013] px-3 py-2.5">
              <code className="flex-1 overflow-x-auto font-mono text-xs text-slate-100 whitespace-nowrap no-scrollbar">
                {ONE_LINE_INSTALL}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Salin perintah"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22252D] text-slate-200 hover:bg-[#2F333E]"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-[#7F838D]">
              Catatan prototipe: installer di atas adalah contoh alur nyata saat daemon backend sudah dibangun. Untuk mencoba sekarang, ketik 6 angka bebas (mis. 482910).
            </p>
          </div>

          <form onSubmit={handlePairSubmit} className="space-y-4 border-t border-slate-100 pt-4 dark:border-[#24272F]">
            <div>
              <label htmlFor="pair-provider" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                2. Pilih provider utama untuk API key
              </label>
              <select
                id="pair-provider"
                value={apiProvider}
                onChange={(e) => setApiProvider(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              >
                {API_PROVIDER_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pair-code" className="block text-xs font-medium text-slate-600 dark:text-[#9CA0AA]">
                3. Kode pairing 6 digit dari terminal VPS
              </label>
              <input
                id="pair-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="482910"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-center font-mono text-lg tracking-[0.35em] text-slate-900 focus:border-blue-500 focus:outline-none dark:border-[#323640] dark:bg-[#111214] dark:text-[#F5F5F7]"
              />
            </div>

            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-500 active:scale-[0.98]"
            >
              Simulasikan Sambung & Lanjut
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center py-8 sm:py-16">
      <div className="space-y-2 text-center sm:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5F7] text-balance">
          Belum ada agent yang dibuat
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9CA0AA]">
          Mulai dari ruang kosong. Kamu bisa sambungkan VPS SGP dulu (cukup 1 mesin Pi CLI), atau langsung bikin agent pertamamu dengan <span className="font-mono text-xs">SOUL.md</span> dan <span className="font-mono text-xs">AGENTS.md</span> buatanmu sendiri.
        </p>
      </div>

      <div className="mt-7 space-y-3">
        <button
          type="button"
          onClick={onStartEmpty}
          className="flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl bg-blue-600 px-5 text-left text-white transition-colors hover:bg-blue-500 active:scale-[0.99]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Plus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Buat Agent Pertama</span>
            <span className="block text-xs text-blue-100">
              Mulai kosong atau pakai resep opsional + foto galeri
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStep('pair')}
          className="flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 text-left transition-colors hover:border-slate-300 dark:border-[#282B34] dark:bg-[#181A1F] dark:hover:border-[#363A46]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#23262E] dark:text-[#E5E7EB]">
            <Server className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900 dark:text-[#F5F5F7]">
              Hubungkan VPS SGP (1 Baris)
            </span>
            <span className="block text-xs text-slate-500 dark:text-[#8E929C]">
              Panduan pasang Pi CLI + pairing kode 6 digit
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onLoadDemo}
          className="flex min-h-[52px] w-full items-center gap-3.5 rounded-2xl border border-dashed border-slate-300 px-5 text-left transition-colors hover:bg-slate-100/70 dark:border-[#2E323C] dark:hover:bg-[#181A1F]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-[#9CA0AA]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-slate-700 dark:text-[#D3D6DD]">
              Coba Lihat Contoh 4 Agent Demo
            </span>
            <span className="block text-xs text-slate-500 dark:text-[#7F838D]">
              Langsung isi papan paralel & antrean izin untuk eksplorasi
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
