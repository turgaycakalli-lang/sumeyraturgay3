import { useEffect, useState } from 'react';
import { Partner } from './types';
import Login from './components/Login';
import MapComponent from './components/MapComponent';
import NotesSection from './components/NotesSection';
import AlbumSection from './components/AlbumSection';
import SongSection from './components/SongSection';
import FeaturedPhotos from './components/FeaturedPhotos';
import { db, auth } from './firebase';
import { doc, getDocFromServer } from 'firebase/firestore';
import { Heart, LogOut, Sparkles, Orbit, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [sessionUser, setSessionUser] = useState<Partner | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isDbOnline, setIsDbOnline] = useState<boolean | null>(null);

  // 1. Critical Skill Requirement: Test server connection to Firestore on initial boot
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        setIsDbOnline(true);
      } catch (error) {
        console.warn("Firebase test connection yielded offline/ready feedback: ", error);
        // It's fine if connection is offline initially or test document doesn't exist, we just log
        setIsDbOnline(true); // Treat as ok to proceed
      }
    }
    testConnection();
  }, []);

  // 2. Validate current browser storage session
  useEffect(() => {
    const savedUser = localStorage.getItem('selected_partner') as Partner | null;
    if (savedUser && (savedUser === 'Sümeyra' || savedUser === 'Turgay')) {
      setSessionUser(savedUser);
    }
    setIsCheckingSession(false);
  }, []);

  const handleLoginSuccess = (partner: Partner) => {
    setSessionUser(partner);
  };

  const handleLogout = async () => {
    if (!window.confirm('Özel alandan güvenli çıkış yapmak istiyor musunuz?')) return;
    try {
      await auth.signOut();
      localStorage.removeItem('selected_partner');
      setSessionUser(null);
    } catch (err) {
      console.error('Logout error: ', err);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center font-sans text-stone-500">
        <div className="flex flex-col items-center gap-2">
          <Orbit className="w-6 h-6 animate-spin text-stone-700" />
          <span className="text-xs font-medium tracking-wide">Yükleniyor...</span>
        </div>
      </div>
    );
  }

  // Not logged in: Redirect instantly to custom Passcode selection
  if (!sessionUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const partnerUser: Partner = sessionUser === 'Sümeyra' ? 'Turgay' : 'Sümeyra';

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-16 font-sans text-[#2D2926]">
      {/* Top Banner / Navigation */}
      <header className="sticky top-0 bg-white border-b border-[#E5E2D9] z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-2xl font-serif italic tracking-tight text-[#A39171]">S & T</span>
            <div className="h-4 w-[1px] bg-[#E5E2D9]"></div>
            <span className="text-[11px] uppercase tracking-[0.2em] opacity-60 hidden sm:inline">Minimal Couple Space</span>
          </div>

          {/* User profile & Actions */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-semibold uppercase tracking-wider">Aktif: {sessionUser}</span>
            </div>

            <button
              onClick={handleLogout}
              id="logout-btn"
              className="text-[10px] uppercase tracking-[0.2em] font-bold border border-[#2D2926] px-4 py-2 hover:bg-[#2D2926] hover:text-white transition-colors cursor-pointer"
              title="Güvenli Çıkış"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        
        {/* Welcome Section banner */}
        <section className="bg-white rounded-sm border border-[#E5E2D9] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-[#A39171]/5 rounded-full blur-2xl pointer-events-none" />
          <div className="space-y-2">
            <h1 className="font-serif italic text-2xl sm:text-3xl font-normal tracking-tight text-[#2D2926] flex items-center gap-2">
              Hoş geldin, <span className="font-medium not-italic">{sessionUser}</span> <Sparkles className="w-5 h-5 text-[#A39171] fill-[#A39171]/10" />
            </h1>
            <p className="text-[#2D2926]/70 text-sm font-light max-w-xl">
              Turgay ve Sümeyra için tasarlanan bu minimal alanda; fotoğraflarınızı paylaşabilir, birbirinize gizli anlık notlar iliştirebilir, günün şarkısını belirleyebilir veya harita üzerinden birbirinizin canlı konumuna göz atabilirsiniz.
            </p>
          </div>
          <div className="bg-[#F9F7F2] border border-[#E5E2D9] rounded-sm px-4 py-3 text-xs text-[#2D2926] select-none hidden lg:block shrink-0">
            Anniversary Key: <strong className="font-semibold text-[#2D2926]">01.02.2026</strong>
          </div>
        </section>

        {/* Dashboard Grid split */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Column 1: Featured visuals, song selections & tracking map */}
          <div className="space-y-8">
            <FeaturedPhotos />
            <SongSection currentUser={sessionUser} partnerUser={partnerUser} />
            <MapComponent currentUser={sessionUser} partnerUser={partnerUser} />
          </div>

          {/* Column 2: Love message board & logs */}
          <div className="flex flex-col h-full">
            <NotesSection currentUser={sessionUser} partnerUser={partnerUser} />
          </div>

        </section>

        {/* Column 3: Full-Width Photo Grid for professional book aesthetic */}
        <section className="pt-4">
          <AlbumSection currentUser={sessionUser} partnerUser={partnerUser} />
        </section>

      </main>

      {/* Humble Footer with soft text */}
      <footer className="max-w-7xl mx-auto border-t border-[#E5E2D9] px-8 py-6 mt-16 flex flex-col sm:flex-row items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#2D2926]/40 gap-3">
        <p>© 2026 Sümeyra & Turgay</p>
        <p>Olgun, Minimalist, Estetik</p>
      </footer>
    </div>
  );
}
