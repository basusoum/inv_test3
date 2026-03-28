import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle, XCircle, FileSpreadsheet } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DataValidationTab() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/validate', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.status === 'success') {
        setResult(data);
      } else {
        setError(data.message || 'Validation failed');
      }
    } catch (err) {
      setError(err.message || 'Error connecting to server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const renderIcon = (msg) => {
    if (msg.includes('✅') || msg.includes('🎉')) return <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />;
    if (msg.includes('❌')) return <XCircle className="w-5 h-5 text-coral mt-0.5 shrink-0" />;
    if (msg.includes('⚠️')) return <AlertTriangle className="w-5 h-5 text-gold mt-0.5 shrink-0" />;
    return <CheckCircle2 className="w-5 h-5 text-zinc-400 mt-0.5 shrink-0" />;
  };

  const cleanMessage = (msg) => {
    return msg.replace(/[✅❌⚠️🎉]/g, '').trim();
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto pr-2 custom-scrollbar no-scrollbar">
      <div className="mb-8">
        <h2 className="text-2xl font-display font-bold text-white tracking-tight mb-2">Data Validation</h2>
        <p className="text-sm text-zinc-400">Upload your supply chain inventory dataset to run integrity checks and generate KPIs.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Section */}
        <div className="lg:col-span-1 space-y-4">
          <div className="glass p-6 rounded-2xl border border-white/5 bg-[#1C1B18]/60">
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-gold" />
              Upload Source Data
            </h3>
            
            <div className="relative border-2 border-dashed border-white/10 rounded-xl p-8 hover:bg-white/[0.02] transition-colors text-center group">
              <input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <FileSpreadsheet className="w-8 h-8 text-zinc-500 mx-auto mb-3 group-hover:text-gold transition-colors" />
              <p className="text-sm text-white font-medium mb-1 truncate px-2">
                {file ? file.name : "Choose CSV or Excel file"}
              </p>
              <p className="text-xs text-zinc-500">
                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "Drag and drop or click to browse"}
              </p>
            </div>

            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="w-full mt-4 bg-gold hover:bg-gold-light text-[#09090b] font-semibold py-2.5 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? "Processing..." : "Run Validation & KPIs"}
            </button>

            {error && (
              <div className="mt-4 p-3 bg-coral/10 border border-coral/20 rounded-lg text-coral text-xs">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-2 space-y-6 pb-12">
          {result ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              {/* KPIs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(result.kpis || {}).map(([key, value]) => (
                  <div key={key} className="glass p-4 rounded-xl border border-white/5 bg-[#1C1B18]/60">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-mono mb-1 truncate" title={key}>{key}</p>
                    <p className="text-lg font-bold text-white">
                      {typeof value === 'number' ? value.toLocaleString() : value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Validation Messages */}
              <div className="glass p-6 rounded-2xl border border-white/5 bg-[#1C1B18]/60">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-gold" /> 
                  Inspection Report
                </h3>
                <div className="space-y-3">
                  {(result.validation || []).map((msg, i) => (
                    <div key={i} className="flex gap-3 bg-white/[0.02] p-3 rounded-lg border border-white/5 items-start">
                      {renderIcon(msg)}
                      <p className="text-sm text-zinc-300 leading-snug pt-0.5">{cleanMessage(msg)}</p>
                    </div>
                  ))}
                </div>
              </div>

            </motion.div>
          ) : (
             <div className="h-full min-h-[300px] flex items-center justify-center border border-dashed border-white/5 rounded-2xl bg-[#1C1B18]/20">
                <p className="text-sm text-zinc-600">Upload a dataset to see validation insights.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
