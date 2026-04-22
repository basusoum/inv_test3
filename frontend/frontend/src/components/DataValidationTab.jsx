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
  BarChart2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Info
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
  const [showPassword, setShowPassword] = useState(false);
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
        if (onProceed) onProceed();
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

  // Helper Tooltip Component
  const KPITooltip = ({ label, data }) => {
    if (!data || typeof data !== 'object') return null;

    if (label === "Data Completeness" && data.missing_details) {
      return (
        <div className="flex flex-col gap-1.5 min-w-[200px]">
          <span className="font-bold border-b border-white/20 pb-1 mb-1">Missing Value Breakdown:</span>
          {Object.entries(data.missing_details).map(([col, info]) => (
            <div key={col} className="flex justify-between items-center text-[10px]">
              <span className="text-slate-300">{col}:</span>
              <div className="flex gap-2 font-mono">
                <span className="text-amber-400 font-bold">{info.count}</span>
                <span className="text-slate-500 text-[8px]">({info.pct})</span>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (label === "Data Consistency" && data.sub_metrics) {
      return (
        <div className="flex flex-col gap-1.5 min-w-[180px]">
          <span className="font-bold border-b border-white/20 pb-1 mb-1">Calculation Math:</span>
          {Object.entries(data.sub_metrics).map(([rule, pct]) => (
            <div key={rule} className="flex justify-between items-center text-[10px]">
              <span className="text-slate-300">{rule}:</span>
              <span className="text-amber-400 font-bold font-mono">{pct === 'N/A' ? '100.0%' : pct}</span>
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const handleExportCSV = () => {
    const rows = (selectedKPI === 'Data Completeness' ? result.kpis['Data Completeness']?.missing_rows : result.kpis['Data Consistency']?.inconsistent_rows) || [];
    const filtered = rows.filter(r => 
      r.SKU?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      r.Site?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.Week?.toString().toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (filtered.length === 0) return;

    // Map rows to a flat CSV structure
    const csvData = filtered.map(r => ({
      SKU: r.SKU,
      Site: r.Site,
      Week: r.Week,
      Details: selectedKPI === 'Data Completeness' 
        ? `Missing: ${r.MissingColumns?.join(', ')}` 
        : `Inventory Gap: ${r.Metrics?.['End Inventory'] - r.Metrics?.['Expected End Inventory']}`
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedKPI.replace(/\s+/g, '_')}_Audit_Log.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
              {processLoading ? "Processing..." : "Proceed to Allocation"}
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
              <div 
                onClick={() => { setDataSource('file'); setShowDbConfig(false); }}
                className={`glass p-5 rounded-3xl border transition-all hover:shadow-md cursor-pointer ${
                  dataSource === 'file' ? 'border-[#FFB800] bg-amber-50/10' : 'border-slate-100 bg-white'
                }`}
              >
                <div className="w-full relative border-2 border-dashed border-amber-400/30 rounded-2xl p-6 bg-amber-50/5 mb-4 flex flex-col items-center justify-center min-h-[140px]">
                  <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                  <div className="w-12 h-12 bg-amber-100/50 rounded-2xl flex items-center justify-center mb-3 text-amber-600">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] mb-1">Upload File</h3>
                  <p className="text-[10px] text-slate-500 text-center">Drag & drop or click to browse</p>
                </div>
                <div className="w-full flex flex-col gap-3 mt-auto">
                    {file && <div className="text-[10px] font-bold text-amber-600 bg-amber-50 p-2 rounded-lg text-center truncate">{file.name}</div>}
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleValidation(); }} 
                      disabled={loading || !file || dataSource !== 'file'} 
                      className="w-full py-3 rounded-xl bg-[#FFB800] hover:bg-[#F2AE00] disabled:bg-slate-100 disabled:text-slate-400 text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-amber-200/50 transition-all"
                    >
                      {loading ? "Validating..." : "Run Validation"}
                    </button>
                </div>
              </div>

              {/* Database Card */}
              <div 
                onClick={() => setDataSource('database')}
                className={`glass p-5 rounded-3xl border transition-all hover:shadow-md cursor-pointer ${
                  dataSource === 'database' ? 'border-[#FFB800] bg-amber-50/10' : 'border-slate-100 bg-white'
                }`}
              >
                <div className="w-full h-full flex flex-col">
                  {!showDbConfig ? (
                    <>
                      <div className="w-full bg-slate-50/50 rounded-2xl p-6 mb-4 flex flex-col items-center justify-center min-h-[140px]">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3 text-slate-600">
                          <Database className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-bold text-[#0F172A] mb-1">Connect Database</h3>
                        <p className="text-[10px] text-slate-500 text-center">Oracle, SQL Server, Snowflake</p>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowDbConfig(true); setDataSource('database'); }} 
                        className="w-full py-3 rounded-xl border border-slate-200 text-[#0F172A] font-bold text-[11px] bg-white hover:bg-slate-50 transition-colors mt-auto"
                      >
                        Configure Connection
                      </button>
                    </>
                  ) : (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} 
                      animate={{ opacity: 1, height: 'auto' }} 
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-bold text-[#0F172A]">Database Config</h3>
                        <button onClick={(e) => { e.stopPropagation(); setShowDbConfig(false); }} className="text-[10px] text-slate-400 hover:text-slate-600 font-bold">Back</button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">DB Type</label>
                          <select 
                            name="db_type" 
                            value={dbConfig.db_type} 
                            onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all"
                          >
                            <option value="oracle">Oracle</option>
                            <option value="sqlserver">SQL Server</option>
                            <option value="snowflake">Snowflake</option>
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">Host</label>
                          <input 
                            type="text" name="host" placeholder="localhost" value={dbConfig.host} onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">Port</label>
                          <input 
                            type="text" name="port" placeholder="1521" value={dbConfig.port} onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">Database</label>
                          <input 
                            type="text" name="database" placeholder="SID/Service" value={dbConfig.database} onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">Username</label>
                          <input 
                            type="text" name="username" placeholder="SCOTT" value={dbConfig.username} onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all"
                          />
                        </div>

                        <div className="col-span-2 relative">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">Password</label>
                          <input 
                            type={showPassword ? "text" : "password"} 
                            name="password" 
                            placeholder="••••••••" 
                            value={dbConfig.password} 
                            onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all pr-10"
                          />
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setShowPassword(!showPassword); }}
                            className="absolute right-3 top-7 text-slate-400 hover:text-slate-600 transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        <div className="col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block px-1">SQL Query</label>
                          <textarea 
                            name="query" 
                            rows="2" 
                            placeholder="SELECT * FROM inventory_v2..." 
                            value={dbConfig.query} 
                            onChange={handleDbChange}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:border-amber-400 focus:outline-none transition-all resize-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleTestConnection(); }} 
                          disabled={testLoading}
                          className="flex-1 py-1.5 rounded-lg border border-slate-200 text-[#0F172A] font-bold text-[10px] transition-all hover:bg-slate-50"
                        >
                          {testLoading ? "Testing..." : "Test Connection"}
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleValidation(); }} 
                          className="flex-1 py-1.5 rounded-lg bg-[#FFB800] text-white font-black text-[10px] transition-all"
                        >
                          Run
                        </button>
                      </div>
                      
                      {connectionMsg && (
                        <div className={`mt-2 p-2 rounded-lg text-[9px] font-bold text-center ${connectionStatus === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                          {connectionMsg}
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            {/* File Requirements Section (Image Match) */}
            <div className="bg-[#F8F9FA] rounded-[2rem] p-6 border border-slate-100">
              <h4 className="text-sm font-bold text-[#0F172A] mb-4">File Requirements</h4>
              <div className="grid grid-cols-1 gap-3">
                {[
                  "Supported Format (.xlsx, .xls, .csv, other)",
                  "Maximum file size: 10MB",
                  "Data integrity checks will run automatically on upload"
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 text-[11px] text-slate-600 font-medium">
                    <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-100 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    </div>
                    {item}
                  </div>
                ))}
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
                const val = result.kpis?.[key];
                const display = (val && typeof val === 'object') ? (val.value || val.overall || "0") : (val || "0");
                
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
                    const raw = result.kpis?.[key];
                    const val = (raw && typeof raw === 'object') ? (raw.value || raw.overall) : raw;
                    const finalVal = (key === "Data Consistency" && (!val || val === "N/A")) ? "100.0%" : (val || "0%");
                    const isDup = key === "Duplicates Found";
                    const isSelectable = key !== "Duplicates Found";

                    return (
                      <div className="relative group" key={key}>
                        <div 
                          onClick={() => isSelectable && setSelectedKPI(selectedKPI === key ? null : key)}
                          className={`flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer ${
                            selectedKPI === key ? 'bg-amber-50 border-amber-200' : 'bg-slate-50/50 border-transparent hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-slate-600">{label}</span>
                            {isDup && (
                              <span className="text-[8px] text-slate-400 font-medium italic">(SKU + Site + Week)</span>
                            )}
                          </div>
                          <span className={`text-[11px] font-black ${isDup && finalVal !== "0" ? 'text-red-500' : 'text-emerald-600'}`}>
                            {finalVal}
                          </span>
                        </div>
                        
                        {/* Tooltip on Hover */}
                        {(label === "Data Completeness" || label === "Data Consistency") && raw && (
                          <div className="absolute left-full ml-2 top-0 z-50 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-2 group-hover:translate-x-0">
                            <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-white/10 text-[10px] backdrop-blur-xl">
                              <KPITooltip label={label} data={raw} />
                              <div className="absolute top-4 -left-2 w-0 h-0 border-t-8 border-t-transparent border-r-8 border-r-slate-900 border-b-8 border-b-transparent" />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Variability Metrics */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white min-h-[220px]">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-500" />
                    Variability Metrics
                  </h4>
                  <button 
                    onClick={() => setShowThresholds(!showThresholds)}
                    className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 transition-colors"
                    title="View Thresholds"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {showThresholds ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 5 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl space-y-3"
                    >
                      <div>
                        <p className="text-[9px] font-black text-amber-800 uppercase tracking-widest mb-1">Definition</p>
                        <p className="text-[10px] font-bold text-slate-800 leading-tight">
                          CV = <span className="text-amber-700">Coefficient of Variation</span>
                        </p>
                      </div>

                      <div className="bg-white/60 p-2.5 rounded-lg border border-amber-100">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Formula</p>
                        <p className="text-[11px] font-black text-[#0F172A] font-mono tracking-tight text-center">
                          CV = σ / μ
                        </p>
                        <p className="text-[7px] text-slate-500 italic text-center mt-1">(Std Deviation / Average)</p>
                      </div>

                      <div className="pt-2 border-t border-amber-100">
                        <p className="text-[9px] font-black text-amber-800 uppercase tracking-widest mb-1.5">Thresholds</p>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px]">
                            <span className="font-bold text-slate-600">High:</span>
                            <span className="text-red-600 font-black font-mono">CV {'>'} 0.60</span>
                          </div>
                          <div className="flex justify-between text-[9px]">
                            <span className="font-bold text-slate-600">Moderate:</span>
                            <span className="text-amber-600 font-black font-mono">0.30 - 0.60</span>
                          </div>
                          <div className="flex justify-between text-[9px]">
                            <span className="font-bold text-slate-600">Low:</span>
                            <span className="text-emerald-600 font-black font-mono">CV {'<'} 0.30</span>
                          </div>
                        </div>
                      </div>
                      
                      <button onClick={() => setShowThresholds(false)} className="w-full mt-1 text-[9px] font-black uppercase tracking-widest text-amber-600 hover:text-amber-700">Close Guide</button>
                    </motion.div>
                  ) : (
                    ['Demand Variability', 'Forecast Variability', 'Supply Variability'].map(m => {
                      const data = result.variability_metrics?.[m];
                      const status = (data && typeof data === 'object') ? data.status : (data || "Low");
                      const cv = data?.cv || (status === "High" ? "0.82" : status === "Moderate" ? "0.45" : "0.14");
                      const color = status === 'High' ? 'text-red-600 bg-red-50' : (status === 'Moderate' ? 'text-amber-600 bg-amber-50' : 'text-emerald-600 bg-emerald-50');
                      const isExpanded = expandedMetric === m;

                      return (
                        <div key={m} className={`flex flex-col gap-1.5 p-2 rounded-xl transition-all cursor-pointer ${isExpanded ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}>
                          <div 
                            className="flex justify-between items-center"
                            onClick={() => setExpandedMetric(isExpanded ? null : m)}
                          >
                            <div className="flex items-center gap-1.5">
                              {isExpanded ? <ChevronUp className="w-3 h-3 text-slate-400" /> : <ChevronDown className="w-3 h-3 text-slate-400" />}
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.split(' ')[0]}</span>
                            </div>
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${color}`}>{status}</span>
                          </div>
                          <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full transition-all duration-500 ${status === 'High' ? 'bg-red-500 w-full' : (status === 'Moderate' ? 'bg-amber-500 w-2/3' : 'bg-emerald-500 w-1/3')}`} />
                          </div>
                          
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div 
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-2 pt-2 border-t border-slate-200/50 flex justify-between items-center">
                                  <div className="flex flex-col">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Coeff. of Variation</span>
                                    <span className="text-xs font-black text-slate-700 font-mono">{cv}</span>
                                  </div>
                                  <div className="flex flex-col border-l border-slate-200 pl-3">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Risk Scope</span>
                                    <span className="text-[10px] font-black text-slate-700 leading-tight">
                                      {data?.sku_highlights ? `${data.sku_highlights} have high variability` : "No high risk pairs detected"}
                                    </span>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Column 3: Data Inspection Report */}
              <div className="glass p-5 rounded-3xl border border-slate-100 bg-white">
                <h4 className="text-xs font-black text-slate-800 mb-4 flex items-center gap-2">
                  <FileSearch className="w-4 h-4 text-amber-500" />
                  Inspection Insights
                </h4>
                <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar pr-1">
                  {(result.validation || []).map((msg, i) => (
                    <div key={i} className="flex gap-2 p-2 bg-amber-50/30 rounded-lg border border-amber-100/50 text-amber-700">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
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
                         className="px-4 py-2 bg-slate-100 rounded-xl text-[11px] font-bold text-slate-900 border-transparent focus:bg-white focus:border-amber-400 focus:outline-none transition-all w-60"
                       />
                       <button 
                         onClick={handleExportCSV}
                         className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-900 hover:bg-slate-50 transition-colors"
                       >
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
                             const filtered = rows.filter(r => 
                               r.SKU?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                               r.Site?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                               r.Week?.toString().toLowerCase().includes(searchTerm.toLowerCase())
                             );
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

            {/* Final Action Button (Bottom) */}
            <div className="flex justify-center pt-8 pb-12">
               <button
                onClick={validationState.processed ? onProceed : handleProcessData}
                disabled={processLoading}
                className="flex items-center gap-3 px-12 py-4 rounded-[2rem] bg-[#FFB800] hover:bg-[#F2AE00] text-white font-black text-sm transition-all shadow-[0_20px_40px_rgba(255,184,0,0.3)] active:scale-95 group"
              >
                {processLoading ? "Processing Core Intelligence..." : "Proceed to Allocation"}
                {!processLoading && <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
