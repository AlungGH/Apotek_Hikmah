'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import styles from './dashboard.module.css';

interface Medicine {
  id: number;
  name: string;
  manufacturer: string;
  costPrice: number;
  sellingPrice: number;
  createdAt: string;
}

interface User {
  id: number;
  username: string;
  name: string | null;
  role: string;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  medicineId: number | null;
  medicineName: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Custom Toast state
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Profile Dropdown state
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Custom Confirmation state (for deleting medicines)
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    isOpen: false,
    title: '',
    message: '',
    medicineId: null,
    medicineName: '',
  });

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManufacturer, setSelectedManufacturer] = useState('');

  // Modal State (Add/Edit Medicine)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [currentMedicineId, setCurrentMedicineId] = useState<number | null>(null);

  // Medicine Form State
  const [formName, setFormName] = useState('');
  const [formManufacturer, setFormManufacturer] = useState('');
  const [formCostPrice, setFormCostPrice] = useState('');
  const [formSellingPrice, setFormSellingPrice] = useState('');
  const [formError, setFormError] = useState('');

  // User Management Modal State (Admin Only)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userModalTab, setUserModalTab] = useState<'list' | 'register'>('list');
  const [usersList, setUsersList] = useState<User[]>([]);
  
  // Register Staff Form State
  const [userFormName, setUserFormName] = useState('');
  const [userFormUsername, setUserFormUsername] = useState('');
  const [userFormPassword, setUserFormPassword] = useState('');
  const [userFormError, setUserFormError] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // Reset Staff Password State
  const [activePasswordResetId, setActivePasswordResetId] = useState<number | null>(null);
  const [resetTargetName, setResetTargetName] = useState('');
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetPasswordError, setResetPasswordError] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Self Password Change Modal State
  const [isSelfPasswordModalOpen, setIsSelfPasswordModalOpen] = useState(false);
  const [selfNewPassword, setSelfNewPassword] = useState('');
  const [selfPasswordError, setSelfPasswordError] = useState('');
  const [isUpdatingSelfPassword, setIsUpdatingSelfPassword] = useState(false);

  // Helper for adding toast alerts
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Automatically dismiss after 3 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Click outside listener to close the dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Theme Sync on Mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const activeTheme = savedTheme || systemTheme;
    
    setTheme(activeTheme);
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, []);

  // Initialize and check session
  useEffect(() => {
    async function initDashboard() {
      try {
        const userRes = await fetch('/api/auth/me');
        const userData = await userRes.json();
        
        if (!userData.user) {
          router.push('/login');
          return;
        }
        setUser(userData.user);

        // Fetch medicines database
        await fetchMedicines();
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    }

    initDashboard();
  }, [router]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('theme', nextTheme);
    showToast(`Mode ${nextTheme === 'light' ? 'Terang' : 'Gelap'} diaktifkan!`, 'info');
  };

  const fetchMedicines = async () => {
    try {
      const res = await fetch('/api/medicines');
      if (res.ok) {
        const data = await res.json();
        setMedicines(data);
      }
    } catch (err) {
      console.error('Error fetching medicines:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Error logging out:', err);
    }
  };

  // Filter & Search logic
  const manufacturers = useMemo(() => {
    const unique = new Set(medicines.map((m) => m.manufacturer.trim()));
    return Array.from(unique).sort();
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.manufacturer.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesMfg = selectedManufacturer === '' || m.manufacturer === selectedManufacturer;
      
      return matchesSearch && matchesMfg;
    });
  }, [medicines, searchQuery, selectedManufacturer]);

  // Statistics calculations
  const stats = useMemo(() => {
    const total = medicines.length;
    const uniqueMfgs = manufacturers.length;
    
    let totalCost = 0;
    let totalSelling = 0;
    let totalProfit = 0;

    medicines.forEach((m) => {
      totalCost += m.costPrice;
      totalSelling += m.sellingPrice;
      totalProfit += (m.sellingPrice - m.costPrice);
    });

    const avgCost = total > 0 ? totalCost / total : 0;
    const avgSelling = total > 0 ? totalSelling / total : 0;

    return {
      total,
      uniqueMfgs,
      avgCost,
      avgSelling,
      totalProfit,
    };
  }, [medicines, manufacturers]);

  // Modal triggers
  const openAddModal = () => {
    setModalMode('add');
    setCurrentMedicineId(null);
    setFormName('');
    setFormManufacturer('');
    setFormCostPrice('');
    setFormSellingPrice('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (medicine: Medicine) => {
    setModalMode('edit');
    setCurrentMedicineId(medicine.id);
    setFormName(medicine.name);
    setFormManufacturer(medicine.manufacturer);
    setFormCostPrice(medicine.costPrice.toString());
    setFormSellingPrice(medicine.sellingPrice.toString());
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormError('');
  };

  // User management modal actions (Admin Only)
  const openUserModal = async () => {
    setUserModalTab('list');
    await fetchUsers();
    setIsUserModalOpen(true);
  };

  const closeUserModal = () => {
    setIsUserModalOpen(false);
    setActivePasswordResetId(null);
  };

  // Form interactive profit margin calculations
  const liveMargin = useMemo(() => {
    const cost = parseFloat(formCostPrice) || 0;
    const selling = parseFloat(formSellingPrice) || 0;
    const profit = selling - cost;
    const percentage = cost > 0 ? (profit / cost) * 100 : 0;
    return { profit, percentage };
  }, [formCostPrice, formSellingPrice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    const cost = parseFloat(formCostPrice);
    const selling = parseFloat(formSellingPrice);

    if (!formName.trim() || !formManufacturer.trim() || isNaN(cost) || isNaN(selling)) {
      setFormError('Semua kolom data harus diisi dengan benar');
      setIsSubmitting(false);
      return;
    }

    try {
      const url = modalMode === 'add' ? '/api/medicines' : `/api/medicines/${currentMedicineId}`;
      const method = modalMode === 'add' ? 'POST' : 'PUT';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          manufacturer: formManufacturer,
          costPrice: cost,
          sellingPrice: selling,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Terjadi kesalahan saat memproses data');
      }

      await fetchMedicines();
      showToast(
        modalMode === 'add'
          ? `Obat "${formName}" berhasil ditambahkan!`
          : `Data obat "${formName}" berhasil diperbarui!`,
        'success'
      );
      closeModal();
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan data');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create normal USER account (Admin Only)
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');
    setIsCreatingUser(true);

    if (!userFormName.trim() || !userFormUsername.trim() || !userFormPassword) {
      setUserFormError('Semua kolom data harus diisi');
      setIsCreatingUser(false);
      return;
    }

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userFormName,
          username: userFormUsername,
          password: userFormPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mendaftarkan staff baru');
      }

      showToast(`Akun staff "${userFormName}" (@${userFormUsername}) berhasil didaftarkan!`, 'success');
      
      // Refresh list and reset form
      await fetchUsers();
      setUserFormName('');
      setUserFormUsername('');
      setUserFormPassword('');
      setUserModalTab('list');
    } catch (err: any) {
      setUserFormError(err.message || 'Gagal membuat akun');
    } finally {
      setIsCreatingUser(false);
    }
  };

  // Reset password of another user (Admin Only)
  const triggerResetPassword = (targetUser: User) => {
    setActivePasswordResetId(targetUser.id);
    setResetTargetName(targetUser.name || `@${targetUser.username}`);
    setResetPasswordValue('');
    setResetPasswordError('');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordValue || resetPasswordValue.trim().length < 6) {
      setResetPasswordError('Password baru minimal 6 karakter');
      return;
    }

    setIsResettingPassword(true);
    setResetPasswordError('');

    try {
      const response = await fetch('/api/users/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activePasswordResetId,
          newPassword: resetPasswordValue,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mereset password');
      }

      showToast(`Password untuk staff "${resetTargetName}" berhasil diubah!`, 'success');
      setActivePasswordResetId(null);
    } catch (err: any) {
      setResetPasswordError(err.message || 'Gagal mengganti password');
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Change self password
  const openSelfPasswordModal = () => {
    setSelfNewPassword('');
    setSelfPasswordError('');
    setIsSelfPasswordModalOpen(true);
  };

  const closeSelfPasswordModal = () => {
    setIsSelfPasswordModalOpen(false);
  };

  const handleSelfPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!selfNewPassword || selfNewPassword.trim().length < 6) {
      setSelfPasswordError('Password baru minimal 6 karakter');
      return;
    }

    setIsUpdatingSelfPassword(true);
    setSelfPasswordError('');

    try {
      const response = await fetch('/api/users/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          newPassword: selfNewPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mengubah password');
      }

      showToast('Password Anda berhasil diperbarui!', 'success');
      closeSelfPasswordModal();
    } catch (err: any) {
      setSelfPasswordError(err.message || 'Gagal mengganti password');
    } finally {
      setIsUpdatingSelfPassword(false);
    }
  };

  // Custom confirmation delete dialog functions
  const openConfirmDelete = (id: number, name: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Hapus Data Obat',
      message: `Apakah Anda yakin ingin menghapus data obat "${name}" secara permanen? Tindakan ini tidak dapat dibatalkan.`,
      medicineId: id,
      medicineName: name,
    });
  };

  const closeConfirmDelete = () => {
    setConfirmState({
      isOpen: false,
      title: '',
      message: '',
      medicineId: null,
      medicineName: '',
    });
  };

  const handleConfirmDelete = async () => {
    const { medicineId, medicineName } = confirmState;
    if (!medicineId) return;

    try {
      const response = await fetch(`/api/medicines/${medicineId}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Gagal menghapus obat');
      }
      
      await fetchMedicines();
      showToast(`Data obat "${medicineName}" telah berhasil dihapus.`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Koneksi gagal saat menghapus data', 'error');
    } finally {
      closeConfirmDelete();
    }
  };

  // Formatting helpers
  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'A';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', height: '100vh', width: '100vw', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
        <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Memuat Sistem Apotek...</p>
      </div>
    );
  }

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className={styles.container}>
      {/* Toast Notification Container */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span>
              {toast.type === 'success' && '✅'}
              {toast.type === 'error' && '❌'}
              {toast.type === 'info' && 'ℹ️'}
            </span>
            <p>{toast.message}</p>
          </div>
        ))}
      </div>

      <nav className={styles.nav}>
        <div className={styles.navLogo}>
          <div className={styles.logoIcon}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2V22M2 12H22" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round"/>
            </svg>
          </div>
          <h2>Apotek Hikmah</h2>
        </div>
        
        <div className={styles.navActions}>
          {/* Theme Toggler Button */}
          <button 
            onClick={toggleTheme} 
            className={styles.themeToggleBtn}
            title={theme === 'light' ? 'Aktifkan Mode Gelap' : 'Aktifkan Mode Terang'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>

          {/* Clickable Profile Card Dropdown Container */}
          <div className={styles.navUserWrapper} ref={dropdownRef}>
            <div className={styles.navUser} onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}>
              <div className="avatar-circle">
                {getInitials(user?.name)}
              </div>
              <div style={{ textAlign: 'left' }} className="desktop-only">
                <span className={styles.userName}>{user?.name || 'Apotek Admin'}</span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
                  @{user?.username} ({user?.role}) ▾
                </span>
              </div>
            </div>

            {/* Profile Dropdown Panel */}
            {isProfileDropdownOpen && (
              <div className={`${styles.profileDropdown} glass-panel`}>
                <div className={styles.dropdownHeader}>
                  <span className={styles.dropdownTitle}>{user?.name}</span>
                  <span className={styles.dropdownSub}>@{user?.username} ({user?.role})</span>
                </div>

                <button 
                  onClick={() => {
                    setIsProfileDropdownOpen(false);
                    openSelfPasswordModal();
                  }}
                  className={styles.dropdownItem}
                >
                  🔑 Ganti Password Saya
                </button>

                {isAdmin && (
                  <button 
                    onClick={() => {
                      setIsProfileDropdownOpen(false);
                      openUserModal();
                    }}
                    className={styles.dropdownItem}
                  >
                    👥 Kelola Staff
                  </button>
                )}

                <div className={styles.dropdownDivider} />

                <button 
                  onClick={() => {
                    setIsProfileDropdownOpen(false);
                    handleLogout();
                  }}
                  className={styles.dropdownItem}
                  style={{ color: 'var(--danger)' }}
                >
                  🚪 Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className={styles.main}>
        {/* Statistics Grid */}
        <section className={styles.statsGrid}>
          <div className={`glass-card ${styles.statCard} animate-fade-in-up`} style={{ animationDelay: '0s' }}>
            <div className={styles.statIcon}>💊</div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>Total Macam Obat</span>
              <span className={styles.statValue}>{stats.total}</span>
            </div>
          </div>

          <div className={`glass-card ${styles.statCard} animate-fade-in-up`} style={{ animationDelay: '0.05s' }}>
            <div className={styles.statIcon}>🏢</div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>Produsen/Pabrik</span>
              <span className={styles.statValue}>{stats.uniqueMfgs}</span>
            </div>
          </div>

          <div className={`glass-card ${styles.statCard} animate-fade-in-up`} style={{ animationDelay: '0.1s' }}>
            <div className={styles.statIcon}>⚖️</div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>Rerata Modal</span>
              <span className={styles.statValue}>{formatRupiah(stats.avgCost)}</span>
            </div>
          </div>

          <div className={`glass-card ${styles.statCard} animate-fade-in-up`} style={{ animationDelay: '0.15s' }}>
            <div className={styles.statIcon} style={{ background: 'var(--success-glow)', color: 'var(--success)' }}>📈</div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>Potensi Profit</span>
              <span className={styles.statValue} style={{ color: 'var(--success)' }}>
                {formatRupiah(stats.totalProfit)}
              </span>
            </div>
          </div>
        </section>

        {/* Controls Section */}
        <div className={styles.controls}>
          <div className={styles.searchFilters}>
            <div className={styles.searchWrapper}>
              <input
                className="form-input"
                type="text"
                placeholder="Cari obat atau produsen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className={styles.filterWrapper}>
              <select
                className="form-input"
                value={selectedManufacturer}
                onChange={(e) => setSelectedManufacturer(e.target.value)}
              >
                <option value="">Semua Pabrik</option>
                {manufacturers.map((mfg) => (
                  <option key={mfg} value={mfg}>
                    {mfg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.controlButtons}>
            {isAdmin && (
              <button onClick={openAddModal} className="btn btn-primary" style={{ gap: '8px' }}>
                <span style={{ fontSize: '18px', fontWeight: 800 }}>+</span> Tambah Obat
              </button>
            )}
          </div>
        </div>

        {/* Medicine Table list */}
        <div className={`${styles.tableWrapper} glass-panel`}>
          <div className={styles.tableContainer}>
            {filteredMedicines.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📦</div>
                <p>Tidak ada data obat yang terdaftar.</p>
                {medicines.length === 0 && isAdmin && (
                  <button onClick={openAddModal} className="btn btn-secondary btn-sm" style={{ padding: '8px 16px', fontSize: '14px' }}>
                    Daftarkan Obat Pertama
                  </button>
                )}
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th style={{ width: '50px', textAlign: 'center' }}>No</th>
                    <th>Nama Obat</th>
                    <th>Produsen / Pabrik</th>
                    <th style={{ textAlign: 'right' }}>Modal</th>
                    <th style={{ textAlign: 'right' }}>Harga Jual</th>
                    <th style={{ textAlign: 'right' }}>Untung</th>
                    <th style={{ textAlign: 'right' }}>Margin %</th>
                    {isAdmin && <th style={{ width: '110px', textAlign: 'center' }}>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredMedicines.map((m, index) => {
                    const profit = m.sellingPrice - m.costPrice;
                    const marginPercent = m.costPrice > 0 ? (profit / m.costPrice) * 100 : 0;
                    const isProfitable = profit >= 0;

                    return (
                      <tr key={m.id}>
                        <td style={{ textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600 }}>{index + 1}</td>
                        <td style={{ fontWeight: 700 }}>
                          <span style={{ marginRight: '6px' }}>💊</span>
                          {m.name}
                        </td>
                        <td>
                          <span className="badge badge-info">{m.manufacturer}</span>
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 500 }}>
                          {formatRupiah(m.costPrice)}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 500 }}>
                          {formatRupiah(m.sellingPrice)}
                        </td>
                        <td style={{ 
                          textAlign: 'right', 
                          fontFamily: 'monospace', 
                          fontWeight: 700, 
                          color: isProfitable ? 'var(--success)' : 'var(--danger)' 
                        }}>
                          {isProfitable ? '+' : ''}{formatRupiah(profit)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span className={isProfitable ? 'badge badge-success' : 'badge badge-danger'} style={{ padding: '2px 6px', fontSize: '11px' }}>
                            {marginPercent.toFixed(1)}%
                          </span>
                        </td>
                        {isAdmin && (
                          <td style={{ textAlign: 'center' }}>
                            <div className={styles.actionsCell}>
                              <button
                                onClick={() => openEditModal(m)}
                                className={styles.btnAction}
                                style={{ color: 'var(--primary)' }}
                                title="Ubah data obat"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => openConfirmDelete(m.id, m.name)}
                                className={styles.btnAction}
                                style={{ color: 'var(--danger)' }}
                                title="Hapus obat"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>

      {/* Add / Edit Medicine Overlay Dialog (Admin Only) */}
      {isModalOpen && isAdmin && (
        <div className={styles.modalOverlay} onClick={closeModal}>
          <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>{modalMode === 'add' ? 'Registrasi Obat Baru' : 'Ubah Data Obat'}</h3>
              <button className={styles.btnClose} onClick={closeModal}>
                &times;
              </button>
            </div>

            {formError && (
              <div className={styles.errorAlert} style={{ marginBottom: '16px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px 14px', borderRadius: '8px', display: 'flex', gap: '8px' }}>
                <span className={styles.errorIcon}>⚠️</span>
                <p style={{ color: 'var(--danger)', fontSize: '13px', fontWeight: 500 }}>{formError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.formGrid}>
              <div>
                <label className="form-label" htmlFor="formName">Nama Obat</label>
                <input
                  className="form-input"
                  id="formName"
                  type="text"
                  placeholder="Contoh: Paracetamol 500mg"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label className="form-label" htmlFor="formManufacturer">Pabrik / Produsen</label>
                <input
                  className="form-input"
                  id="formManufacturer"
                  type="text"
                  placeholder="Contoh: Kimia Farma"
                  value={formManufacturer}
                  onChange={(e) => setFormManufacturer(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.formRow}>
                <div>
                  <label className="form-label" htmlFor="formCostPrice">Harga Modal (Rp)</label>
                  <input
                    className="form-input"
                    id="formCostPrice"
                    type="number"
                    min="0"
                    placeholder="Contoh: 5000"
                    value={formCostPrice}
                    onChange={(e) => setFormCostPrice(e.target.value)}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="form-label" htmlFor="formSellingPrice">Harga Jual (Rp)</label>
                  <input
                    className="form-input"
                    id="formSellingPrice"
                    type="number"
                    min="0"
                    placeholder="Contoh: 7500"
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(e.target.value)}
                    required
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              {/* Profit Preview card */}
              <div className={styles.marginPreviewCard}>
                <span className={styles.previewLabel}>Keuntungan Kotor</span>
                <div style={{ textAlign: 'right' }}>
                  <span className={styles.previewValue} style={{ color: liveMargin.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {formatRupiah(liveMargin.profit)}
                  </span>
                  <span className={styles.previewSub}>
                    Margin: {liveMargin.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className={styles.modalActions}>
                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={isSubmitting}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? <div className="loading-spinner" /> : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Creation & Password Management Modal (Admin Only) */}
      {isUserModalOpen && isAdmin && (
        <div className={styles.modalOverlay} onClick={closeUserModal}>
          <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Kelola User & Staff</h3>
              <button className={styles.btnClose} onClick={closeUserModal}>
                &times;
              </button>
            </div>

            {/* Tabs control */}
            <div className={styles.modalTabs}>
              <button 
                type="button"
                className={`${styles.modalTab} ${userModalTab === 'list' ? styles.modalTabActive : ''}`}
                onClick={() => setUserModalTab('list')}
              >
                👥 Daftar Staff ({usersList.length})
              </button>
              <button 
                type="button"
                className={`${styles.modalTab} ${userModalTab === 'register' ? styles.modalTabActive : ''}`}
                onClick={() => setUserModalTab('register')}
              >
                ➕ Tambah Staff Baru
              </button>
            </div>

            {/* TAB 1: User Listing */}
            {userModalTab === 'list' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {activePasswordResetId === null ? (
                  <div className={styles.userList}>
                    {usersList.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '16px' }}>
                        Tidak ada staff lain terdaftar.
                      </p>
                    ) : (
                      usersList.map((u) => (
                        <div key={u.id} className={styles.userRow}>
                          <div className={styles.userMeta}>
                            <span className={styles.userRowName}>{u.name}</span>
                            <span className={styles.userRowUsername}>@{u.username} ({u.role})</span>
                          </div>
                          
                          {/* We don't change other admins' passwords here to maintain safety */}
                          {u.id !== user?.id && (
                            <button
                              onClick={() => triggerResetPassword(u)}
                              className={styles.btnAction}
                              style={{ color: 'var(--warning)', gap: '4px', fontSize: '12px', padding: '6px 10px' }}
                              title="Reset password staff ini"
                            >
                              🔑 Ganti Password
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  /* Inline reset password sub-form */
                  <form onSubmit={handleResetPassword} className={styles.formGrid}>
                    <div style={{ padding: '8px 12px', background: 'var(--warning-glow)', border: '1px solid var(--warning)', borderRadius: '8px', fontSize: '13px', color: 'var(--text-primary)' }}>
                      Reset password untuk staff: <strong>{resetTargetName}</strong>
                    </div>

                    {resetPasswordError && (
                      <div className={styles.errorAlert} style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '10px 14px', borderRadius: '8px' }}>
                        <p style={{ color: 'var(--danger)', fontSize: '13px' }}>{resetPasswordError}</p>
                      </div>
                    )}

                    <div>
                      <label className="form-label" htmlFor="resetPassword">Password Baru</label>
                      <input
                        className="form-input"
                        id="resetPassword"
                        type="password"
                        placeholder="Minimal 6 karakter"
                        value={resetPasswordValue}
                        onChange={(e) => setResetPasswordValue(e.target.value)}
                        required
                        disabled={isResettingPassword}
                        autoFocus
                      />
                    </div>

                    <div className={styles.modalActions}>
                      <button type="button" className="btn btn-secondary" onClick={() => setActivePasswordResetId(null)} disabled={isResettingPassword}>
                        Batal
                      </button>
                      <button type="submit" className="btn btn-warning" disabled={isResettingPassword}>
                        {isResettingPassword ? <div className="loading-spinner" /> : 'Perbarui Password'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 2: User Creation Form */}
            {userModalTab === 'register' && (
              <>
                {userFormError && (
                  <div className={styles.errorAlert} style={{ marginBottom: '16px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px 14px', borderRadius: '8px', display: 'flex', gap: '8px' }}>
                    <span className={styles.errorIcon}>⚠️</span>
                    <p style={{ color: 'var(--danger)', fontSize: '13px', fontWeight: 500 }}>{userFormError}</p>
                  </div>
                )}

                <form onSubmit={handleCreateUser} className={styles.formGrid}>
                  <div>
                    <label className="form-label" htmlFor="userFormName">Nama Lengkap</label>
                    <input
                      className="form-input"
                      id="userFormName"
                      type="text"
                      placeholder="Contoh: Budi Santoso"
                      value={userFormName}
                      onChange={(e) => setUserFormName(e.target.value)}
                      required
                      disabled={isCreatingUser}
                    />
                  </div>

                  <div>
                    <label className="form-label" htmlFor="userFormUsername">Username</label>
                    <input
                      className="form-input"
                      id="userFormUsername"
                      type="text"
                      placeholder="Contoh: budis"
                      value={userFormUsername}
                      onChange={(e) => setUserFormUsername(e.target.value)}
                      required
                      disabled={isCreatingUser}
                    />
                  </div>

                  <div>
                    <label className="form-label" htmlFor="userFormPassword">Password</label>
                    <input
                      className="form-input"
                      id="userFormPassword"
                      type="password"
                      placeholder="Password minimal 6 karakter"
                      value={userFormPassword}
                      onChange={(e) => setUserFormPassword(e.target.value)}
                      required
                      disabled={isCreatingUser}
                    />
                  </div>

                  <div style={{ padding: '8px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    ℹ️ Akun baru ini akan dibuat dengan hak akses **USER (Hanya Lihat)**.
                  </div>

                  <div className={styles.modalActions}>
                    <button type="button" className="btn btn-secondary" onClick={() => setUserModalTab('list')} disabled={isCreatingUser}>
                      Batal
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={isCreatingUser}>
                      {isCreatingUser ? <div className="loading-spinner" /> : 'Buat Akun Staff'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Self Password Change Modal */}
      {isSelfPasswordModalOpen && (
        <div className={styles.modalOverlay} onClick={closeSelfPasswordModal}>
          <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Ganti Password Anda</h3>
              <button className={styles.btnClose} onClick={closeSelfPasswordModal}>
                &times;
              </button>
            </div>

            {selfPasswordError && (
              <div className={styles.errorAlert} style={{ marginBottom: '16px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px 14px', borderRadius: '8px' }}>
                <p style={{ color: 'var(--danger)', fontSize: '13px', fontWeight: 500 }}>{selfPasswordError}</p>
              </div>
            )}

            <form onSubmit={handleSelfPasswordUpdate} className={styles.formGrid}>
              <div>
                <label className="form-label" htmlFor="selfNewPassword">Password Baru</label>
                <input
                  className="form-input"
                  id="selfNewPassword"
                  type="password"
                  placeholder="Password minimal 6 karakter"
                  value={selfNewPassword}
                  onChange={(e) => setSelfNewPassword(e.target.value)}
                  required
                  disabled={isUpdatingSelfPassword}
                  autoFocus
                />
              </div>

              <div className={styles.modalActions}>
                <button type="button" className="btn btn-secondary" onClick={closeSelfPasswordModal} disabled={isUpdatingSelfPassword}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={isUpdatingSelfPassword}>
                  {isUpdatingSelfPassword ? <div className="loading-spinner" /> : 'Simpan Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal (Admin Only) */}
      {confirmState.isOpen && isAdmin && (
        <div className={styles.modalOverlay} onClick={closeConfirmDelete}>
          <div className={`${styles.modalContent} ${styles.confirmContent} glass-panel`} onClick={(e) => e.stopPropagation()}>
            <span className={styles.confirmIcon}>⚠️</span>
            <h3 className={styles.confirmTitle}>{confirmState.title}</h3>
            <p className={styles.confirmDesc}>{confirmState.message}</p>
            
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={closeConfirmDelete}>
                Batal
              </button>
              <button className="btn btn-danger" onClick={handleConfirmDelete}>
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
