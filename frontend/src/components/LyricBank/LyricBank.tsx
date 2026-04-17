import React from 'react';
import { useAppStore, selectFilteredBank } from '../../store/useAppStore';
import SearchBar from './SearchBar';
import LyricBankToken from './LyricBankToken';
import styles from '../../styles/LyricBank.module.css';

export default function LyricBank() {
  const lyricBank = useAppStore((s) => s.lyricBank);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const filteredBank = useAppStore(selectFilteredBank);

  return (
    <div className={styles.panel}>
      <SearchBar />
      <div className={styles.tokenList}>
        {lyricBank.length === 0 ? (
          <p className={styles.emptyState}>Upload a song to get started.</p>
        ) : filteredBank.length === 0 && searchQuery.trim() !== '' ? (
          <p className={styles.emptyState}>No lyrics match your search.</p>
        ) : (
          filteredBank.map((token) => (
            <LyricBankToken key={token.id} token={token} />
          ))
        )}
      </div>
    </div>
  );
}
