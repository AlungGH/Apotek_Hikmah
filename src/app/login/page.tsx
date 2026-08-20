'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Terjadi kesalahan saat masuk.');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan koneksi.');
      setIsLoading(false);
    }
  };

  return (
    <main className={styles.container}>
      {/* Dynamic backdrop glow accents */}
      <div className="glow-effect" style={{ top: '20%', left: '15%' }} />
      <div className="glow-effect" style={{ bottom: '20%', right: '15%' }} />

      <div className={`${styles.card} glass-panel animate-fade-in-up`}>
        <div className={styles.header}>
          <div className={styles.logo}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2V22M2 12H22" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.3"/>
            </svg>
          </div>
          <h1>Apotek Hikmah</h1>
          <p>Sistem Katalog Registrasi Obat</p>
        </div>

        {error && (
          <div className={styles.errorAlert}>
            <span className={styles.errorIcon}>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className="form-label" htmlFor="username">Username</label>
            <input
              className="form-input"
              id="username"
              type="text"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className={styles.inputGroup}>
            <label className="form-label" htmlFor="password">Password</label>
            <input
              className="form-input"
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading}
            style={{ width: '100%', marginTop: '8px', minHeight: '48px' }}
          >
            {isLoading ? <div className="loading-spinner" /> : 'Masuk ke Sistem'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <p>Sistem Katalog Apotek Hikmah</p>
          <p style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
            Admin: <strong>ezi</strong> (password: <strong>admin123</strong>)
          </p>
        </div>
      </div>
    </main>
  );
}
