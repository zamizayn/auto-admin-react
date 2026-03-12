import React, { useEffect, useState } from 'react';
import { Outlet, useParams, Link, NavLink, useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../store/useProjectStore';
import { useAuthStore } from '../../store/useAuthStore';
import {
  Database, Table, Settings, LogOut, ChevronRight, ChevronLeft,
  Sparkles, Search, Home, Menu, X, Bell, RotateCw, Plus, Trash2, Edit2,
  Terminal
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CreateTableModal from './CreateTableModal';
import AlterTableModal from './AlterTableModal';

const ProjectLayout: React.FC = () => {
  const { projectId } = useParams();
  const { currentProject, currentSchema, fetchSchema, scanProject, fetchProjectById } = useProjectStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [showCreateTableModal, setShowCreateTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<{ name: string; columns: any[] } | null>(null);

  useEffect(() => {
    if (projectId) {
      const pId = Number(projectId);
      fetchProjectById(pId);
      fetchSchema(pId);
    }
  }, [projectId]);

  const filteredTables = currentSchema.filter(t =>
    t.tableName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleScan = async () => {
    if (!projectId) return;
    setScanning(true);
    try {
      await scanProject(Number(projectId));
    } catch (err) {
      alert('Failed to scan database');
    } finally {
      setScanning(false);
    }
  };

  const handleCreateTable = async (tableName: string, columns: any[]) => {
    if (!projectId) return;
    const { createTable } = useProjectStore.getState();
    await createTable(Number(projectId), tableName, columns);
  };

  const handleDeleteTable = async (e: React.MouseEvent, tableName: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm(`Are you sure you want to delete table "${tableName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const { dropTable } = useProjectStore.getState();
      await dropTable(Number(projectId), tableName);
      // If we are currently viewing the deleted table, go back to project home
      if (window.location.pathname.includes(`/table/${tableName}`)) {
        navigate(`/project/${projectId}`);
      }
    } catch (err) {
      alert('Failed to delete table');
    }
  };

  const handleAlterTable = async (action: 'add' | 'remove' | 'changeType', column: any) => {
    if (!projectId || !editingTable) return;
    try {
      const { alterTable } = useProjectStore.getState();
      await alterTable(Number(projectId), editingTable.name, action, column);
      // Update columns state in modal
      const updatedTable = useProjectStore.getState().currentSchema.find(t => t.tableName === editingTable.name);
      if (updatedTable) {
        setEditingTable({
          name: updatedTable.tableName,
          columns: updatedTable.fields
        });
      }
    } catch (err) {
      alert('Failed to alter table');
    }
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className={`px-5 h-16 flex items-center border-b border-white/5 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary-500/20 flex items-center justify-center flex-shrink-0">
            <Sparkles className="text-primary-300" size={18} />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-bold text-lg tracking-tight text-white truncate"
            >
              AutoAdmin
            </motion.span>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex p-1.5 text-surface-500 hover:text-white hover:bg-white/5 rounded-lg transition-all"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-surface-500 hover:text-white"
        >
          <X size={18} />
        </button>
      </div>

      {/* Back link */}
      {!collapsed && (
        <div className="px-4 pt-4">
          <Link to="/" className="flex items-center gap-2 px-3 py-2 text-surface-500 hover:text-white text-sm font-medium rounded-lg hover:bg-white/5 transition-all">
            <Home size={16} />
            Back to Projects
          </Link>
        </div>
      )}

      {/* Project name */}
      {!collapsed && currentProject && (
        <div className="px-4 pt-4 pb-2">
          <div className="px-3 py-2 bg-white/5 rounded-xl">
            <p className="text-xs text-surface-500 font-medium uppercase tracking-wider">Current Project</p>
            <p className="text-white font-semibold truncate mt-0.5">{currentProject.name}</p>
          </div>
        </div>
      )}

      {/* Search */}
      {!collapsed && (
        <div className="px-4 pt-3 pb-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" size={14} />
            <input
              type="text"
              placeholder="Search tables..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white/5 border border-white/5 rounded-lg text-sm text-white placeholder-surface-500 focus:bg-white/10 focus:border-primary-500/30 outline-none transition-all"
            />
          </div>
        </div>
      )}

      {/* Tables nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        <NavLink
          to={`/project/${projectId}/console`}
          className={({ isActive }) =>
            `group ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'} mb-4`
          }
        >
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${collapsed ? 'mx-auto' : ''} bg-primary-500/10 text-primary-400 group-hover:bg-primary-500/20`}>
              <Terminal size={16} />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white">SQL Console</span>
                <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">Execute Query</span>
              </div>
            )}
          </div>
        </NavLink>

        {!collapsed && (
          <p className="px-3 pt-2 pb-2 text-xs font-bold text-surface-600 uppercase tracking-widest">
            Tables ({filteredTables.length})
          </p>
        )}

        {/* Create Table Button */}
        {!collapsed && (
          <button
            onClick={() => setShowCreateTableModal(true)}
            className="w-full flex items-center gap-3 px-3 py-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-all mb-2"
          >
            <div className="w-5 h-5 rounded bg-primary-100 flex items-center justify-center">
              <Plus size={12} />
            </div>
            <span className="text-sm font-bold">New Table</span>
          </button>
        )}
        {collapsed && (
          <button
            onClick={() => setShowCreateTableModal(true)}
            className="flex items-center justify-center w-full p-2.5 text-primary-600 hover:bg-primary-50 rounded-xl transition-all mb-2"
            title="Create New Table"
          >
            <Plus size={18} />
          </button>
        )}

        {filteredTables.map((table) => (
          <NavLink
            key={table.id}
            to={`/project/${projectId}/table/${table.tableName}`}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`
            }
          >
            <div className="flex items-center justify-between gap-3 min-w-0 flex-1">
              <div className="flex items-center gap-3 min-w-0">
                <Table size={16} className="flex-shrink-0 text-surface-400 group-[.sidebar-link-active]:text-primary-300" />
                {!collapsed && (
                  <span className="text-sm font-medium truncate">{table.tableName}</span>
                )}
              </div>
              {!collapsed && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingTable({ name: table.tableName, columns: table.fields });
                    }}
                    className="p-1 text-surface-500 hover:text-primary-600 transition-all rounded"
                    title="Edit Schema"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    onClick={(e) => handleDeleteTable(e, table.tableName)}
                    className="p-1 text-surface-500 hover:text-red-400 transition-all rounded"
                    title="Delete Table"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          </NavLink>
        ))}

        {filteredTables.length === 0 && !collapsed && (
          <p className="px-3 py-4 text-sm text-surface-600">No tables found</p>
        )}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/5 space-y-0.5">
        {!collapsed && (
          <>
            <button className="group sidebar-link-inactive w-full">
              <div className="flex items-center gap-3">
                <Settings size={16} className="text-surface-500" />
                <span className="text-sm font-medium">Settings</span>
              </div>
            </button>
            <button
              onClick={logout}
              className="group sidebar-link-inactive w-full text-red-400 hover:text-red-300 hover:bg-red-500/10"
            >
              <div className="flex items-center gap-3">
                <LogOut size={16} />
                <span className="text-sm font-medium">Logout</span>
              </div>
            </button>
          </>
        )}
        {collapsed && (
          <>
            <button className="flex items-center justify-center w-full p-2.5 text-surface-500 hover:text-white hover:bg-white/5 rounded-xl transition-all">
              <Settings size={18} />
            </button>
            <button
              onClick={logout}
              className="flex items-center justify-center w-full p-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all"
            >
              <LogOut size={18} />
            </button>
          </>
        )}
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-surface-50 gradient-mesh">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-surface-950 transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-64'
          }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="fixed inset-y-0 left-0 w-[280px] bg-surface-950 z-50 lg:hidden flex flex-col"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-white/70 backdrop-blur-xl border-b border-surface-200/60 flex items-center justify-between px-6 z-20 flex-shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 text-surface-500 hover:text-surface-700 hover:bg-surface-100 rounded-lg transition-all"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm text-surface-500">
              <Link to="/" className="hover:text-primary-600 transition-colors">Projects</Link>
              <ChevronRight size={14} />
              <span className="font-semibold text-surface-900">{currentProject?.name || 'Loading...'}</span>
              <button
                onClick={handleScan}
                disabled={scanning}
                className="ml-2 p-1.5 text-surface-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all flex items-center gap-1.5"
                title="Scan database for changes"
              >
                <RotateCw size={14} className={scanning ? 'animate-spin text-primary-500' : ''} />
                <span className="text-[10px] uppercase font-bold tracking-wider">
                  {scanning ? 'Scanning...' : 'Scan'}
                </span>
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 text-surface-400 hover:text-surface-600 hover:bg-surface-100 rounded-lg transition-all relative">
              <Bell size={18} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary-500 rounded-full" />
            </button>
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm">
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <AnimatePresence>
        {showCreateTableModal && (
          <CreateTableModal
            onClose={() => setShowCreateTableModal(false)}
            onCreate={handleCreateTable}
          />
        )}
        {editingTable && (
          <AlterTableModal
            tableName={editingTable.name}
            columns={editingTable.columns}
            onClose={() => setEditingTable(null)}
            onAlter={handleAlterTable}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProjectLayout;
