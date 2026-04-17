import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import styles from '../../styles/Toolbar.module.css';

export default function SaveButton() {
  const exportToTxt = useAppStore((s) => s.exportToTxt);

  return (
    <button className={styles.button} onClick={exportToTxt}>
      Save
    </button>
  );
}
