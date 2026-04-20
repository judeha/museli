import React, { useRef } from 'react';
import { useAppStore } from '../../store/useAppStore';
import styles from '../../styles/Toolbar.module.css';

export default function RenderButton() {
  const renderFromTxt = useAppStore((s) => s.renderFromTxt);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) renderFromTxt(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <button className={styles.button} onClick={() => inputRef.current?.click()}>
        Render
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".txt"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </>
  );
}
