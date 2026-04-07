import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle, XCircle, FileSpreadsheet, Database, DatabaseZap, Activity, Download } from 'lucide-react';
import Papa from 'papaparse';
import { motion } from 'framer-motion';

export default function DataValidationTab() {
  const [dataSource, setDataSource] = useState('file'); // 'file' or 'db'
  const [file, setFile] = useState(null);
  
  const [dbConfig, setDbConfig] = useState({
    db_type: 'oracle',
    host: '',
    port: '',
    database: '',
    username: '',
    password: '',
    query: ''
  });

  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Connection feedback states
  const [connectionStatus, setConnectionStatus] = useState(null); // 'success' | 'error'
  const [connectionMsg, setConnectionMsg] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDbChange = (e) => {
    setDbConfig({ ...dbConfig, [e.target.name]: e.target.value });
    // Reset connection status if fields change
    if (connectionStatus) {
      setConnectionStatus(null);
      setConnectionMsg('');
    }
  };

  const handleTestConnection = async () => {
    if (!dbConfig.host || !dbConfig.database || !dbConfig.username || !dbConfig.query) {
      setError("Please fill out all required database fields before testing.");
      return;
    }
    setTestLoading(true);
    setError(null);
    setConnectionStatus(null);
    setConnectionMsg('');
    setResult(null); // Clear previous results

    try {
      const response = await fetch('http://127.0.0.1:8000/api/test_db_connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig),
      });

      const data = await response.json();
      if (data.status === 'success') {
        setConnectionStatus('success');
        setConnectionMsg(data.message || 'Connected successfully');
        // Setting just preview_data so the right pane renders it
        setResult({ preview_data: data.preview_data }); 
      } else {
        setConnectionStatus('error');
        setConnectionMsg(data.message || 'Connection failed - check credentials');
      }
    } catch (err) {
      setConnectionStatus('error');
      setConnectionMsg('Connection failed - check credentials');
    } finally {
      setTestLoading(false);
    }
  };

  const handleValidation = async () => {
    setLoading(true);
    setError(null);
    // Don't fully clear result, so we keep preview data if we had it, or we just overwrite.
    
    try {
      let response;
      if (dataSource === 'file') {
        if (!file) {
           setError("Please select a file first.");
           setLoading(false);
           return;
        }
        const formData = new FormData();
        formData.append('file', file);
        response = await fetch('http://127.0.0.1:8000/api/validate', {
          method: 'POST',
          body: formData,
        });
      } else {
        if (!dbConfig.host || !dbConfig.database || !dbConfig.username || !dbConfig.query) {
           setError("Please fill out all required database fields.");
           setLoading(false);
           return;
        }
        response = await fetch('http://127.0.0.1:8000/api/validate_db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbConfig),
        });
      }

      const data = await response.json();
      if (data.status === 'success') {
        setResult(data); // Overwrites test result with full result including validation and KPIs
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
    if (msg.includes('❌')) return <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />;
    if (msg.includes('⚠️')) return <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />;
    return <CheckCircle2 className="w-5 h-5 text-slate-600 mt-0.5 shrink-0" />;
  };

  const cleanMessage = (msg) => {
    return msg.replace(/[✅❌⚠️🎉]/g, '').trim();
  };

  const handleDownload = async () => {
    if (!result || !result.preview_data || result.preview_data.length === 0) return;
    try {
      const response = await fetch('http://127.0.0.1:8000/api/download_csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: result.preview_data, filename: 'data_preview' })
      });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `data_preview_${new Date().toISOString().slice(0, 10)}.csv`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto pr-2 custom-scrollbar no-scrollbar">
      <div className="mb-8">
        <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight mb-2">Data Source Configuration</h2>
        <p className="text-sm text-slate-600">Connect a database or upload a file to run integrity checks and generate KPIs.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Source Configuration Section */}
        <div className="xl:col-span-4 space-y-4">
          <div className="glass p-6 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col items-stretch outline-none">
            {/* Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
              <button
                onClick={() => { setDataSource('file'); setError(null); setConnectionStatus(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                  dataSource === 'file' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <UploadCloud className="w-4 h-4" /> File Upload
              </button>
              <button
                onClick={() => { setDataSource('db'); setError(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                  dataSource === 'db' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Database className="w-4 h-4" /> Database
              </button>
            </div>
            
            {/* File Upload Form */}
            {dataSource === 'file' && (
              <>
                <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-8 hover:bg-slate-50 transition-colors text-center group mb-4">
                  <input
                    type="file"
                    accept=".csv, .xlsx, .xls"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-3 group-hover:text-blue-600 transition-colors" />
                  <p className="text-sm text-slate-900 font-medium mb-1 truncate px-2">
                    {file ? file.name : "Choose CSV or Excel file"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "Drag and drop or click to browse"}
                  </p>
                </div>
                <button
                  onClick={handleValidation}
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex justify-center items-center gap-2"
                >
                  {loading ? "Processing..." : "Run Validation & KPIs"}
                </button>
              </>
            )}

            {/* DB Connection Form */}
            {dataSource === 'db' && (
              <div className="space-y-4 animate-fade-in">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Database Type</label>
                  <select name="db_type" value={dbConfig.db_type} onChange={handleDbChange} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-sm">
                    <option value="oracle">Oracle Database</option>
                    <option value="sqlserver">SQL Server</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Host</label>
                    <input type="text" name="host" value={dbConfig.host} onChange={handleDbChange} placeholder="localhost" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Port</label>
                    <input type="text" name="port" value={dbConfig.port} onChange={handleDbChange} placeholder={dbConfig.db_type === 'oracle' ? '1521' : '1433'} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{dbConfig.db_type === 'oracle' ? 'Service Name / SID' : 'Database Name'}</label>
                  <input type="text" name="database" value={dbConfig.database} onChange={handleDbChange} placeholder="ORCL" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                    <input type="text" name="username" value={dbConfig.username} onChange={handleDbChange} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                    <input type="password" name="password" value={dbConfig.password} onChange={handleDbChange} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Query or Table Name</label>
                  <textarea name="query" value={dbConfig.query} onChange={handleDbChange} placeholder="SELECT * FROM inventory_table" rows="2" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm resize-none"></textarea>
                </div>
                
                {/* Connection Feedback Banner */}
                {connectionStatus === 'success' && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {connectionMsg}
                  </div>
                )}
                {connectionStatus === 'error' && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    {connectionMsg}
                  </div>
                )}

                {/* DB Actions */}
                <div className="flex flex-col gap-2 mt-2">
                  <button
                    onClick={handleTestConnection}
                    disabled={testLoading}
                    className="w-full bg-slate-50 border border-slate-200 hover:bg-slate-100/50 text-slate-700 font-semibold py-2.5 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex justify-center items-center gap-2 shadow-sm"
                  >
                    <Activity className="w-4 h-4" />
                    {testLoading ? "Testing Connection..." : "Test Connection"}
                  </button>
                  <button
                    onClick={handleValidation}
                    disabled={loading || connectionStatus !== 'success'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex justify-center items-center gap-2"
                  >
                    {loading ? "Processing Data..." : "Run Full Validation"}
                  </button>
                </div>
              </div>
            )}

            {error && dataSource === 'file' && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                {error}
              </div>
            )}
            {error && dataSource === 'db' && !connectionStatus && (
               <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium flex items-center gap-2">
                 <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                 {error}
               </div>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="xl:col-span-8 space-y-6 pb-12">
          {result ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              {/* KPIs Grid - only show if kpis exist */}
              {result.kpis && Object.keys(result.kpis).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(result.kpis).map(([key, value]) => (
                    <div key={key} className="glass p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-mono mb-1 truncate" title={key}>{key}</p>
                      <p className="text-lg font-bold text-slate-900">
                        {typeof value === 'number' ? value.toLocaleString() : value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Data Preview */}
              {result.preview_data && result.preview_data.length > 0 && (
                <div className="glass p-6 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <DatabaseZap className="w-4 h-4 text-blue-600" /> 
                      Data Preview (Top {result.preview_data.length} Rows)
                    </h3>
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all shadow-sm"
                      title="Download full preview data as CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download CSV
                    </button>
                  </div>
                  <div className="overflow-x-auto max-w-full">
                    <table className="w-full text-xs text-left whitespace-nowrap border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          {Object.keys(result.preview_data[0]).map(col => (
                            <th key={col} className="px-3 py-2 font-medium">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.preview_data.map((row, i) => (
                          <tr key={i} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50">
                            {Object.values(row).map((val, j) => (
                              <td key={j} className="px-3 py-2 text-slate-700 truncate max-w-[200px]">{String(val)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Validation Messages - only show if validation exists */}
              {result.validation && result.validation.length > 0 && (
                <div className="glass p-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" /> 
                    Inspection Report
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {result.validation.map((msg, i) => (
                      <div key={i} className="flex gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 items-start">
                        {renderIcon(msg)}
                        <p className="text-sm text-slate-700 leading-snug pt-0.5">{cleanMessage(msg)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </motion.div>
          ) : (
             <div className="h-full min-h-[300px] flex items-center justify-center border border-dashed border-slate-200 rounded-2xl bg-white shadow-sm mt-0">
                <p className="text-sm text-slate-500 font-medium tracking-wide">Configure a data source to see validation insights and preview data.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
