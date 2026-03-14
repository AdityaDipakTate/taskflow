import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './Navbar.module.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className={styles.nav}>
      <Link to="/dashboard" className={styles.brand}>
        <span className={styles.logo}>TF</span>
        <span className={styles.brandName}>TaskFlow</span>
      </Link>
      {user && (
        <div className={styles.right}>
          <span className={styles.greeting}>
            {user.name}
          </span>
          <button className={styles.logoutBtn} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
