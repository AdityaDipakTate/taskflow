import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../ui/StatusBadge';
import Button from '../ui/Button';
import styles from './TaskCard.module.css';

const fmt = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const TaskCard = ({ task, onDelete, deleting }) => {
  const navigate = useNavigate();

  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <StatusBadge status={task.status} />
        <span className={styles.date}>{fmt(task.created_at)}</span>
      </div>

      <h3 className={styles.title}>{task.title}</h3>

      {task.description && (
        <p className={styles.desc}>{task.description}</p>
      )}

      <div className={styles.actions}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/tasks/${task.id}/edit`)}
        >
          Edit
        </Button>
        <Button
          variant="danger"
          size="sm"
          loading={deleting}
          onClick={() => onDelete(task.id)}
        >
          Delete
        </Button>
      </div>
    </article>
  );
};

export default TaskCard;
