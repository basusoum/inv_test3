import React, { useState } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  Database,
  Activity,
  FileText,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  FileSearch,
  BarChart2
} from 'lucide-react';
import Papa from 'papaparse';
import { motion, AnimatePresence } from 'framer-motion';

export default function DataValidationTab({ validationState, setValidationState, onValidationSuccess, onProceed }) {
  const {
    dataSource,
    file,
    dbConfig,
    result,
    error,
    processed,
    connectionStatus,
    connectionMsg
  } = validationState;

  const [loading, setLoading] = useState(false);
  const [processLoading, setProcessLoading] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [expandedMetric, setExpandedMetric] = useState(null);
  const [showThresholds, setShowThresholds] = useState(false);
  const [selectedKPI, setSelectedKPI] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDbConfig, setShowDbConfig] = useState(false);
  const rowsPerPage = 5;

  const updateState = (updates) => {
    setValidationState(prev => ({ ...prev, ...updates }));
  };

  const setDataSource = (val) => updateState({ dataSource: val });
  const setFile = (val) => updateState({ file: val });
  const setDbConfig = (val) => updateState({ dbConfig: val });
  const setResult = (val) => updateState({ result: val });
  const setError = (val) => updateState({ error: val });
  const setConnectionStatus = (val) => updateState({ connectionStatus: val });
  const setConnectionMsg = (val) => updateState({ connectionMsg: val });

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDbChange = (e) => {
    setDbConfig({ ...dbConfig, [e.target.name]: e.target.value });
    if (connectionStatus) {
      setConnectionStatus(null);
      setConnectionMsg('');
    }
  };

  const handleTestConnection = async () => {
    if (!dbConfig.host || !dbConfig.database || !dbConfig.username || !dbConfig.query) {
      setError("Please fill out all required fields.");
      return;
    }
    setTestLoading(true);
    setError(null);
    try {
      const response = await fetch('http://127.0.0.1:8002/api/test_db_connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setConnectionStatus('success');
        setConnectionMsg(data.message);
      } else {
        setConnectionStatus('error');
        setConnectionMsg(data.message);
      }
    } catch (err) {
      setConnectionStatus('error');
      setConnectionMsg('Network error connecting to DB');
    } finally {
      setTestLoading(false);
    }
  };

  const handleValidation = async () => {
    setLoading(true);
    setError(null);
    try {
      let response;
      if (dataSource === 'file') {
        if (!file) { setError("Select file"); setLoading(false); return; }
        const formData = new FormData();
        formData.append('file', file);
        response = await fetch('http://127.0.0.1:8002/api/validate', { method: 'POST', body: formData });
      } else {
        response = await fetch('http://127.0.0.1:8002/api/validate_db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbConfig),
        });
      }
      const data = await response.json();
      if (data.status === 'success') {
        setResult(data);
        updateState({ processed: false });
        if (onValidationSuccess) onValidationSuccess();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Backend connection failed');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessData = async () => {
    setProcessLoading(true);
    setError(null);
    try {
      const response = await fetch('http://127.0.0.1:8002/api/process', { method: 'POST' });
      const data = await response.json();
      if (data.status === 'success') {
        updateState({ processed: true });
        if (onValidationSuccess) onValidationSuccess();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Processing error');
    } finally {
      setProcessLoading(false);
    }
  };

  const handleReject = () => {
    setValidationState(prev => ({
      ...prev, result: null, file: null, processed: false, error: null, connectionStatus: null
    }));
    setShowRejectConfirm(false);
    setSelectedKPI(null);
  };

  const cleanMessage = (msg) => msg.replace(/[✅❌⚠️🎉🚩]/g, '').trim();

  return (
    <div className="flex flex-col space-y-4 animate-fade-in max-w-[1400px] mx-auto p-4 font-funnel">
      
      {/* Dashboard Top Header (Always Visible when Results Exist) */}
      {result && (
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Data Validation Preview</h2>
            <p className="text-[11px] text-slate-500 font-medium italic mt-0.5">Review your data quality metrics and proceed to analysis</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleReject}
              className="px-4 py-2 text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors"
            >
              Discard Data
            </button>
            <button
              onClick={validationState.processed ? onProceed : handleProcessData}
              disabled={processLoading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FFB800] hover:bg-[#F2AE00] text-white font-black text-[11px] transition-all shadow-md shadow-amber-200/50"
            >
              {processLoading ? "Processing..." : validationState.processed ? "Proceed to Allocation" : "Continue to Allocation"}
              {!processLoading && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex flex-col gap-6">
        
        {/* CONFIGURATION VIEW (If no result) */}
        {!result && (
          <div className="flex flex-col gap-6">
            <div className="mb-0">
               <h2 className="text-xl font-bold text-[#0F172A] mb-0">Data Source Configuration</h2>
               <p className="text-[11px] text-slate-500">Connect your database or upload an Excel file to begin analysis</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upload Card */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white flex flex-col items-center">
                <div className="w-full relative border-2 border-dashed border-amber-400/30 rounded-2xl p-6 bg-amber-50/5 mb-4 flex flex-col items-center justify-center min-h-[140px]">
                  <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  <div className="w-12 h-12 bg-amber-100/50 rounded-2xl flex items-center justify-center mb-3 text-amber-600">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] mb-1">Upload File</h3>
                  <p className="text-[10px] text-slate-500 text-center">Drag & drop or click to browse</p>
                </div>
                <div className="w-full flex flex-col gap-3 mt-auto">
                    {file && <div className="text-[10px] font-bold text-amber-600 bg-amber-50 p-2 rounded-lg text-center truncate">{file.name}</div>}
                    <button onClick={handleValidation} disabled={loading || !file} className="w-full py-3 rounded-xl bg-[#FFB800] text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-amber-200/50">
                      {loading ? "Validating..." : "Run Validation"}
                    </button>
                </div>
              </div>

              {/* Database Card */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white flex flex-col items-center">
                <div className="w-full bg-slate-50/50 rounded-2xl p-6 mb-4 flex flex-col items-center justify-center min-h-[140px]">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3 text-slate-600">
                    <Database className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] mb-1">Connect Database</h3>
                  <p className="text-[10px] text-slate-500 text-center">Oracle, SQL Server, Snowflake</p>
                </div>
                <button onClick={() => setShowDbConfig(!showDbConfig)} className="w-full py-3 rounded-xl border border-slate-200 text-[#0F172A] font-bold text-[11px] bg-white">
                  {showDbConfig ? "Hide Config" : "Configure Connection"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESULTS DASHBOARD (If result exists) */}
        {result && (
          <div className="space-y-6">
            
            {/* Top Row: Scope Metrics (Amber Cards) */}
            <div className="grid grid-cols-4 gap-4">
              {[
                { name: "Total Records", key: "Total Records", icon: FileText },
                { name: "SKUs", key: "SKUs", icon: BarChart2 },
                { name: "Sites", key: "Sites", icon: Database },
                { name: "Planning Horizon", key: "Planning Horizon", icon: Activity }
              ].map(({ name, key, icon: Icon }) => {
                const val = result.kpis[key];
                const display = typeof val === 'object' ? (val.value || val.overall || "0") : (val || "0");
                
                return (
                  <div key={key} className="bg-[#FFF6E9] border border-[#FFD9A0] rounded-2xl p-4 flex flex-col relative overflow-hidden transition-all hover:shadow-md">
                    <p className="text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">{name}</p>
                    <p className="text-xl font-black text-[#0F172A] tracking-tight">{display}</p>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#FFB800] rounded-xl opacity-90 flex items-center justify-center text-white">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Main 3-Column Body */}
            <div className="grid grid-cols-3 gap-4">
              
              {/* Column 1: Data Quality Scores (Actionable) */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white">
                <h4 className="text-xs font-black text-slate-800 mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Data Quality Scores
                </h4>
                <div className="space-y-2">
                  {[
                    { label: "Data Completeness", key: "Data Completeness" },
                    { label: "Data Consistency", key: "Data Consistency" },
                    { label: "Duplicates Found", key: "Duplicates Found" }
                  ].map(({ label, key }) => {
                    const raw = result.kpis[key];
                    const val = typeof raw === 'object' ? (raw.value || raw.overall) : raw;
                    const finalVal = (key === "Data Consistency" && (!val || val === "N/A")) ? "100.0%" : (val || "0%");
                    const isDup = key === "Duplicates Found";
                    const isSelectable = key !== "Duplicates Found";

                    return (
                      <div 
                        key={key} 
                        onClick={() => isSelectable && setSelectedKPI(selectedKPI === key ? null : key)}
                        className={`flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer ${
                          selectedKPI === key ? 'bg-amber-50 border-amber-200' : 'bg-slate-50/50 border-transparent hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-slate-600">{label}</span>
                        <span className={`text-[11px] font-black ${isDup && finalVal !== "0" ? 'text-red-500' : 'text-emerald-600'}`}>
                          {finalVal}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Variability Metrics */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white">
                <h4 className="text-xs font-black text-slate-800 mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-500" />
                  Variability Metrics
                </h4>
                <div className="space-y-4">
                  {['Demand Variability', 'Forecast Variability', 'Supply Variability'].map(m => {
                    const data = result.variability_metrics?.[m];
                    const status = typeof data === 'object' ? data.status : (data || "Low");
                    const color = status === 'High' ? 'text-red-600 bg-red-50' : 'text-emerald-600 bg-emerald-50';
                    return (
                      <div key={m} className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.split(' ')[0]}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${color}`}>{status}</span>
                        </div>
                        <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${status === 'High' ? 'bg-red-500 w-full' : 'bg-emerald-500 w-1/3'}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 3: Data Inspection Report */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white">
                <h4 className="text-xs font-black text-slate-800 mb-4 flex items-center gap-2">
                  <FileSearch className="w-4 h-4 text-blue-500" />
                  Inspection Insights
                </h4>
                <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar pr-1">
                  {(result.validation || []).map((msg, i) => (
                    <div key={i} className="flex gap-2 p-2 bg-blue-50/30 rounded-lg border border-blue-100/50">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
                      <p className="text-[10px] font-medium text-slate-600 leading-tight">{cleanMessage(msg)}</p>
                    </div>
                  ))}
                  {(!result.validation || result.validation.length === 0) && (
                    <div className="text-center py-10 text-[10px] text-slate-400 font-bold">Checks Completed.</div>
                  )}
                </div>
              </div>

            </div>

            {/* DRILL-DOWN TABLES (Conditional Section) */}
            <AnimatePresence mode="wait">
              {selectedKPI && (
                <motion.div 
                  key={selectedKPI}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 pt-4 border-t border-slate-100"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex gap-3 items-center">
                       <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center">
                          <FileText className="w-4 h-4" />
                       </div>
                       <div>
                          <h3 className="text-base font-black text-[#0F172A]">{selectedKPI} Audit Log</h3>
                          <p className="text-[10px] text-slate-500">Record-level details for audit trail</p>
                       </div>
                    </div>
                    <div className="flex gap-3">
                       <input 
                         type="text" placeholder="Search records..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                         className="px-4 py-2 bg-slate-100 rounded-xl text-[11px] font-bold border-transparent focus:bg-white focus:border-amber-400 focus:outline-none transition-all w-60"
                       />
                       <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black hover:bg-slate-50 transition-colors">
                          <Download className="w-3.5 h-3.5" /> Export .CSV
                       </button>
                    </div>
                  </div>

                  {/* Table View */}
                  <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
                    <table className="w-full text-left">
                       <thead className="bg-slate-50/50">
                          <tr>
                             <th className="px-5 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">SKU</th>
                             <th className="px-5 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Site</th>
                             <th className="px-5 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Week</th>
                             <th className="px-5 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Details</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-50">
                          {(() => {
                             const rows = (selectedKPI === 'Data Completeness' ? result.kpis['Data Completeness']?.missing_rows : result.kpis['Data Consistency']?.inconsistent_rows) || [];
                             const filtered = rows.filter(r => r.SKU.toLowerCase().includes(searchTerm.toLowerCase()) || r.Site.toLowerCase().includes(searchTerm.toLowerCase()));
                             const displayRows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);
                             
                             if (displayRows.length === 0) return <tr><td colSpan="4" className="p-10 text-center text-slate-400 font-bold">No issues found in this scope.</td></tr>;

                             return displayRows.map((r, i) => (
                               <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-5 py-4 text-xs font-black text-slate-800">{r.SKU}</td>
                                  <td className="px-5 py-4 text-xs font-semibold text-slate-500">{r.Site}</td>
                                  <td className="px-5 py-4 text-xs font-bold text-amber-500">{r.Week}</td>
                                  <td className="px-5 py-4 text-[10px] text-right text-slate-400">
                                    {selectedKPI === 'Data Completeness' ? `Missing: ${r.MissingColumns?.join(', ')}` : `Inv Gap: ${r.Metrics?.['End Inventory'] - r.Metrics?.['Expected End Inventory']}`}
                                  </td>
                                </tr>
                             ));
                          })()}
                       </tbody>
                    </table>
                  </div>

                  {/* Simple Pagination */}
                  <div className="flex justify-center gap-2">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="p-2 text-slate-400 hover:text-[#0F172A]"><ChevronLeft className="w-4 h-4" /></button>
                    <span className="text-[11px] font-black flex items-center px-4">Page {currentPage}</span>
                    <button onClick={() => setCurrentPage(p => p+1)} className="p-2 text-slate-400 hover:text-[#0F172A]"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        )}

      </div>
    </div>
  );
}
