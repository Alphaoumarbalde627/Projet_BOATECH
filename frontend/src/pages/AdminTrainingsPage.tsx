import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  deleteTraining,
  getTrainings,
  saveTraining,
  type Training,
} from '../services/trainingService'

const formatPrice = (price: number) => `${new Intl.NumberFormat('fr-FR').format(price)} GNF`

function AdminTrainingsPage() {
  const [trainings, setTrainings] = useState<Training[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTraining, setEditingTraining] = useState<Training | null>(null)
  const [title, setTitle] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [description, setDescription] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [level, setLevel] = useState('')
  const [levelEn, setLevelEn] = useState('')
  const [duration, setDuration] = useState('')
  const [durationEn, setDurationEn] = useState('')
  const [price, setPrice] = useState(0)
  const [badge, setBadge] = useState('')
  const [badgeEn, setBadgeEn] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [position, setPosition] = useState(1)
  const [published, setPublished] = useState(true)
  const [saving, setSaving] = useState(false)
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    if (!image) return

    const reader = new FileReader()
    const handleLoad = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result)
    }
    reader.addEventListener('load', handleLoad)
    reader.readAsDataURL(image)

    return () => {
      reader.removeEventListener('load', handleLoad)
      if (reader.readyState === FileReader.LOADING) reader.abort()
    }
  }, [image])

  useEffect(() => {
    const controller = new AbortController()
    getTrainings(controller.signal)
      .then(setTrainings)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les formations.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  function openForm(training?: Training) {
    setEditingTraining(training ?? null)
    setTitle(training?.title ?? '')
    setTitleEn(training?.titleEn ?? '')
    setDescription(training?.description ?? '')
    setDescriptionEn(training?.descriptionEn ?? '')
    setLevel(training?.level ?? '')
    setLevelEn(training?.levelEn ?? '')
    setDuration(training?.duration ?? '')
    setDurationEn(training?.durationEn ?? '')
    setPrice(training?.price ?? 0)
    setBadge(training?.badge ?? '')
    setBadgeEn(training?.badgeEn ?? '')
    setImage(null)
    setImagePreview(null)
    setRemoveImage(false)
    setPosition(training?.position ?? trainings.length + 1)
    setPublished(training?.published ?? true)
    setPageError('')
    setDialogOpen(true)
  }

  async function submitTraining(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setPageError('')

    try {
      await saveTraining(editingTraining?.id ?? null, {
        title,
        titleEn,
        description,
        descriptionEn,
        level,
        levelEn,
        duration,
        durationEn,
        price,
        badge,
        badgeEn,
        image,
        removeImage,
        position,
        published,
      })
      setDialogOpen(false)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La formation n’a pas pu être enregistrée.')
    } finally {
      setSaving(false)
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPageError('Choisissez une image JPG, PNG ou WEBP.')
      event.currentTarget.value = ''
      setImage(null)
      setImagePreview(null)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPageError('L’image ne doit pas dépasser 5 Mo.')
      event.currentTarget.value = ''
      setImage(null)
      setImagePreview(null)
      return
    }

    setPageError('')
    setImagePreview(null)
    setImage(file)
    setRemoveImage(false)
  }

  async function removeTraining(training: Training) {
    if (!window.confirm(`Supprimer la formation « ${training.title} » ?`)) return

    setPageError('')
    try {
      await deleteTraining(training.id)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La formation n’a pas pu être supprimée.')
    }
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="trainings" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Formations</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Formations</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>Formations</h1>
              <p>Gérez les formations et leur affichage sur la page d’accueil.</p>
            </div>
            <button type="button" className="catalog-primary-button" onClick={() => openForm()}>
              <span aria-hidden="true">＋</span> Ajouter une formation
            </button>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="catalog-panel" aria-label="Liste des formations">
            <div className="catalog-table-wrap">
              <table className="catalog-table">
                <thead><tr><th>Position</th><th>Formation</th><th>Niveau · Durée</th><th>Prix</th><th>Publication</th><th>Actions</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={6}>Chargement des formations…</td></tr>
                  ) : trainings.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={6}>Aucune formation. Ajoutez-en une pour l’afficher sur l’accueil.</td></tr>
                  ) : trainings.map((training) => (
                    <tr key={training.id}>
                      <td>{training.position}</td>
                      <td>
                        <div className="catalog-product-cell">
                          {training.imageUrl
                            ? <img src={training.imageUrl} alt="" />
                            : <span className="catalog-image-placeholder" aria-hidden="true">—</span>}
                          <strong>{training.title}</strong>
                        </div>
                      </td>
                      <td>{training.level} · {training.duration}</td>
                      <td>{formatPrice(training.price)}</td>
                      <td>{training.published ? 'Publié' : 'Masqué'}</td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => openForm(training)}>Modifier</button>
                          <button type="button" className="danger" onClick={() => removeTraining(training)}>Supprimer</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">{trainings.length} formation{trainings.length > 1 ? 's' : ''}</footer>
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="training-dialog-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="training-dialog-title">{editingTraining ? 'Modifier la formation' : 'Ajouter une formation'}</h2>
                <p>Les formations publiées apparaissent sur la page d’accueil.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setDialogOpen(false)}>×</button>
            </div>
            <form onSubmit={submitTraining}>
              {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}
              <label className="catalog-field">
                <span>Nom de la formation *</span>
                <input required maxLength={120} value={title} onChange={(event) => setTitle(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Nom de la formation (anglais)</span>
                <input maxLength={120} value={titleEn} onChange={(event) => setTitleEn(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description détaillée</span>
                <textarea rows={4} maxLength={4000} placeholder="Présentez le programme et les compétences abordées." value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description détaillée (anglais)</span>
                <textarea rows={4} maxLength={4000} value={descriptionEn} onChange={(event) => setDescriptionEn(event.currentTarget.value)} />
              </label>
              <div className="catalog-form-grid">
                <label className="catalog-field">
                  <span>Niveau *</span>
                  <input required maxLength={80} value={level} onChange={(event) => setLevel(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Niveau (anglais)</span>
                  <input maxLength={80} value={levelEn} onChange={(event) => setLevelEn(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Durée *</span>
                  <input required maxLength={80} value={duration} onChange={(event) => setDuration(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Durée (anglais)</span>
                  <input maxLength={80} value={durationEn} onChange={(event) => setDurationEn(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Prix (GNF) *</span>
                  <input type="number" min="0" step="1" required value={price} onChange={(event) => setPrice(Number(event.currentTarget.value))} />
                </label>
                <label className="catalog-field">
                  <span>Badge (facultatif)</span>
                  <input maxLength={80} value={badge} onChange={(event) => setBadge(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Badge (anglais)</span>
                  <input maxLength={80} value={badgeEn} onChange={(event) => setBadgeEn(event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Position *</span>
                  <input type="number" min="0" max="999" required value={position} onChange={(event) => setPosition(Number(event.currentTarget.value))} />
                </label>
                <div className="catalog-field">
                  <span>Image (JPG, PNG ou WEBP, 5 Mo maximum)</span>
                  {imagePreview && <img className="service-upload-preview" src={imagePreview} alt="Aperçu de la nouvelle image" />}
                  {!imagePreview && editingTraining?.imageUrl && !removeImage && (
                    <div className="catalog-current-image">
                      <img src={editingTraining.imageUrl} alt="" />
                      <label><input type="checkbox" checked={removeImage} onChange={(event) => setRemoveImage(event.currentTarget.checked)} /> Retirer l’image actuelle</label>
                    </div>
                  )}
                  {removeImage && <small>L’image actuelle sera supprimée lors de l’enregistrement.</small>}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} />
                </div>
              </div>
              <label className="catalog-publish-option">
                <input type="checkbox" checked={published} onChange={(event) => setPublished(event.currentTarget.checked)} />
                Afficher sur la page d’accueil
              </label>
              <div className="catalog-modal-actions">
                <button type="button" className="catalog-secondary-button" onClick={() => setDialogOpen(false)} disabled={saving}>Annuler</button>
                <button type="submit" className="catalog-primary-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default AdminTrainingsPage
