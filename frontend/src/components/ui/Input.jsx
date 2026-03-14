import React from 'react';
import styles from './Input.module.css';

const Input = ({ label, error, id, className = '', ...rest }) => (
  <div className={`${styles.group} ${className}`}>
    {label && <label className={styles.label} htmlFor={id}>{label}</label>}
    <input id={id} className={`${styles.input} ${error ? styles.hasError : ''}`} {...rest} />
    {error && <span className={styles.error}>{error}</span>}
  </div>
);

export default Input;
