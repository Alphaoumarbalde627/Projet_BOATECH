import { useEffect, useState } from 'react'
import StorefrontHeader from '../components/StorefrontHeader'
import LoadError from '../components/LoadError'
import SectionHeading from '../components/SectionHeading'
import { getHomePageData } from '../services/homepageService'
import type { Category } from '../types/homepage'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const categoryFallbackImages = [
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80',
]

function StorefrontCategoriesPage() {
  const { t, language } = useLanguage()
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    getHomePageData(controller.signal)
      .then((data) => setCategories(data.categories))
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Impossible de charger les catégories.',
        )
      })

    return () => controller.abort()
  }, [])

  return (
    <>
      <StorefrontHeader activePage="shop" />
      <main className="storefront-main">
        <section className="storefront-title">
          <SectionHeading eyebrow={t('Parcourir')} title={t('Toutes nos catégories')} />
          {categories && (
            <p>{t(categories.length === 1 ? '{count} catégorie' : '{count} catégories', { count: categories.length })}</p>
          )}
        </section>
        <section className="section storefront-category-grid" aria-label={t('Toutes les catégories')}>
          {error && <LoadError message={error} />}
          {!categories && !error && (
            <p className="loading-message">{t('Chargement des catégories…')}</p>
          )}
          {categories && categories.length === 0 && (
            <p className="loading-message">{t('Aucune catégorie disponible pour le moment.')}</p>
          )}
          {categories && categories.length > 0 && (
            <div className="category-grid">
              {categories.map((category, index) => (
                <article
                  className="category-card"
                  key={category.id}
                  style={{
                    backgroundImage: `linear-gradient(0deg, rgba(7, 18, 37, .68), transparent 70%), url("${category.image ?? categoryFallbackImages[index % categoryFallbackImages.length]}")`,
                  }}
                >
                  <span>{localizeText(category.name, category.nameEn, language)}</span>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}

export default StorefrontCategoriesPage
