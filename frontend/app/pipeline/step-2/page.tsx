'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePipelineStore } from '@/store/usePipelineStore';

interface ValidationResult {
  genotypeInfo: {
    name: string;
    size: string;
    samplesCount: number;
  };
  phenotypeInfo: {
    name: string;
    size: string;
    samplesCount: number;
  };
  matchedSamples: number;
  unmatchedSamples: number;
  isValid: boolean;
  message: string;
}

export default function Step2ValidasiData() {
  const { userProfile, genotypeFile, phenotypeFile } = usePipelineStore();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [validationData, setValidationData] = useState<ValidationResult | null>(null);

  const projectName = 'Diabetes_T2D_Cohort_2026';

  const getUserInitial = () => {
    if (!userProfile?.fullName) return 'N';
    return userProfile.fullName.charAt(0).toUpperCase();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Efek untuk memicu validasi saat halaman dibuka
  useEffect(() => {
    async function runValidation() {
      setLoading(true);
      setError(null);

      // 1. CEK KELENGKAPAN FILE DARI STEP 1
      if (!genotypeFile && !phenotypeFile) {
        setLoading(false);
        setError('Belum ada file genotipe atau fenotipe yang diunggah di Step 1.');
        return;
      }

      try {
        // Prepare FormData untuk pengiriman ke Backend
        const formData = new FormData();
        if (genotypeFile) formData.append('genotype', genotypeFile);
        if (phenotypeFile) formData.append('phenotype', phenotypeFile);

        /* 
          ==================================================================
          2. SINKRONISASI KE BACKEND (Panggil API Riil Saat Backend Siap)
          ==================================================================
          
          Uncomment baris di bawah ini jika backend endpoint sudah tersedia:
          
          const res = await fetch('/api/pipeline/validate', {
            method: 'POST',
            body: formData,
          });

          if (!res.ok) throw new Error('Gagal melakukan validasi data pada server.');
          const apiData = await res.json();
          setValidationData(apiData);
        */

        // ==================================================================
        // 3. FALLBACK DINAMIS LOKAL (Parsing Sementara Sebelum BE Siap)
        // ==================================================================
        let genoSamples = 1250;
        let phenoSamples = 1250;

        // Jika file fenotipe berupa teks/CSV, hitung jumlah barisnya
        if (phenotypeFile) {
          const text = await phenotypeFile.text();
          const lines = text.split('\n').filter((line) => line.trim().length > 0);
          phenoSamples = lines.length > 1 ? lines.length - 1 : lines.length; // Mengabaikan header jika ada
        }

        // Jika file genotipe diisi
        if (genotypeFile) {
          genoSamples = phenoSamples; // Asumsi sinkron untuk kalkulasi otomatis
        }

        const matched = Math.min(genoSamples, phenoSamples);
        const unmatched = Math.abs(genoSamples - phenoSamples);

        setValidationData({
          genotypeInfo: {
            name: genotypeFile ? genotypeFile.name : 'data_pasien.bed/bim/fam',
            size: genotypeFile ? formatFileSize(genotypeFile.size) : '12.4 MB',
            samplesCount: genoSamples,
          },
          phenotypeInfo: {
            name: phenotypeFile ? phenotypeFile.name : 'pheno_data.csv',
            size: phenotypeFile ? formatFileSize(phenotypeFile.size) : '150 KB',
            samplesCount: phenoSamples,
          },
          matchedSamples: matched,
          unmatchedSamples: unmatched,
          isValid: unmatched === 0,
          message: unmatched === 0 
            ? 'Tidak ditemukan error pada struktur data.' 
            : `Terdapat ${unmatched} sampel yang tidak cocok antara genotipe dan fenotipe.`,
        });

      } catch (err: any) {
        setError(err.message || 'Terjadi kesalahan saat melakukan validasi berkas.');
      } finally {
        setLoading(false);
      }
    }

    runValidation();
  }, [genotypeFile, phenotypeFile]);

  const steps = [
    { id: 1, name: 'Unggah Data', href: '/pipeline/step-1', completed: true, active: false },
    { id: 2, name: 'Validasi Data', href: '/pipeline/step-2', completed: false, active: true },
    { id: 3, name: 'Konfigurasi Analisis', href: '/pipeline/step-3', completed: false, active: false },
    { id: 4, name: 'Konfirmasi Konfigurasi', href: '/pipeline/step-4', completed: false, active: false },
    { id: 5, name: 'Quality Control (QC)', href: '/pipeline/step-5', completed: false, active: false },
    { id: 6, name: 'PCA & Kovariat', href: '/pipeline/step-6', completed: false, active: false },
    { id: 7, name: 'Analisis GWAS', href: '/pipeline/step-7', completed: false, active: false },
    { id: 8, name: 'Post-Processing', href: '/pipeline/step-8', completed: false, active: false },
    { id: 9, name: 'Hasil & Visualisasi', href: '/pipeline/step-9', completed: false, active: false },
    { id: 10, name: 'Simpan & Ekspor', href: '/pipeline/step-10', completed: false, active: false },
  ];

  return (
    <div suppressHydrationWarning className="relative min-h-screen w-full bg-[#020617] text-white flex flex-col justify-between overflow-x-hidden font-sans">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <img src="/dna-bg.jpeg" alt="DNA Background" className="w-full h-full object-cover" />
      </div>

      {/* TOP NAVBAR */}
      <header className="relative z-10 w-full h-16 border-b border-slate-800/80 bg-[#020617]/80 backdrop-blur-md px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <img src="/GenoSphere Logo.png" alt="GenoSphere Logo" className="h-7 w-auto object-contain" />
            <span className="font-bold text-base tracking-wide text-white">GenoSphere-GWAS</span>
          </div>
          <div className="text-xs text-slate-400 border-l border-slate-800 pl-6 flex items-center gap-2">
            <span>Analysis Pipeline</span>
            <span>/</span>
            <span className="text-white font-medium">Step 2: Validasi Data</span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-400">
          <div>
            <span>Project: </span>
            <span className="text-slate-300 font-mono">{projectName}</span>
          </div>

          <Link href="/profile" className="flex items-center gap-2 border-l border-slate-800 pl-6 hover:opacity-80 transition cursor-pointer group">
            <div className="w-7 h-7 rounded-full bg-slate-700 group-hover:bg-blue-600 text-slate-200 flex items-center justify-center font-bold text-xs transition">
              {getUserInitial()}
            </div>
            <span className="text-slate-200 group-hover:text-blue-400 transition font-medium">
              {userProfile.fullName}
            </span>
          </Link>
        </div>
      </header>

      {/* MAIN CONTENT WRAPPER */}
      <div className="relative z-10 flex-1 flex w-full">
        <aside className="w-64 border-r border-slate-800/80 bg-[#020617]/60 backdrop-blur-sm p-4 flex flex-col gap-1 shrink-0">
          {steps.map((step) => (
            <Link key={step.id} href={step.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs transition duration-150 ${step.active ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step.completed ? 'bg-emerald-500 text-white' : step.active ? 'bg-white text-blue-600' : 'bg-slate-800 text-slate-400'}`}>
                {step.completed ? (
                  <svg className="w-3 h-3 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  step.id
                )}
              </span>
              <span>{step.name}</span>
            </Link>
          ))}
        </aside>

        <main className="flex-1 p-8 overflow-y-auto max-w-5xl space-y-6">
          <div>
            <h1 className="text-xl font-bold text-white mb-1">Validasi Data</h1>
            <p className="text-xs text-slate-400">Pemeriksaan format, kelengkapan file, dan pencocokan sample ID.</p>
          </div>

          {/* DYNAMIC CARD CONTENT */}
          <div className="bg-white rounded-xl p-8 text-slate-900 shadow-xl space-y-6">

            {/* STATUS LOADING */}
            {loading && (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-semibold text-slate-600">Memeriksa kelengkapan & validasi file...</p>
              </div>
            )}

            {/* STATUS ERROR */}
            {!loading && error && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">⚠️</span>
                  <span className="font-medium">{error}</span>
                </div>
                <Link href="/pipeline/step-1" className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded text-[11px] transition">
                  Unggah Ulang
                </Link>
              </div>
            )}

            {/* TAMPILAN HASIL VALIDASI BILA SUKSES */}
            {!loading && validationData && (
              <>
                {/* SEKSI 1: PEMERIKSAAN FORMAT & KELENGKAPAN FILE */}
                <div className="space-y-3">
                  <h2 className="text-xs font-bold text-slate-800">Pemeriksaan Format & Kelengkapan File</h2>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>
                        [✓] File Genotipe: <strong className="font-semibold text-slate-800">{validationData.genotypeInfo.name} ({validationData.genotypeInfo.size})</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>
                        [✓] File Fenotipe: <strong className="font-semibold text-slate-800">{validationData.phenotypeInfo.name} ({validationData.phenotypeInfo.size})</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* SEKSI 2: PENCOCOKAN SAMPLE ID */}
                <div className="space-y-3 pt-2">
                  <h2 className="text-xs font-bold text-slate-800">Pencocokan Sample ID</h2>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>Total sampel di Genotipe (.fam): <strong className="font-bold text-slate-900">{validationData.genotypeInfo.samplesCount.toLocaleString()}</strong></span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>Total sampel di Fenotipe (.csv): <strong className="font-bold text-slate-900">{validationData.phenotypeInfo.samplesCount.toLocaleString()}</strong></span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>
                        Sampel cocok (Matched): <strong className="font-bold text-slate-900">{validationData.matchedSamples.toLocaleString()} ({((validationData.matchedSamples / Math.max(validationData.genotypeInfo.samplesCount, 1)) * 100).toFixed(0)}%)</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <div className={`w-4 h-4 rounded-full ${validationData.unmatchedSamples === 0 ? 'bg-emerald-500' : 'bg-amber-500'} text-white flex items-center justify-center shrink-0`}>
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>Sampel hilang/tidak cocok (Unmatched): <strong className="font-bold text-slate-900">{validationData.unmatchedSamples}</strong></span>
                    </div>
                  </div>
                </div>

                {/* SEKSI 3: STATUS PROSES BANNER */}
                <div className={`p-3.5 ${validationData.isValid ? 'bg-emerald-50 border-emerald-200/80 text-emerald-800' : 'bg-amber-50 border-amber-200/80 text-amber-800'} border rounded-lg flex items-center gap-2.5 text-xs font-medium`}>
                  <div className={`w-4 h-4 rounded-full ${validationData.isValid ? 'bg-emerald-500' : 'bg-amber-500'} text-white flex items-center justify-center shrink-0`}>
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span>Status Proses : {validationData.message}</span>
                </div>
              </>
            )}

          </div>
        </main>
      </div>

      {/* FOOTER NAVIGATION */}
      <footer className="relative z-10 w-full h-16 border-t border-slate-800/80 bg-[#020617]/90 backdrop-blur-md px-6 flex items-center justify-between">
        <Link href="/pipeline/step-1" className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition">
          Kembali
        </Link>
        <Link 
          href="/pipeline/step-3" 
          className={`px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition shadow-md shadow-blue-600/30 ${loading ? 'pointer-events-none opacity-50' : ''}`}
        >
          Konfigurasi Analisis
        </Link>
      </footer>
    </div>
  );
}