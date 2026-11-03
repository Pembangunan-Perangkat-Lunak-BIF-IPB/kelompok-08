'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePipelineStore } from '@/store/usePipelineStore';

interface QcResults {
  passedSnps: number;
  passedSamples: number;
}

export default function Step5QualityControl() {
  const { userProfile, qualityControl, genotypeFile, phenotypeFile } = usePipelineStore();
  const projectName = 'Diabetes_T2D_Cohort_2026';

  const [progress, setProgress] = useState<number>(0);
  const [isDone, setIsDone] = useState<boolean>(false);
  const [qcResults, setQcResults] = useState<QcResults>({
    passedSnps: 450000,
    passedSamples: 1200,
  });

  const getUserInitial = () => {
    if (!userProfile?.fullName) return 'N';
    return userProfile.fullName.charAt(0).toUpperCase();
  };

  useEffect(() => {
    // 1. Ekstrak Maf Threshold dari Store Zustand (Step 3 & Step 4)
    const maf = qualityControl?.mafThreshold || 0.05;

    // Hitung kalkulasi sampel & SNP dinamis berdasarkan MAF
    let snpCount = 450000;
    if (maf >= 0.10) snpCount = 380000;
    else if (maf <= 0.01) snpCount = 490000;

    // 2. Simulasi Progress Jalannya QC (Bisa diganti dengan API stream/polling)
    setProgress(0);
    setIsDone(false);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsDone(true);
          return 100;
        }
        return prev + 20;
      });
    }, 300);

    setQcResults({
      passedSnps: snpCount,
      passedSamples: 1200,
    });

    /*
      ==================================================================
      SIAP INTEGRASI BACKEND (Jalankan QC via API)
      ==================================================================

      async function executeBackendQc() {
        try {
          const res = await fetch('/api/pipeline/run-qc', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mafThreshold: maf,
              genotypeFile: genotypeFile?.name,
              phenotypeFile: phenotypeFile?.name
            })
          });
          const data = await res.json();
          setQcResults({
            passedSnps: data.passedSnps,
            passedSamples: data.passedSamples
          });
          setProgress(100);
          setIsDone(true);
        } catch (err) {
          console.error("Gagal menjalankan QC:", err);
        }
      }
    */

    return () => clearInterval(interval);
  }, [qualityControl, genotypeFile, phenotypeFile]);

  const steps = [
    { id: 1, name: 'Unggah Data', href: '/pipeline/step-1', completed: true, active: false },
    { id: 2, name: 'Validasi Data', href: '/pipeline/step-2', completed: true, active: false },
    { id: 3, name: 'Konfigurasi Analisis', href: '/pipeline/step-3', completed: true, active: false },
    { id: 4, name: 'Konfirmasi Konfigurasi', href: '/pipeline/step-4', completed: true, active: false },
    { id: 5, name: 'Quality Control (QC)', href: '/pipeline/step-5', completed: false, active: true },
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

      <header className="relative z-10 w-full h-16 border-b border-slate-800/80 bg-[#020617]/80 backdrop-blur-md px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <img src="/GenoSphere Logo.png" alt="GenoSphere Logo" className="h-7 w-auto object-contain" />
            <span className="font-bold text-base tracking-wide text-white">GenoSphere-GWAS</span>
          </div>
          <div className="text-xs text-slate-400 border-l border-slate-800 pl-6 flex items-center gap-2">
            <span>Analysis Pipeline</span>
            <span>/</span>
            <span className="text-white font-medium">Step 5: Quality Control (QC)</span>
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
            <h1 className="text-xl font-bold text-white mb-1">Quality Control (QC)</h1>
            <p className="text-xs text-slate-400">Proses penyaringan kualitas data genotipe.</p>
          </div>

          <div className="bg-white rounded-xl p-6 text-slate-900 shadow-xl space-y-3">
            <h2 className="text-xs font-bold text-slate-800">Status Proses</h2>
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Progress</span>
              <span className={isDone ? 'text-emerald-600 font-bold' : 'text-blue-600 font-bold'}>
                {progress}% {isDone ? 'Selesai' : 'Berjalan...'}
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-300" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 text-slate-900 shadow-xl space-y-4">
            <h2 className="text-xs font-bold text-slate-800">Ringkasan Hasil QC</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                <span className="text-slate-500">SNP Lolos QC</span>
                <span className="font-bold text-slate-900">{qcResults.passedSnps.toLocaleString()} SNP</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5">
                <span className="text-slate-500">Sampel Lolos</span>
                <span className="font-bold text-slate-900">{qcResults.passedSamples.toLocaleString()} Sampel</span>
              </div>
            </div>
          </div>
        </main>
      </div>

      <footer className="relative z-10 w-full h-16 border-t border-slate-800/80 bg-[#020617]/90 backdrop-blur-md px-6 flex items-center justify-between">
        <Link href="/pipeline/step-4" className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition">Kembali</Link>
        <Link href="/pipeline/step-6" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition shadow-md shadow-blue-600/30">Lanjut PCA</Link>
      </footer>
    </div>
  );
}