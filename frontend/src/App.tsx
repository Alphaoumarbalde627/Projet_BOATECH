import { Outlet, Route, Routes } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout'
import AuthLayout from './layouts/AuthLayout'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminCategoriesPage from './pages/AdminCategoriesPage'
import AdminServicesPage from './pages/AdminServicesPage'
import AdminTrainingsPage from './pages/AdminTrainingsPage'
import AdminTrainingRegistrationsPage from './pages/AdminTrainingRegistrationsPage'
import AdminPromotionsPage from './pages/AdminPromotionsPage'
import AdminTestimonialsPage from './pages/AdminTestimonialsPage'
import AdminProductsPage from './pages/AdminProductsPage'
import AdminStockPage from './pages/AdminStockPage'
import StorefrontCategoriesPage from './pages/StorefrontCategoriesPage'
import HomePage from './pages/HomePage'
import StorefrontLayout from './components/StorefrontLayout'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'
import StorefrontProductDetailPage from './pages/StorefrontProductDetailPage'
import StorefrontProductsPage from './pages/StorefrontProductsPage'
import StorefrontCartPage from './pages/StorefrontCartPage'
import StorefrontTrainingsPage from './pages/StorefrontTrainingsPage'
import StorefrontTrainingDetailPage from './pages/StorefrontTrainingDetailPage'
import StorefrontServiceDetailPage from './pages/StorefrontServiceDetailPage'
import AdminOrdersPage from './pages/AdminOrdersPage'
import AdminOrderDetailPage from './pages/AdminOrderDetailPage'
import AdminSettingsPage from './pages/AdminSettingsPage'
import CartProvider from './contexts/CartProvider'
import { LanguageProvider } from './contexts/LanguageProvider'

function CustomerLanguageLayout() {
  return (
    <LanguageProvider>
      <Outlet />
    </LanguageProvider>
  )
}

function App() {
  return (
    <CartProvider>
      <Routes>
        <Route element={<CustomerLanguageLayout />}>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/categories" element={<StorefrontCategoriesPage />} />
            <Route path="/boutique" element={<StorefrontProductsPage />} />
            <Route path="/produits/:id" element={<StorefrontProductDetailPage />} />
            <Route path="/panier" element={<StorefrontCartPage />} />
            <Route path="/formations" element={<StorefrontTrainingsPage />} />
            <Route path="/formations/:id" element={<StorefrontTrainingDetailPage />} />
            <Route path="/services/:id" element={<StorefrontServiceDetailPage />} />
          </Route>
          <Route element={<AuthLayout />}>
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/services" element={<AdminServicesPage />} />
          <Route path="/admin/trainings" element={<AdminTrainingsPage />} />
          <Route path="/admin/training-registrations" element={<AdminTrainingRegistrationsPage />} />
          <Route path="/admin/promotions" element={<AdminPromotionsPage />} />
          <Route path="/admin/testimonials" element={<AdminTestimonialsPage />} />
          <Route path="/admin/stock" element={<AdminStockPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
      </Routes>
    </CartProvider>
  )
}

export default App
