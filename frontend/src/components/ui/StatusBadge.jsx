import React from 'react';
import styles from './StatusBadge.module.css';

const LABELS = {
  todo:        'To Do',
  in_progress: 'In Progress',
  done:        'Done',
};

const StatusBadge = ({ status }) => (
  <span className={`${styles.badge} ${styles[status] || styles.todo}`}>
    {LABELS[status] || status}
  </span>
);

export default StatusBadge;
