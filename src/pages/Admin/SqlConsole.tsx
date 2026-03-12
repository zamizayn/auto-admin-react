import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, Table as TableIcon, AlertCircle, Loader2, Clock, Hash } from 'lucide-react';
import api from '../../services/api';
import { motion, AnimatePresence } from 'framer-motion';

const SqlConsole: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [query, setQuery] = useState('SELECT * FROM users LIMIT 10;');
  const [results, setResults] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ time: number; count: number } | null>(null);

  const handleExecute = async () => {
    setLoading(true);
    setError(null);
    const start = performance.now();
    try {
      const res = await api.post(`/data/${projectId}/query`, { sql: query });
      const data = res.data.results;
      if (Array.isArray(data) && data.length > 0) {
        setResults(data);
        setColumns(Object.keys(data[0]));
        setStats({
          time: Math.round(performance.now() - start),
          count: data.length
        });
      } else {
        setResults([]);
        setColumns([]);
        setStats({
          time: Math.round(performance.now() - start),
          count: 0
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
      setResults([]);
      setColumns([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] space-y-4">
      {/* Editor Section */}
      <div className="bg-white rounded-2xl shadow-glass border border-surface-100 flex flex-col overflow-hidden h-1/2">
        <div className="px-6 py-4 border-b border-surface-100 flex items-center justify-between bg-surface-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center font-mono text-xs">SQL</div>
            <div>
              <h1 className="text-lg font-bold text-surface-900">Query Console</h1>
              <p className="text-xs text-surface-500 font-medium">Read-only SELECT queries supported</p>
            </div>
          </div>
          <button
            onClick={handleExecute}
            disabled={loading}
            className="btn-primary py-2 px-6 flex items-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
            Run Query
          </button>
        </div>
        
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            defaultLanguage="sql"
            theme="light"
            value={query}
            onChange={(val) => setQuery(val || '')}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 20 }
            }}
          />
        </div>
      </div>

      {/* Results Section */}
      <div className="bg-white rounded-2xl shadow-glass border border-surface-100 flex flex-col flex-1 overflow-hidden">
        <div className="px-6 py-3 border-b border-surface-100 flex items-center justify-between bg-surface-50/50 text-sm">
          <div className="flex items-center gap-6 text-surface-500 font-medium">
            <div className="flex items-center gap-2">
              <TableIcon size={16} />
              <span>Query Results</span>
            </div>
            {stats && (
              <>
                <div className="flex items-center gap-2">
                  <Clock size={16} />
                  <span>{stats.time}ms</span>
                </div>
                <div className="flex items-center gap-2">
                  <Hash size={16} />
                  <span>{stats.count} rows</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center text-surface-400 gap-4"
              >
                <div className="w-12 h-12 rounded-full border-4 border-surface-200 border-t-primary-500 animate-spin" />
                <p className="font-medium">Executing your query...</p>
              </motion.div>
            ) : error ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-12 flex flex-col items-center justify-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mb-4">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-lg font-bold text-surface-900 mb-2">Query Error</h3>
                <p className="text-surface-500 max-w-md font-medium text-sm bg-red-50 p-4 rounded-xl border border-red-100 font-mono">
                  {error}
                </p>
              </motion.div>
            ) : results.length > 0 ? (
              <motion.table
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full border-collapse"
              >
                <thead className="sticky top-0 bg-surface-50 border-b border-surface-100 z-10">
                  <tr>
                    {columns.map(col => (
                      <th key={col} className="px-6 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider bg-surface-50">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 bg-white">
                  {results.map((row, i) => (
                    <tr key={i} className="hover:bg-surface-50/50 transition-colors">
                      {columns.map(col => (
                        <td key={col} className="px-6 py-3 text-sm text-surface-600 font-medium">
                          {row[col] === null ? <span className="text-surface-300 italic">null</span> : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </motion.table>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-surface-400 gap-3 grayscale opacity-40">
                <TableIcon size={48} strokeWidth={1} />
                <p className="font-semibold italic">No results returned or query not yet run</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default SqlConsole;
