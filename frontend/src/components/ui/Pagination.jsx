import React from 'react';
import styles from './Pagination.module.css';

const Pagination = ({ pagination, onPage }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to   = Math.min(page * limit, total);

  return (
    <div className={styles.wrap}>
      <span className={styles.info}>
        Showing {from}–{to} of {total}
      </span>
      <div className={styles.controls}>
        <button
          className={styles.btn}
          disabled={!pagination.hasPrev}
          onClick={() => onPage(page - 1)}
        >
          ← Prev
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            className={`${styles.btn} ${p === page ? styles.active : ''}`}
            onClick={() => onPage(p)}
          >
            {p}
          </button>
        ))}
        <button
          className={styles.btn}
          disabled={!pagination.hasNext}
          onClick={() => onPage(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
};

export default Pagination;
