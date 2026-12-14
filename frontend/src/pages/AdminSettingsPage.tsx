import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import AdminThemeToggle from '../components/AdminThemeToggle'
import { useAdminTheme } from '../components/AdminThemeContext'
import { getAdminProfile, saveAdminProfile, type AdminProfile } from '../services/settingsService'

type SettingsIconName = 'settings' | 'profile' | 'mail' | 'phone' | 'edit' | 'save' | 'close' | 'sun' | 'moon' | 'check' | 'alert'

const icons: Record<SettingsIconName, ReactNode> = {
  settings: <><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" /></>,
  profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  phone: <><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M11 17h2" /></>,
  edit: <><path d="m14 5 5 5" /><path d="M4 20h4l11-11a2.1 2.1 0 0 0-4-4L4 16v4Z" /></>,
  save: <><path d="M5 3h12l4 4v14H3V3h2Z" /><path d="M7 3v6h10V3M7 21v-8h10v8" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
  moon: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />,
  check: <><path d="m5 12 4 4L19 6" /></>,
  alert: <><path d="M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /></>,
}

function SettingsIcon({ name, className }: { name: SettingsIconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icons[name]}
    </svg>
  )
}

const emptyProfile: AdminProfile = { firstName: '', lastName: '', email: '', phone: '' }

function AdminSettingsPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null)
  const [draft, setDraft] = useState<AdminProfile>(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pageError, setPageError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const logoutToken = document.getElementById('root')?.dataset.logoutCsrfToken ?? ''
  const { theme } = useAdminTheme()

  useEffect(() => {
    const controller = new AbortController()
    getAdminProfile(controller.signal)
      .then((loadedProfile) => {
        setProfile(loadedProfile)
        setDraft(loadedProfile)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger le profil.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [])

  function startEditing() {
    if (!profile) return
    setDraft(profile)
    setPageError('')
    setSuccessMessage('')
    setEditing(true)
  }

  function cancelEditing() {
    if (profile) setDraft(profile)
    setPageError('')
    setEditing(false)
  }

  function updateDraft<Key extends keyof AdminProfile>(key: Key, value: AdminProfile[Key]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setPageError('')
    setSuccessMessage('')
    try {
      const savedProfile = await saveAdminProfile(draft)
      setProfile(savedProfile)
      setDraft(savedProfile)
      setEditing(false)
      setSuccessMessage('Votre profil a été mis à jour.')

      const root = document.getElementById('root')
      if (root) {
        root.dataset.userIdentifier = savedProfile.email
        root.dataset.userFirstName = savedProfile.firstName
        root.dataset.userLastName = savedProfile.lastName
      }
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Le profil n’a pas pu être enregistré.')
    } finally {
      setSaving(false)
    }
  }

  const profileName = profile ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') : ''
  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toLocaleUpperCase('fr-FR') || profile.email.slice(0, 2).toLocaleUpperCase('fr-FR')
    : ''

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="settings" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Paramètres</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Administration</span>
        </header>

        <div className="dashboard-body catalog-body settings-body">
          <div className="settings-page-heading">
            <span className="settings-page-heading-icon"><SettingsIcon name="settings" /></span>
            <div>
              <span className="settings-eyebrow">ESPACE ADMINISTRATEUR</span>
              <h1>Paramètres</h1>
              <p>Gérez les informations de votre compte et vos préférences d’affichage.</p>
            </div>
          </div>

          {pageError && (
            <div className="settings-feedback error" role="alert">
              <SettingsIcon name="alert" />
              <span>{pageError}</span>
            </div>
          )}
          {successMessage && (
            <div className="settings-feedback success" role="status">
              <SettingsIcon name="check" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="settings-grid">
            <section className="catalog-panel settings-card settings-profile-panel" aria-label="Profil du compte connecté">
              <div className="settings-card-header">
                <div className="settings-card-title">
                  <span className="settings-icon-tile profile"><SettingsIcon name="profile" /></span>
                  <div>
                    <h2>Mon profil</h2>
                    <p>Informations personnelles de votre compte administrateur.</p>
                  </div>
                </div>
                {!loading && profile && !editing && (
                  <button type="button" className="settings-edit-button" onClick={startEditing}>
                    <SettingsIcon name="edit" />
                    Modifier
                  </button>
                )}
              </div>

              {loading ? (
                <div className="settings-profile-message">
                  <span className="settings-loading-dot" />
                  Chargement du profil…
                </div>
              ) : profile && editing ? (
                <form className="settings-profile-form" onSubmit={submitProfile}>
                  <div className="settings-form-grid">
                    <label className="settings-field">
                      <span>Prénom <b>*</b></span>
                      <span className="settings-input-wrap">
                        <SettingsIcon name="profile" />
                        <input
                          required
                          maxLength={255}
                          autoComplete="given-name"
                          value={draft.firstName}
                          onChange={(event) => updateDraft('firstName', event.currentTarget.value)}
                        />
                      </span>
                    </label>
                    <label className="settings-field">
                      <span>Nom <b>*</b></span>
                      <span className="settings-input-wrap">
                        <SettingsIcon name="profile" />
                        <input
                          required
                          maxLength={255}
                          autoComplete="family-name"
                          value={draft.lastName}
                          onChange={(event) => updateDraft('lastName', event.currentTarget.value)}
                        />
                      </span>
                    </label>
                    <label className="settings-field">
                      <span>Adresse e-mail <b>*</b></span>
                      <span className="settings-input-wrap">
                        <SettingsIcon name="mail" />
                        <input
                          type="email"
                          required
                          maxLength={180}
                          autoComplete="email"
                          value={draft.email}
                          onChange={(event) => updateDraft('email', event.currentTarget.value)}
                        />
                      </span>
                    </label>
                    <label className="settings-field">
                      <span>Téléphone <b>*</b></span>
                      <span className="settings-input-wrap">
                        <SettingsIcon name="phone" />
                        <input
                          type="tel"
                          required
                          minLength={7}
                          maxLength={30}
                          autoComplete="tel"
                          value={draft.phone}
                          onChange={(event) => updateDraft('phone', event.currentTarget.value)}
                        />
                      </span>
                    </label>
                  </div>
                  <div className="settings-form-actions">
                    <button type="button" className="settings-cancel-button" onClick={cancelEditing} disabled={saving}>
                      <SettingsIcon name="close" />
                      Annuler
                    </button>
                    <button type="submit" className="settings-save-button" disabled={saving}>
                      <SettingsIcon name={saving ? 'save' : 'check'} />
                      {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
                    </button>
                  </div>
                </form>
              ) : profile ? (
                <>
                  <div className="settings-profile-summary">
                    <span className="settings-avatar">{initials}</span>
                    <div className="settings-profile-identity">
                      <strong>{profileName || profile.email}</strong>
                      <span>{profile.email}</span>
                    </div>
                    <span className="settings-account-badge">
                      <SettingsIcon name="check" />
                      Administrateur
                    </span>
                  </div>

                  <dl className="settings-profile-details">
                    <div className="settings-info-item">
                      <span className="settings-info-icon"><SettingsIcon name="profile" /></span>
                      <span><dt>Prénom</dt><dd>{profile.firstName || 'Non renseigné'}</dd></span>
                    </div>
                    <div className="settings-info-item">
                      <span className="settings-info-icon"><SettingsIcon name="profile" /></span>
                      <span><dt>Nom</dt><dd>{profile.lastName || 'Non renseigné'}</dd></span>
                    </div>
                    <div className="settings-info-item">
                      <span className="settings-info-icon"><SettingsIcon name="mail" /></span>
                      <span><dt>Adresse e-mail</dt><dd>{profile.email}</dd></span>
                    </div>
                    <div className="settings-info-item">
                      <span className="settings-info-icon"><SettingsIcon name="phone" /></span>
                      <span><dt>Téléphone</dt><dd>{profile.phone || 'Non renseigné'}</dd></span>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="settings-profile-message">Le profil n’est pas disponible.</p>
              )}
            </section>

            <section className="catalog-panel settings-card settings-appearance-panel" aria-label="Préférences d’affichage">
              <div className="settings-card-header">
                <div className="settings-card-title">
                  <span className="settings-icon-tile appearance">
                    <SettingsIcon name={theme === 'light' ? 'sun' : 'moon'} />
                  </span>
                  <div>
                    <h2>Apparence</h2>
                    <p>Personnalisez l’affichage de votre espace.</p>
                  </div>
                </div>
              </div>
              <div className="settings-theme-option">
                <span className={`settings-theme-preview ${theme}`}>
                  <SettingsIcon name={theme === 'light' ? 'sun' : 'moon'} />
                </span>
                <div className="settings-theme-copy">
                  <strong>Mode {theme === 'light' ? 'clair' : 'sombre'}</strong>
                  <span>Thème actuellement sélectionné</span>
                </div>
              </div>
              <div className="settings-theme-action">
                <AdminThemeToggle />
              </div>
            </section>
          </div>
        </div>
      </section>
    </main>
  )
}

export default AdminSettingsPage
