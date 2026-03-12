import React, { useState } from 'react';
import api from '../../services/api';
import { X, Loader2, Save, PlusCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface DynamicFormProps {
  projectId: string;
  tableName: string;
  fields: any[];
  initialData?: any;
  onSubmit: (data: any) => Promise<void>;
  onClose: () => void;
}

const LookupSelect: React.FC<{
  projectId: string;
  table: string;
  value: any;
  onChange: (val: any) => void;
  required?: boolean;
}> = ({ projectId, table, value, onChange, required }) => {
  const [options, setOptions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);

  const fetchOptions = async (query = '') => {
    setLoading(true);
    try {
      const res = await api.get(`/data/${projectId}/${table}/lookup?search=${query}`);
      setOptions(res.data);
    } catch (err) {
      console.error('Lookup failed');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchOptions();
  }, [projectId, table]);

  return (
    <div className="relative">
      <select
        required={required}
        className="input-base pr-10 appearance-none"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select {table.replace(/_/g, ' ')}...</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label} ({opt.id})</option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-surface-400">
        {loading ? <Loader2 size={16} className="animate-spin" /> : <PlusCircle size={16} />}
      </div>
    </div>
  );
};

const DynamicForm: React.FC<DynamicFormProps> = ({ projectId, tableName, fields, initialData, onSubmit, onClose }) => {
  const [formData, setFormData] = useState(initialData || {});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      alert('Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-surface-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="bg-white rounded-2xl shadow-glass-lg w-full max-w-xl border border-surface-100 overflow-hidden"
      >
        {/* Header */}
        <div className="px-8 py-5 border-b border-surface-100 flex items-center justify-between bg-surface-50/50">
          <div>
            <h2 className="text-xl font-bold text-surface-900 capitalize">
              {initialData ? 'Edit' : 'New'} {tableName}
            </h2>
            <p className="text-surface-500 text-sm mt-0.5">
              {initialData ? 'Update the record details below' : 'Fill in the details to create a new record'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-surface-400 hover:text-surface-600 hover:bg-surface-100 rounded-xl transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {fields.filter(f => !f.primaryKey).map((field) => (
              <div
                key={field.name}
                className={field.type === 'string' && field.name.includes('description') ? 'col-span-2' : ''}
              >
                <label className="block text-sm font-semibold text-surface-700 mb-1.5 capitalize">
                  {field.name.replace(/_/g, ' ')}
                  {field.allowNull === false && <span className="text-red-500 ml-1">*</span>}
                </label>

                {field.relation ? (
                  <LookupSelect
                    projectId={projectId}
                    table={field.relation.referencedTable}
                    value={formData[field.name]}
                    required={!field.allowNull}
                    onChange={(val) => setFormData({ ...formData, [field.name]: val })}
                  />
                ) : field.type === 'boolean' ? (
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={!!formData[field.name]}
                        onChange={(e) => setFormData({ ...formData, [field.name]: e.target.checked })}
                      />
                      <div className="w-11 h-6 bg-surface-200 rounded-full peer-checked:bg-primary-600 transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm peer-checked:translate-x-5 transition-transform" />
                    </div>
                    <span className="text-sm text-surface-600 font-medium group-hover:text-surface-800 transition-colors">
                      {formData[field.name] ? 'Enabled' : 'Disabled'}
                    </span>
                  </label>
                ) : field.type === 'date' ? (
                  <input
                    type="date"
                    required={!field.allowNull}
                    className="input-base"
                    value={formData[field.name]?.split('T')[0] || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                  />
                ) : field.type === 'number' ? (
                  <input
                    type="number"
                    required={!field.allowNull}
                    className="input-base"
                    value={formData[field.name] || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: Number(e.target.value) })}
                  />
                ) : field.name.includes('description') ? (
                  <textarea
                    required={!field.allowNull}
                    className="input-base min-h-[100px] resize-y"
                    placeholder={`Enter ${field.name.replace(/_/g, ' ')}`}
                    value={formData[field.name] || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                  />
                ) : (
                  <input
                    type="text"
                    required={!field.allowNull}
                    className="input-base"
                    placeholder={`Enter ${field.name.replace(/_/g, ' ')}`}
                    value={formData[field.name] || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
        </form>

        {/* Footer */}
        <div className="px-8 py-5 border-t border-surface-100 bg-surface-50/30 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 btn-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 btn-primary"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : initialData ? (
              <>
                <Save size={16} />
                Save Changes
              </>
            ) : (
              <>
                <PlusCircle size={16} />
                Create Record
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default DynamicForm;
