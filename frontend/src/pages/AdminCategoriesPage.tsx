import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import { deleteCategory, getCategories, saveCategory, type Category } from '../services/catalogService'

function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [description, setDescription] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [saving, setSaving] = useState(false)
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    const controller = new AbortController()
    getCategories(controller.signal)
      .then(setCategories)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les catégories.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  function openForm(category?: Category) {
    setEditingCategory(category ?? null)
    setName(category?.name ?? '')
    setNameEn(category?.nameEn ?? '')
    setDescription(category?.description ?? '')
    setDescriptionEn(category?.descriptionEn ?? '')
    setPageError('')
    setDialogOpen(true)
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setPageError('')

    try {
      await saveCategory(editingCategory?.id ?? null, { name, nameEn, description, descriptionEn })
      setDialogOpen(false)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La catégorie n’a pas pu être enregistrée.')
    } finally {
      setSaving(false)
    }
  }

  async function removeCategory(category: Category) {
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ?`)) return

    setPageError('')
    try {
      await deleteCategory(category.id)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La catégorie n’a pas pu être supprimée.')
    }
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="categories" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <Link to="/admin/products">Catalogue</Link><span>›</span><strong>Catégories</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Catalogue</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>Catégories</h1>
              <p>Organisez les produits de votre catalogue.</p>
            </div>
            <button type="button" className="catalog-primary-button" onClick={() => openForm()}>
              <span aria-hidden="true">＋</span> Ajouter une catégorie
            </button>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="catalog-panel" aria-label="Liste des catégories">
            <div className="catalog-table-wrap">
              <table className="catalog-table">
                <thead><tr><th>Catégorie</th><th>Description</th><th>Produits associés</th><th>Actions</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={4}>Chargement des catégories…</td></tr>
                  ) : categories.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={4}>Aucune catégorie. Créez-en une pour commencer votre catalogue.</td></tr>
                  ) : categories.map((category) => (
                    <tr key={category.id}>
                      <td className="catalog-category-name">{category.name}</td>
                      <td>{category.description || '—'}</td>
                      <td>{category.productCount} produit{category.productCount > 1 ? 's' : ''}</td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => openForm(category)}>Modifier</button>
                          <button type="button" className="danger" onClick={() => removeCategory(category)}>Supprimer</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">{categories.length} catégorie{categories.length > 1 ? 's' : ''}</footer>
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="catalog-modal catalog-category-modal" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="category-dialog-title">{editingCategory ? 'Modifier la catégorie' : 'Ajouter une catégorie'}</h2>
                <p>Les produits rattachés ne sont pas supprimés avec leur catégorie.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setDialogOpen(false)}>×</button>
            </div>
            <form onSubmit={submitCategory}>
              {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}
              <label className="catalog-field">
                <span>Nom de la catégorie *</span>
                <input required maxLength={120} value={name} onChange={(event) => setName(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Nom de la catégorie (anglais)</span>
                <input maxLength={120} value={nameEn} onChange={(event) => setNameEn(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description</span>
                <textarea rows={4} value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Description (anglais)</span>
                <textarea rows={4} value={descriptionEn} onChange={(event) => setDescriptionEn(event.currentTarget.value)} />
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

export default AdminCategoriesPage
