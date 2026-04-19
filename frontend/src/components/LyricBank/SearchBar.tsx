import styles from '../../styles/LyricBank.module.css';

interface SearchBarProps {
  query: string;
  onSearch: (q: string) => void;
}

export default function SearchBar({ query, onSearch }: SearchBarProps) {
  return (
    <div className={styles.searchBarContainer}>
      <input
        type="text"
        className={styles.searchInput}
        placeholder="Search lyrics..."
        value={query}
        onChange={(e) => onSearch(e.target.value)}
        aria-label="Search lyrics"
      />
      {query.length > 0 && (
        <button
          className={styles.clearButton}
          onClick={() => onSearch('')}
          aria-label="Clear search"
        >
          x
        </button>
      )}
    </div>
  );
}
