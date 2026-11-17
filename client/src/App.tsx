import { useState, useEffect } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { VideoAnalysisPage } from './pages/VideoAnalysisPage';
import { WebcamAnalysisPage } from './pages/WebcamAnalysisPage';
import { GradCamPage } from './pages/GradCamPage';
import { ModelComparisonPage } from './pages/ModelComparisonPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { AboutPage } from './pages/AboutPage';
import { SystemHealthPage } from './pages/SystemHealthPage';
import { ServiceHealth } from './types';
import { checkSystemHealth } from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [health, setHealth] = useState<ServiceHealth | null>(null);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const data = await checkSystemHealth();
        setHealth(data);
      } catch (err) {
        // Backend not yet reachable or starting up
        setHealth(null);
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'landing':
        return <LandingPage onNavigate={setActiveTab} />;
      case 'dashboard':
        return <DashboardPage onNavigate={setActiveTab} health={health} />;
      case 'image-analysis':
        return <ImageAnalysisPage />;
      case 'video-analysis':
        return <VideoAnalysisPage />;
      case 'webcam-analysis':
        return <WebcamAnalysisPage />;
      case 'gradcam':
        return <GradCamPage />;
      case 'model-comparison':
        return <ModelComparisonPage />;
      case 'scan-history':
        return <ScanHistoryPage />;
      case 'about':
        return <AboutPage />;
      case 'system-health':
        return <SystemHealthPage />;
      default:
        return <LandingPage onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans">
      <Navbar health={health} activeTab={activeTab} />
      <div className="flex flex-1">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default App;

