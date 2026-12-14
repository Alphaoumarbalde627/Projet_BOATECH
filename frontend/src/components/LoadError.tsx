import { useLanguage } from '../contexts/LanguageContext'

type LoadErrorProps = {
  message: string
}

function LoadError({ message }: LoadErrorProps) {
  const { t } = useLanguage()

  return (
    <p className="load-error" role="alert">
      {t('Le contenu n’a pas pu être chargé : {message}', { message: t(message) })}
    </p>
  )
}

export default LoadError
