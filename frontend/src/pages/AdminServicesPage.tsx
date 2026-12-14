import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  deleteServiceOffering,
  getServiceOfferings,
  saveServiceOffering,
  type ServiceOffering,
} from '../services/serviceOfferingService'

function AdminServicesPage() {
  const [services, setServices] = useState<ServiceOffering[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceOffering | null>(null)
  const [title, setTitle] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [description, setDescription] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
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
    getServiceOfferings(controller.signal)
      .then(setServices)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les prestations.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  function openForm(service?: ServiceOffering) {
    setEditingService(service ?? null)
    setTitle(service?.title ?? '')
    setTitleEn(service?.titleEn ?? '')
    setDescription(service?.description ?? '')
    setDescriptionEn(service?.descriptionEn ?? '')
    setImage(null)
    setImagePreview(null)
    setRemoveImage(false)
    setPosition(service?.position ?? services.length + 1)
    setPublished(service?.published ?? true)
    setPageError('')
    setDialogOpen(true)
  }

  async function submitService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setPageError('')

    try {
      await saveServiceOffering(editingService?.id ?? null, {
        title,
        titleEn,
        description,
        descriptionEn,
        image,
        removeImage,
        position,
        published,
      })
      setDialogOpen(false)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La prestation n’a pas pu être enregistrée.')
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

  async function removeService(service: ServiceOffering) {
    if (!window.confirm(`Supprimer la prestation « ${service.title} » ?`)) return

    setPageError('')
    try {
      await deleteServiceOffering(service.id)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La prestation n’a pas pu être supprimée.')
    }
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="services" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Prestations</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Services</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>Prestations</h1>
              <p>Gérez les services affichés sur la page d’accueil.</p>
            </div>
            <button type="button" className="catalog-primary-button" onClick={() => openForm()}>
              <span aria-hidden="true">＋</span> Ajouter une prestation
            </button>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="catalog-panel" aria-label="Liste des prestations">
            <div className="catalog-table-wrap">
              <table className="catalog-table">
                <thead><tr><th>Position</th><th>Prestation</th><th>Description</th><th>Publication</th><th>Actions</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={5}>Chargement des prestations…</td></tr>
                  ) : services.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={5}>Aucune prestation. Ajoutez-en une pour l’afficher sur l’accueil.</td></tr>
                  ) : services.map((service) => (
                    <tr key={service.id}>
                      <td>{service.position}</td>
                      <td>
                        <div className="catalog-product-cell">
                          {service.imageUrl
                            ? <img src={service.imageUrl} alt="" />
                            : <span className="catalog-image-placeholder" aria-hidden="true">—</span>}
                          <strong>{service.title}</strong>
                        </div>
                      </td>
                      <td>{service.description}</td>
                      <td>{service.published ? 'Publié' : 'Masqué'}</td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => openForm(service)}>Modifier</button>
                          <button type="button" className="danger" onClick={() => removeService(service)}>Supprimer</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">{services.length} prestation{services.length > 1 ? 's' : ''}</footer>
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="service-dialog-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="service-dialog-title">{editingService ? 'Modifier la prestation' : 'Ajouter une prestation'}</h2>
                <p>Les prestations publiées apparaissent sur la page d’accueil.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setDialogOpen(false)}>×</button>
            </div>
            <form onSubmit={submitService}>
              {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}
              <label className="catalog-field">
                <span>Nom de la prestation *</span>
                <input required maxLength={120} value={title} onChange={(event) => setTitle(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Nom de la prestation (anglais)</span>
                <input maxLength={120} value={titleEn} onChange={(event) => setTitleEn(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description *</span>
                <textarea required rows={4} maxLength={2000} value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description (anglais)</span>
                <textarea rows={4} maxLength={2000} value={descriptionEn} onChange={(event) => setDescriptionEn(event.currentTarget.value)} />
              </label>
              <div className="catalog-form-grid">
                <label className="catalog-field">
                  <span>Position *</span>
                  <input type="number" min="0" max="999" required value={position} onChange={(event) => setPosition(Number(event.currentTarget.value))} />
                </label>
                <div className="catalog-field">
                  <span>Image (JPG, PNG ou WEBP, 5 Mo maximum)</span>
                  {imagePreview && <img className="service-upload-preview" src={imagePreview} alt="Aperçu de la nouvelle image" />}
                  {!imagePreview && editingService?.imageUrl && !removeImage && (
                    <div className="catalog-current-image">
                      <img src={editingService.imageUrl} alt="" />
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

export default AdminServicesPage
