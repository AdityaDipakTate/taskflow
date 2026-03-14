import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../hooks/useTasks';
import Navbar from '../components/layout/Navbar';
import TaskCard from '../components/ui/TaskCard';
import Pagination from '../components/ui/Pagination';
import Button from '../components/ui/Button';
import styles from './Dashboard.module.css';

const STATUS_OPTIONS = [
  { value: '',            label: 'All' },
  { value: 'todo',        label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done',        label: 'Done' },
];

let searchTimer;

const Dashboard = () => {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const {
    tasks, pagination, loading, error,
    params, setFilter, setPage,
    removeTask,
  } = useTasks();

  const [deletingId, setDeletingId] = useState(null);

  const handleSearch = useCallback((e) => {
    const val = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => setFilter('search', val), 350);
  }, [setFilter]);

  const handleStatus = (e) => setFilter('status', e.target.value);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await removeTask(id);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.main}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>My Tasks</h1>
            <p className={styles.subtitle}>
              {pagination ? `${pagination.total} task${pagination.total !== 1 ? 's' : ''}` : ''}
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate('/tasks/new')}>
            + New Task
          </Button>
        </div>

        {/* Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.searchWrap}>
            <span className={styles.searchIcon}>⌕</span>
            <input
              className={styles.search}
              placeholder="Search tasks…"
              defaultValue={params.search}
              onChange={handleSearch}
            />
          </div>
          <select
            className={styles.select}
            value={params.status}
            onChange={handleStatus}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* State: error */}
        {error && (
          <div className={styles.errorBanner}>{error}</div>
        )}

        {/* State: loading skeleton */}
        {loading && (
          <div className={styles.grid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        )}

        {/* State: empty */}
        {!loading && !error && tasks.length === 0 && (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>📋</span>
            <p className={styles.emptyTitle}>No tasks found</p>
            <p className={styles.emptySub}>
              {params.search || params.status
                ? 'Try clearing your filters'
                : 'Create your first task to get started'}
            </p>
            {!params.search && !params.status && (
              <Button variant="primary" onClick={() => navigate('/tasks/new')}>
                Create Task
              </Button>
            )}
          </div>
        )}

        {/* Task grid */}
        {!loading && tasks.length > 0 && (
          <>
            <div className={styles.grid}>
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onDelete={handleDelete}
                  deleting={deletingId === task.id}
                />
              ))}
            </div>
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
