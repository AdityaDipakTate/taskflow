import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import styles from './Auth.module.css';

const Register = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [form,    setForm]    = useState({ name: '', email: '', password: '' });
  const [errors,  setErrors]  = useState({});
  const [apiErr,  setApiErr]  = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
    setApiErr('');
  };

  const validate = () => {
    const errs = {};
    if (!form.name)                          errs.name     = 'Name is required';
    if (!form.email)                         errs.email    = 'Email is required';
    if (!form.password)                      errs.password = 'Password is required';
    else if (form.password.length < 8)       errs.password = 'Min 8 characters';
    else if (!/[A-Z]/.test(form.password))   errs.password = 'Must include uppercase letter';
    else if (!/[0-9]/.test(form.password))   errs.password = 'Must include a number';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const res = await registerUser(form);
      login(res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setApiErr(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <span className={styles.logo}>TF</span>
          <span className={styles.logoText}>TaskFlow</span>
        </div>

        <h1 className={styles.heading}>Create account</h1>
        <p className={styles.sub}>Start managing your tasks</p>

        {apiErr && <div className={styles.apiError}>{apiErr}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.fields}>
            <Input
              id="name"
              name="name"
              type="text"
              label="Full name"
              placeholder="Jane Smith"
              value={form.name}
              onChange={onChange}
              error={errors.name}
              autoComplete="name"
            />
            <Input
              id="email"
              name="email"
              type="email"
              label="Email"
              placeholder="you@example.com"
              value={form.email}
              onChange={onChange}
              error={errors.email}
              autoComplete="email"
            />
            <Input
              id="password"
              name="password"
              type="password"
              label="Password"
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              value={form.password}
              onChange={onChange}
              error={errors.password}
              autoComplete="new-password"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" loading={loading} className={styles.submit}>
            Create account
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" className={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
