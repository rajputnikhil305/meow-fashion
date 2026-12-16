import Navbar from '../navbar/Navbar';
import Footer from '../footer/Footer';
import FloatingUtilities from './FloatingUtilities';
import PwaInstallPrompt from './PwaInstallPrompt';

export default function StoreLayout({ children }) {
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-cream text-charcoal">
      <Navbar />
      <main className="w-full flex-1">{children}</main>
      <Footer />
      <FloatingUtilities />
      <PwaInstallPrompt />
    </div>
  );
}
