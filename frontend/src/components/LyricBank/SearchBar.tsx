import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import styles from '../../styles/LyricBank.module.css';

export default function SearchBar() {
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);

  return (
    <div className={styles.searchBarContainer}>
      <input
        type="text"
        className={styles.searchInput}
        placeholder="Search lyrics..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        aria-label="Search lyrics"
      />
      {searchQuery.length > 0 && (
        <button
          className={styles.clearButton}
          onClick={() => setSearchQuery('')}
          aria-label="Clear search"
        >
          x
        </button>
      )}
    </div>
  );
}
