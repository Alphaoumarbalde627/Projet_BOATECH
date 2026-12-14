export type Category = {
  id: number
  name: string
  nameEn?: string | null
  image: string | null
}

export type Product = {
  id: number
  name: string
  nameEn?: string | null
  category: string
  categoryEn?: string | null
  price: number
  oldPrice?: number | null
  discountPercent?: number | null
  badge?: string | null
  image: string | null
  rating?: number
}

export type ActivePromotion = {
  id: number
  title: string
  description: string
  titleEn: string | null
  descriptionEn: string | null
  discountPercent: number
  startDate: string
  endDate: string
  productCount: number
}

export type Service = {
  id: number
  title: string
  titleEn?: string | null
  description: string
  descriptionEn?: string | null
  image: string | null
}

export type Training = {
  id: number
  title: string
  titleEn?: string | null
  description?: string | null
  descriptionEn?: string | null
  level: string
  levelEn?: string | null
  duration: string
  durationEn?: string | null
  price: number
  badge?: string | null
  badgeEn?: string | null
  image: string | null
}

export type Testimonial = {
  id: number
  quote: string
  quoteEn?: string | null
  authorName: string
  role: string | null
  roleEn?: string | null
  createdAt: string
}

export type Commitment = {
  title: string
  description: string
  icon: string
}

export type HomePageData = {
  categories: Category[]
  products: Product[]
  promotion: ActivePromotion | null
  services: Service[]
  trainings: Training[]
  testimonials: Testimonial[]
  commitments: Commitment[]
}
