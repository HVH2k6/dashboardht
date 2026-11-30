import { Routes, Route } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout'
import DashboardOverview from './pages/Dashboard'
import MyDashboardPage from './pages/MyDashboard'
import Login from './pages/LoginPage'
import LanguageList from './pages/Language'
import LanguageCreatePage from './pages/Language/CreatePage'
import LanguageEditPage from './pages/Language/EditPage'
import TypeList from './pages/Type'
import TypeCreatePage from './pages/Type/CreatePage'
import TypeEditPage from './pages/Type/EditPage'
import CategoryList from './pages/Category'
import CategoryCreatePage from './pages/Category/CreatePage'
import CategoryEditPage from './pages/Category/EditPage'
import AttractionList from './pages/Attraction'
import AttractionCreatePage from './pages/Attraction/CreatePage'
import AttractionEditPage from './pages/Attraction/EditPage'
import UnitList from './pages/Unit'
import UnitCreatePage from './pages/Unit/CreatePage'
import UnitEditPage from './pages/Unit/EditPage'
import SellerApplicationList from './pages/SellerApplication'
import MyShopPage from './pages/MyShop'
import MyProductsPage from './pages/MyProducts'
import SellerReviewPage from './pages/SellerReview'
import LocalSpecialtyList from './pages/LocalSpecialty'
import LocalSpecialtyCreatePage from './pages/LocalSpecialty/CreatePage'
import LocalSpecialtyEditPage from './pages/LocalSpecialty/EditPage'
import CulturalArtList from './pages/CulturalArt'
import CulturalArtCreatePage from './pages/CulturalArt/CreatePage'
import CulturalArtEditPage from './pages/CulturalArt/EditPage'
import AdminReviewPage from './pages/Review'
import UserPage from './pages/User'
import BlogPage from './pages/Blog'
import AdminShopPage from './pages/AdminShop'
import AdminProductPage from './pages/AdminProduct'
import EventList from './pages/Event'
import EventCreatePage from './pages/Event/CreatePage'
import EventEditPage from './pages/Event/EditPage'
import ExhibitList from './pages/Exhibit'
import ExhibitItemPage from './pages/Exhibit/ItemPage'
import AlertList from './pages/Alert'
import ReportList from './pages/Report'
import ServiceProviderList from './pages/Service'
import GuideList from './pages/Guide'
import BookingManagementPage from './pages/Booking'
import PartnerReviewPage from './pages/PartnerReview'
import CommunityModerationPage from './pages/Community/Moderation'
import CommunityUsersPage from './pages/Community/Users'
import CommunityRewardsPage from './pages/Community/Rewards'
import CommunitySettingsPage from './pages/Community/Settings'

import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AdminLayout />}>
        <Route path="/" element={<DashboardOverview />} />
        <Route path="/my-dashboard" element={<MyDashboardPage />} />
        <Route path="/users" element={<UserPage />} />
        <Route path="/seller-applications" element={<SellerApplicationList />} />

        {/* Seller Routes */}
        <Route path="/my-shop" element={<MyShopPage />} />
        <Route path="/my-products" element={<MyProductsPage />} />
        <Route path="/my-reviews" element={<SellerReviewPage />} />

        {/* Languages */}
        <Route path="/languages" element={<LanguageList />} />
        <Route path="/languages/create" element={<LanguageCreatePage />} />
        <Route path="/languages/edit/:code" element={<LanguageEditPage />} />

        {/* Types */}
        <Route path="/types" element={<TypeList />} />
        <Route path="/types/create" element={<TypeCreatePage />} />
        <Route path="/types/edit/:id" element={<TypeEditPage />} />

        {/* Categories */}
        <Route path="/categories" element={<CategoryList />} />
        <Route path="/categories/create" element={<CategoryCreatePage />} />
        <Route path="/categories/edit/:id" element={<CategoryEditPage />} />

        {/* Attractions */}
        <Route path="/attractions" element={<AttractionList />} />
        <Route path="/attractions/create" element={<AttractionCreatePage />} />
        <Route path="/attractions/edit/:id" element={<AttractionEditPage />} />

        {/* Phase 5: Lễ hội */}
        <Route path="/events" element={<EventList />} />
        <Route path="/events/create" element={<EventCreatePage />} />
        <Route path="/events/edit/:id" element={<EventEditPage />} />

        {/* Phase 5: Không gian trưng bày & Hiện vật (Vbee TTS) */}
        <Route path="/exhibits" element={<ExhibitList />} />
        <Route path="/exhibits/:spaceId/items" element={<ExhibitItemPage />} />

        {/* Units */}
        <Route path="/units" element={<UnitList />} />
        <Route path="/units/create" element={<UnitCreatePage />} />
        <Route path="/units/edit/:id" element={<UnitEditPage />} />
        {/* Local Specialty */}
        <Route path="/local-specialties" element={<LocalSpecialtyList />} />
        <Route path="/local-specialties/create" element={<LocalSpecialtyCreatePage />} />
        <Route path="/local-specialties/edit/:id" element={<LocalSpecialtyEditPage />} />

        {/* Cultural Art */}
        <Route path="/cultural-arts" element={<CulturalArtList />} />
        <Route path="/cultural-arts/create" element={<CulturalArtCreatePage />} />
        <Route path="/cultural-arts/edit/:id" element={<CulturalArtEditPage />} />

        {/* Reviews */}
        <Route path="/reviews" element={<AdminReviewPage />} />

        {/* Phase 3: Báo cáo vi phạm */}
        <Route path="/reports" element={<ReportList />} />

        {/* Phase 3: Cảnh báo toàn trang */}
        <Route path="/alerts" element={<AlertList />} />

        {/* Phase 7: Dịch vụ, Hướng dẫn viên & Đặt chỗ */}
        <Route path="/services" element={<ServiceProviderList />} />
        <Route path="/guides" element={<GuideList />} />
        <Route path="/bookings" element={<BookingManagementPage />} />
        <Route path="/partner-reviews" element={<PartnerReviewPage />} />

        {/* Phase 9: Cộng đồng */}
        <Route path="/community" element={<CommunityModerationPage />} />
        <Route path="/community/users" element={<CommunityUsersPage />} />
        <Route path="/community/rewards" element={<CommunityRewardsPage />} />
        <Route path="/community/settings" element={<CommunitySettingsPage />} />

        {/* Blogs */}
        <Route path="/blogs" element={<BlogPage />} />
        
        {/* Admin Manage Shops and Products */}
        <Route path="/admin/shops" element={<AdminShopPage />} />
        <Route path="/admin/products" element={<AdminProductPage />} />

      </Route>
    </Routes>
  )
}

export default App
