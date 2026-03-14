import { useState, useEffect, useCallback } from 'react';
import { fetchTasks, createTask, updateTask, deleteTask } from '../api/tasks';
import { decryptTasks } from '../utils/crypto';

const DEFAULT_PARAMS = { page: 1, limit: 10, status: '', search: '' };

export const useTasks = () => {
  const [tasks,      setTasks]      = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState(null);
  const [params,     setParams]     = useState(DEFAULT_PARAMS);

  const load = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError(null);
    const query = { ...params, ...overrides };
    // Strip empty strings so they don't get sent as query params
    const clean = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== '' && v !== undefined)
    );
    try {
      const res = await fetchTasks(clean);
      const decrypted = await decryptTasks(res.data.tasks);
      setTasks(decrypted);
      setPagination(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, value) => {
    const next = { ...params, [key]: value, page: 1 };
    setParams(next);
  };

  const setPage = (page) => {
    const next = { ...params, page };
    setParams(next);
  };

  const addTask = async (data) => {
    const res = await createTask(data);
    await load();
    return res;
  };

  const editTask = async (id, data) => {
    const res = await updateTask(id, data);
    await load();
    return res;
  };

  const removeTask = async (id) => {
    await deleteTask(id);
    await load();
  };

  return {
    tasks, pagination, loading, error,
    params, setFilter, setPage,
    addTask, editTask, removeTask,
    reload: load,
  };
};
