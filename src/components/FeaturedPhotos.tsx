import { useEffect, useState } from 'react';
import { Photo } from '../types';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Camera, Calendar, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export default function FeaturedPhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [sumeyraFeatured, setSumeyraFeatured] = useState<Photo | null>(null);
  const [turgayFeatured, setTurgayFeatured] = useState<Photo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'photos'), orderBy('createdAt', 'desc'));
    const path = 'photos';

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const photosList: Photo[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        photosList.push({
          id: doc.id,
          uploader: data.uploader,
          album: data.album,
          imageUrl: data.imageUrl,
          description: data.description,
          date: data.date,
          createdAt: data.createdAt
        });
      });
      
      setPhotos(photosList);
      
      // Compute latest featured photo for Sümeyra
      const sPhoto = photosList.find(p => p.uploader === 'Sümeyra') || null;
      setSumeyraFeatured(sPhoto);

      // Compute latest featured photo for Turgay
      const tPhoto = photosList.find(p => p.uploader === 'Turgay') || null;
      setTurgayFeatured(tPhoto);
      
      setIsLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="bg-white rounded-sm border border-[#E5E2D9] p-5 shadow-none space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#F9F7F2] border border-[#E5E2D9] flex items-center justify-center text-[#A39171]">
          <Camera className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h2 className="font-serif italic text-xl text-[#2D2926]">
            Günün Fotoğrafları
          </h2>
          <p className="text-[#2D2926]/60 text-xs font-light">
            Sümeyra ve Turgay'ın albümlere son eklediği anılar dikey sergi şeridinde
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6" id="featured-photos-grid">
        {/* Sümeyra's Latest Photo Card */}
        <div className="flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-[#A39171] tracking-widest uppercase bg-[#F9F7F2] px-2.5 py-1 rounded-sm border border-[#E5E2D9]">
              Sümeyra'nın Son Paylaştığı
            </span>
          </div>

          {sumeyraFeatured ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-sm overflow-hidden border border-[#E5E2D9] flex flex-col h-full hover:border-[#A39171] transition-all duration-300"
            >
              <div className="aspect-video relative overflow-hidden bg-[#F3F1ED] border-b border-[#E5E2D9]">
                <img
                  src={sumeyraFeatured.imageUrl}
                  alt={sumeyraFeatured.description}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <p className="text-[#2D2926] text-sm font-serif italic leading-relaxed text-left">
                  "{sumeyraFeatured.description}"
                </p>
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#A39171] font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#A39171]/70" />
                  {new Date(sumeyraFeatured.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="aspect-video border border-dashed border-[#E5E2D9] rounded-sm bg-[#F9F7F2]/50 flex flex-col items-center justify-center p-6 text-center text-[#2D2926]/50 font-light gap-1">
              <Camera className="w-6 h-6 stroke-[1.2] text-[#A39171]" />
              <p className="text-xs">Sümeyra henüz anı yüklemedi.</p>
            </div>
          )}
        </div>

        {/* Turgay's Latest Photo Card */}
        <div className="flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-[#2D2926] tracking-widest uppercase bg-[#F3F1ED] px-2.5 py-1 rounded-sm border border-[#E5E2D9]">
              Turgay'ın Son Paylaştığı
            </span>
          </div>

          {turgayFeatured ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-sm overflow-hidden border border-[#E5E2D9] flex flex-col h-full hover:border-[#A39171] transition-all duration-300"
            >
              <div className="aspect-video relative overflow-hidden bg-[#F3F1ED] border-b border-[#E5E2D9]">
                <img
                  src={turgayFeatured.imageUrl}
                  alt={turgayFeatured.description}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <p className="text-[#2D2926] text-sm font-serif italic leading-relaxed text-left">
                  "{turgayFeatured.description}"
                </p>
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#A39171] font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#A39171]/70" />
                  {new Date(turgayFeatured.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="aspect-video border border-dashed border-[#E5E2D9] rounded-sm bg-[#F9F7F2]/50 flex flex-col items-center justify-center p-6 text-center text-[#2D2926]/50 font-light gap-1">
              <Camera className="w-6 h-6 stroke-[1.2] text-[#A39171]" />
              <p className="text-xs">Turgay henüz anı yüklemedi.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
