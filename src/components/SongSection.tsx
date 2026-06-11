import React, { useEffect, useState } from 'react';
import { Partner, Song } from '../types';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Music, Play, RotateCcw, Save, Sparkles, Youtube, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SongSectionProps {
  currentUser: Partner;
  partnerUser: Partner;
}

export default function SongSection({ currentUser, partnerUser }: SongSectionProps) {
  // Songs selections
  const [sumeyraSong, setSumeyraSong] = useState<Song | null>(null);
  const [turgaySong, setTurgaySong] = useState<Song | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form states (Editing current user's song)
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songUrl, setSongUrl] = useState('');

  useEffect(() => {
    // Sync Sümeyra's Song
    const docPathSumeyra = 'songs/Sümeyra';
    const unsubSumeyra = onSnapshot(doc(db, 'songs', 'Sümeyra'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setSumeyraSong({
          id: 'Sümeyra',
          user: 'Sümeyra',
          songTitle: data.songTitle,
          songArtist: data.songArtist,
          songUrl: data.songUrl,
          updatedAt: data.updatedAt
        });
        if (currentUser === 'Sümeyra') {
          setSongTitle(data.songTitle || '');
          setSongArtist(data.songArtist || '');
          setSongUrl(data.songUrl || '');
        }
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, docPathSumeyra);
    });

    // Sync Turgay's Song
    const docPathTurgay = 'songs/Turgay';
    const unsubTurgay = onSnapshot(doc(db, 'songs', 'Turgay'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setTurgaySong({
          id: 'Turgay',
          user: 'Turgay',
          songTitle: data.songTitle,
          songArtist: data.songArtist,
          songUrl: data.songUrl,
          updatedAt: data.updatedAt
        });
        if (currentUser === 'Turgay') {
          setSongTitle(data.songTitle || '');
          setSongArtist(data.songArtist || '');
          setSongUrl(data.songUrl || '');
        }
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, docPathTurgay);
    });

    return () => {
      unsubSumeyra();
      unsubTurgay();
    };
  }, [currentUser]);

  // Dynamic oEmbed metadata fetcher for YouTube & Spotify links
  const fetchSongMetadata = async (url: string) => {
    let title = 'Günün Güzel Şarkısı';
    let artist = 'Müzik Keşfi';

    try {
      const cleanUrl = url.trim();
      if (!cleanUrl) {
        return { title, artist };
      }

      const lowerUrl = cleanUrl.toLowerCase();
      if (lowerUrl.includes('spotify.com')) {
        const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(cleanUrl)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.title) {
            const parts = data.title.split(' by ');
            if (parts.length > 1) {
              title = parts[0];
              artist = parts[1];
            } else {
              title = data.title;
              artist = data.provider_name || 'Spotify';
            }
          }
        }
      } else if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
        const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`);
        if (res.ok) {
          const data = await res.json();
          if (data.title) {
            const parts = data.title.split(' - ');
            if (parts.length > 1) {
              artist = parts[0];
              title = parts.slice(1).join(' - ');
            } else {
              title = data.title;
              artist = data.author_name || 'YouTube';
            }
          }
        }
      } else {
        try {
          const parsed = new URL(cleanUrl);
          title = parsed.pathname.split('/').pop() || 'Harika Bir Şarkı';
          artist = parsed.hostname.replace('www.', '');
        } catch {
          title = 'Paylaşılan Şarkı';
          artist = 'Müzik Bağlantısı';
        }
      }
    } catch (err) {
      console.warn('oEmbed fetch metadata failed: ', err);
      try {
        const parsed = new URL(url);
        title = parsed.pathname.split('/').pop() || 'Harika Bir Şarkı';
        artist = parsed.hostname.replace('www.', '');
      } catch {
        title = 'Paylaşılan Şarkı';
        artist = 'Müzik Bağlantısı';
      }
    }
    return { title, artist };
  };

  const handleSaveSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songUrl.trim()) return;

    try {
      setIsSaving(true);
      
      // Fetch metadata dynamically
      const metadata = await fetchSongMetadata(songUrl);
      
      const docPath = `songs/${currentUser}`;
      await setDoc(doc(db, 'songs', currentUser), {
        user: currentUser,
        songTitle: metadata.title.trim(),
        songArtist: metadata.artist.trim(),
        songUrl: songUrl.trim(),
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      alert('Şarkı kaydedilirken hata oluştu.');
    } finally {
      setIsSaving(false);
    }
  };

  // Check if string contains popular platform indicators
  const isYoutube = (url: string) => url.toLowerCase().includes('youtube.com') || url.toLowerCase().includes('youtu.be');
  const isSpotify = (url: string) => url.toLowerCase().includes('spotify.com');

  return (
    <div className="bg-white rounded-sm border border-[#E5E2D9] p-5 shadow-none space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F9F7F2] border border-[#E5E2D9] flex items-center justify-center text-[#A39171]">
            <Music className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-serif italic text-xl text-[#2D2926]">
              Günün Şarkısı Paneli
            </h2>
            <p className="text-[#2D2926]/60 text-xs font-light">
              Bugün ruhunuza dokunan şarkıları paylaşın
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          id="btn-edit-daily-song"
          className="text-[#2D2926] hover:text-white border border-[#2D2926] hover:bg-[#2D2926] rounded-sm px-3.5 py-2 text-[10px] uppercase tracking-widest font-bold bg-white flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {isEditing ? 'İptal Et' : 'Güncelle'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {isEditing ? (
          /* EDIT SELECT FORM PANEL */
          <motion.form
            key="edit-form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSaveSong}
            className="p-5 rounded-sm bg-[#F9F7F2]/50 border border-[#E5E2D9] space-y-4"
          >
            <h3 className="font-serif italic text-sm text-[#2D2926]">
              {currentUser} olarak Günün Şarkısını Güncelle
            </h3>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold tracking-widest text-[#2D2926]/50 uppercase">
                Spotify veya YouTube Şarkı Bağlantısı (URL)
              </label>
              <input
                type="url"
                id="song-url-input"
                value={songUrl}
                onChange={(e) => setSongUrl(e.target.value)}
                placeholder="https://open.spotify.com/track/... veya YouTube Linki yapıştırın"
                className="w-full px-4 py-2.5 bg-white border border-[#E5E2D9] rounded-sm text-xs focus:outline-none focus:border-[#A39171] transition-all font-mono"
                required
              />
              <p className="text-[10px] text-[#A39171] font-light mt-1">
                * Şarkı ismi ve Sanatçı bilgileri yapıştırdığınız bağlantıdan otomatik olarak çözümlenerek önizleme ekranında gösterilecektir.
              </p>
            </div>

            <button
              type="submit"
              id="song-submit-btn"
              disabled={isSaving || !songUrl.trim()}
              className="w-full py-3 bg-[#2D2926] hover:bg-[#A39171] text-white text-xs font-bold uppercase tracking-widest rounded-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Bağlantı Çözümleniyor & Kaydediliyor...' : 'Günün Şarkısı Olarak Kaydet'}
            </button>
          </motion.form>
        ) : (
          /* DISPLAY PANEL */
          <motion.div
            key="display-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {/* Sümeyra's Choice card */}
            <div className="border border-[#E5E2D9] bg-[#F9F7F2]/30 rounded-sm p-5 flex items-center gap-4 relative overflow-hidden group">
              <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-32 h-32 bg-[#A39171]/5 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
              
              <div className="w-14 h-14 rounded-sm bg-[#A39171] text-white flex items-center justify-center shrink-0">
                <Music className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0 text-left">
                <span className="text-[9px] font-bold text-[#A39171] tracking-widest uppercase block select-none">
                  SÜMEYRA'NIN SEÇİMİ
                </span>
                {sumeyraSong ? (
                  <>
                    <h4 className="font-serif text-lg font-medium tracking-tight text-[#2D2926] truncate mt-1">
                      {sumeyraSong.songTitle}
                    </h4>
                    <p className="text-[#2D2926]/60 text-xs truncate font-light mt-0.5">
                      {sumeyraSong.songArtist}
                    </p>
                    {sumeyraSong.songUrl && (
                      <a
                        href={sumeyraSong.songUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[10px] text-[#A39171] hover:text-[#2D2926] font-semibold mt-2.5 group border-b border-[#A39171]/20 hover:border-[#2D2926] transition-colors"
                      >
                        {isSpotify(sumeyraSong.songUrl) ? 'Spotify\'da Dinle' : isYoutube(sumeyraSong.songUrl) ? 'YouTube\'da İzle' : 'Dinleme Bağlantısı'}
                        <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="text-[#2D2926]/40 text-xs font-light mt-2 italic">
                    Henüz seçim yapmadı...
                  </p>
                )}
              </div>
            </div>

            {/* Turgay's Choice card */}
            <div className="border border-[#E5E2D9] bg-[#F3F1ED]/40 rounded-sm p-5 flex items-center gap-4 relative overflow-hidden group">
              <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-32 h-32 bg-[#2D2926]/5 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
              
              <div className="w-14 h-14 rounded-sm bg-[#2D2926] text-white flex items-center justify-center shrink-0">
                <Play className="w-6 h-6 fill-white/10" />
              </div>

              <div className="flex-1 min-w-0 text-left">
                <span className="text-[9px] font-bold text-[#2D2926] tracking-widest uppercase block select-none">
                  TURGAY'IN SEÇİMİ
                </span>
                {turgaySong ? (
                  <>
                    <h4 className="font-serif text-lg font-medium tracking-tight text-[#2D2926] truncate mt-1">
                      {turgaySong.songTitle}
                    </h4>
                    <p className="text-[#2D2926]/60 text-xs truncate font-light mt-0.5">
                      {turgaySong.songArtist}
                    </p>
                    {turgaySong.songUrl && (
                      <a
                        href={turgaySong.songUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[10px] text-[#2D2926] hover:text-[#A39171] font-semibold mt-2.5 group border-b border-[#2D2926]/20 hover:border-[#A39171] transition-colors"
                      >
                        {isSpotify(turgaySong.songUrl) ? 'Spotify\'da Dinle' : isYoutube(turgaySong.songUrl) ? 'YouTube\'da İzle' : 'Dinleme Bağlantısı'}
                        <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="text-[#2D2926]/40 text-xs font-light mt-2 italic">
                    Henüz seçim yapmadı...
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
