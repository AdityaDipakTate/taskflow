import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createTask, fetchTask, updateTask } from '../api/tasks';
import { decryptTask } from '../utils/crypto';
import Navbar from '../components/layout/Navbar';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import styles from './TaskForm.module.css';

const STATUSES = [
  { value: 'todo',        label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done',        label: 'Done' },
];

const TaskForm = ({ mode = 'create' }) => {
  const navigate    = useNavigate();
  const { id }      = useParams();
  const isEdit      = mode === 'edit';

  const [form,     setForm]     = useState({ title: '', description: '', status: 'todo' });
  const [errors,   setErrors]   = useState({});
  const [apiErr,   setApiErr]   = useState('');
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  /* Load existing task when editing */
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await fetchTask(id);
        const decrypted = await decryptTask(res.data.task);
        setForm({
          title:       decrypted.title       || '',
          description: decrypted.description || '',
          status:      decrypted.status      || 'todo',
        });
      } catch (err) {
        setApiErr(err.message);
      } finally {
        setFetching(false);
      }
    })();
  }, [id, isEdit]);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
    setApiErr('');
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (form.title.length > 200) errs.title = 'Max 200 characters';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      if (isEdit) {
        await updateTask(id, form);
      } else {
        await createTask(form);
      }
      navigate('/dashboard');
    } catch (err) {
      setApiErr(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <main className={styles.main}>
        <div className={styles.card}>
          <button className={styles.back} onClick={() => navigate('/dashboard')}>
            ← Back to Dashboard
          </button>
          <h1 className={styles.heading}>
            {isEdit ? 'Edit Task' : 'New Task'}
          </h1>

          {apiErr && <div className={styles.apiError}>{apiErr}</div>}

          {fetching ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className={styles.fields}>
                <Input
                  id="title"
                  name="title"
                  type="text"
                  label="Title"
                  placeholder="What needs to be done?"
                  value={form.title}
                  onChange={onChange}
                  error={errors.title}
                />

                <div className={styles.group}>
                  <label className={styles.label} htmlFor="description">
                    Description
                    <span className={styles.optional}> — optional</span>
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    className={styles.textarea}
                    placeholder="Add more details…"
                    rows={4}
                    value={form.description}
                    onChange={onChange}
                  />
                </div>

                <div className={styles.group}>
                  <label className={styles.label} htmlFor="status">Status</label>
                  <select
                    id="status"
                    name="status"
                    className={styles.select}
                    value={form.status}
                    onChange={onChange}
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.actions}>
                <Button variant="ghost" onClick={() => navigate('/dashboard')} type="button">
                  Cancel
                </Button>
                <Button variant="primary" type="submit" loading={loading}>
                  {isEdit ? 'Save Changes' : 'Create Task'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default TaskForm;
