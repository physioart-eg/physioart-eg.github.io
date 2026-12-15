import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { Loading } from './components/ui';
import Home from './pages/Home';
import Analyze from './pages/Analyze';
import Report from './pages/Report';
import { ServicesPage, ServiceDetail } from './pages/Services';
import Booking from './pages/Booking';
import { FaqPage, ArticlesPage, ArticlePage, PrivacyPage, TermsPage, DisclaimerPage, MyDataPage, NotFound } from './pages/Misc';

const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<Loading />}><AdminApp /></Suspense>} />
      <Route path="*" element={
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/report" element={<Report />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetail />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:id" element={<ArticlePage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/my-data" element={<MyDataPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      } />
    </Routes>
  );
}
