import { lazy, Suspense, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';
import { DeveloperModal } from './components/common/DeveloperModal';
import { HomePage } from './components/home/HomePage';

const SearchExplorePage = lazy(() =>
  import('./components/properties/SearchExplorePage').then((m) => ({ default: m.SearchExplorePage }))
);
const PropertyDetailPage = lazy(() =>
  import('./components/properties/PropertyDetailPage').then((m) => ({ default: m.PropertyDetailPage }))
);
const AgentsDirectoryPage = lazy(() =>
  import('./components/agents/AgentsDirectoryPage').then((m) => ({ default: m.AgentsDirectoryPage }))
);
const DynamicCmsPage = lazy(() =>
  import('./components/cms/DynamicCmsPage').then((m) => ({ default: m.DynamicCmsPage }))
);
const AccountPortal = lazy(() =>
  import('./components/account/AccountPortal').then((m) => ({ default: m.AccountPortal }))
);
const AdminCmsDashboard = lazy(() =>
  import('./components/admin/AdminCmsDashboard').then((m) => ({ default: m.AdminCmsDashboard }))
);

function ViewLoadingFallback() {
  return (
    <div className="min-h-[60vh] pt-32 pb-20 flex items-center justify-center bg-[#F8F5EE]">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#C89D46] border-t-transparent animate-spin mx-auto" />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0D2B22]">
          Loading View...
        </p>
      </div>
    </div>
  );
}

function PlatformShell() {
  const { view } = usePlatform();
  const [developerModalOpen, setDeveloperModalOpen] = useState(false);

  const renderView = () => {
    switch (view.type) {
      case 'home':
        return <HomePage />;
      case 'explore':
        return <SearchExplorePage initialFilters={view.initialFilters} />;
      case 'property':
        return <PropertyDetailPage propertyId={view.propertyId} />;
      case 'agents':
        return <AgentsDirectoryPage />;
      case 'page':
        return <DynamicCmsPage slug={view.slug} />;
      case 'account':
        return <AccountPortal initialTab={view.tab} />;
      case 'admin':
        return <AdminCmsDashboard initialTab={view.tab} />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EE] text-[#1B1E1D]">
      <Navbar onOpenDeveloper={() => setDeveloperModalOpen(true)} />
      <main className="flex-1">
        <Suspense fallback={<ViewLoadingFallback />}>{renderView()}</Suspense>
      </main>
      <Footer onOpenDeveloper={() => setDeveloperModalOpen(true)} />
      <AuthModal />
      <DeveloperModal open={developerModalOpen} onClose={() => setDeveloperModalOpen(false)} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlatformProvider>
          <PlatformShell />
        </PlatformProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
