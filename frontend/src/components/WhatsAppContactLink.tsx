import { useLanguage } from '../contexts/LanguageContext'

interface WhatsAppContactLinkProps {
  serviceTitle: string
}

const whatsappNumber = '224627980695'

function WhatsAppContactLink({ serviceTitle }: WhatsAppContactLinkProps) {
  const { t } = useLanguage()
  const message = t('Bonjour, je suis intéressé(e) par le service « {title} ». Je souhaite en savoir plus et, si possible, passer un appel WhatsApp.', { title: serviceTitle })

  return (
    <a
      className="service-whatsapp-link"
      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('Nous contacter sur WhatsApp au sujet de {title}', { title: serviceTitle })}
    >
      <span className="service-whatsapp-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M20.1 11.6a8.1 8.1 0 0 1-12 7.1L3 20l1.4-4.8a8.1 8.1 0 1 1 15.7-3.6Z" />
          <path d="M8.2 7.9c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4 0 .5l-.5.7c-.2.2-.2.4-.1.6.4.8 1.1 1.5 1.9 1.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .2-.1 1-.7 1.4-.5.4-1.1.5-1.8.3-1.1-.3-2.2-.9-3.3-1.9-1.1-1-1.9-2.2-2.2-3.3-.3-.8-.1-1.5.2-2Z" />
        </svg>
      </span>
      <span className="service-whatsapp-copy">
        <strong>{t('Nous contacter sur WhatsApp')}</strong>
        <small>{t('Échangez au sujet de ce service')}</small>
      </span>
      <span className="service-whatsapp-arrow" aria-hidden="true">→</span>
    </a>
  )
}

export default WhatsAppContactLink
