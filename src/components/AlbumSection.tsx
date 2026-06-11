import React, { useEffect, useState, useRef } from 'react';
import { Partner, Photo } from '../types';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Camera, Image as ImageIcon, Calendar, Trash2, Plus, Upload, Link2, Sparkles, X, ChevronRight, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AlbumSectionProps {
  currentUser: Partner;
  partnerUser: Partner;
}

export default function AlbumSection({ currentUser, partnerUser }: AlbumSectionProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState<'together' | 'others'>('together');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [method, setMethod] = useState<'upload' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, []);

  // Compress and downscale uploaded image on-client to store safely in Firestore
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFileError('Lütfen geçerli bir resim dosyası seçin.');
      return;
    }

    setFileError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 640; // High enough clarity, small enough for DB storage
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress carefully as medium-low quality JPEG to stay well under Firestore limits (~20KB)
          const base64 = canvas.toDataURL('image/jpeg', 0.65);
          setImageUrl(base64);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) {
      setFileError('Lütfen bir resim yükleyin veya URL girin.');
      return;
    }

    try {
      setIsSubmitting(true);
      const path = 'photos';
      await addDoc(collection(db, 'photos'), {
        uploader: currentUser,
        album: selectedAlbum,
        imageUrl: imageUrl,
        description: description.trim() || 'Açıklama belirtilmedi',
        date: date || new Date().toISOString().split('T')[0],
        createdAt: serverTimestamp()
      });

      // Clear fields and close
      setImageUrl('');
      setDescription('');
      setDate(new Date().toISOString().split('T')[0]);
      setShowAddModal(false);
    } catch (err) {
      console.error(err);
      alert('Fotoğraf kaydedilirken hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    if (!window.confirm('Bu anıyı kalıcı olarak silmek istediğinize emin misiniz?')) return;
    try {
      const path = `photos/${id}`;
      await deleteDoc(doc(db, 'photos', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `photos/${id}`);
    }
  };

  const filteredPhotos = photos.filter(p => p.album === selectedAlbum);

  return (
    <div className="bg-white rounded-sm border border-[#E5E2D9] p-5 shadow-none space-y-6">
      {/* Upper Navigation & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F9F7F2] border border-[#E5E2D9] flex items-center justify-center text-[#A39171]">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif italic text-xl text-[#2D2926]">
              Fotoğraf Albümlerimiz
            </h2>
            <p className="text-[#2D2926]/60 text-xs font-light">
              Hatırlamaya değer anları ebedileştirin
            </p>
          </div>
        </div>

        {/* Action and Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex bg-[#F3F1ED] p-1 rounded-sm border border-[#E5E2D9] text-xs font-semibold text-[#2D2926]">
            <button
              onClick={() => setSelectedAlbum('together')}
              className={`px-4 py-2 rounded-sm transition-all cursor-pointer flex items-center gap-1.5 ${selectedAlbum === 'together' ? 'bg-[#2D2926] text-white shadow-none' : 'text-[#2D2926]/70 hover:text-[#2D2926]'}`}
            >
              <Heart className={`w-3.5 h-3.5 ${selectedAlbum === 'together' ? 'fill-white text-white' : ''}`} />
              Beraber Anılarımız
            </button>
            <button
              onClick={() => setSelectedAlbum('others')}
              className={`px-4 py-2 rounded-sm transition-all cursor-pointer flex items-center gap-1.5 ${selectedAlbum === 'others' ? 'bg-[#2D2926] text-white shadow-none' : 'text-[#2D2926]/70 hover:text-[#2D2926]'}`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Diğer Fotoğraflar
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            id="btn-add-memory"
            className="py-2.5 px-4 bg-[#2D2926] hover:bg-[#A39171] text-white rounded-sm text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span className="hidden sm:inline">Anı Ekle</span>
          </button>
        </div>
      </div>

      {/* Album Grid Display */}
      <AnimatePresence mode="popLayout">
        {filteredPhotos.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-20 bg-[#F9F7F2]/50 border border-dashed border-[#E5E2D9] rounded-sm text-[#2D2926]/40 font-light flex flex-col items-center justify-center gap-2"
          >
            <ImageIcon className="w-8 h-8 text-[#A39171]/50 stroke-[1.5]" />
            <p className="text-sm">Bu albümde henüz hiçbir anı bulunmuyor.</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="text-[#2D2926]/70 text-xs font-semibold border-b border-[#2D2926]/20 hover:text-[#2D2926] mt-1 cursor-pointer"
            >
              İlk Fotoğrafı Ekleyin
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6"
            id="photos-grid-feed"
          >
            {filteredPhotos.map((photo) => {
              const belongsToMe = photo.uploader === currentUser;
              const senderIsSumeyra = photo.uploader === 'Sümeyra';
              return (
                <motion.div
                  key={photo.id}
                  layoutId={photo.id}
                  className="bg-white rounded-sm overflow-hidden border border-[#E5E2D9] shadow-none flex flex-col h-full hover:border-[#A39171] transition-all"
                >
                  {/* Photo Wrapper */}
                  <div className="relative aspect-video w-full overflow-hidden bg-[#F3F1ED] flex items-center justify-center border-b border-[#E5E2D9]">
                    <img
                      src={photo.imageUrl}
                      alt={photo.description}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 duration-500 ease-out transition-transform"
                    />
                    {/* Badge */}
                    <div className="absolute top-3 left-3 flex gap-1 items-center">
                      <span className={`text-[9px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-sm shadow-none ${
                        senderIsSumeyra 
                          ? 'bg-[#A39171] text-white' 
                          : 'bg-[#2D2926] text-white'
                      }`}>
                        {photo.uploader}
                      </span>
                    </div>
 
                    {/* Delete overlay */}
                    {belongsToMe && (
                      <button
                        onClick={() => handleDeletePhoto(photo.id)}
                        className="absolute top-3 right-3 p-1.5 rounded-sm bg-black/60 hover:bg-red-600 text-white cursor-pointer transition-opacity duration-200"
                        title="Anıyı Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
 
                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <p className="text-[#2D2926] text-sm font-serif italic text-left leading-relaxed">
                      "{photo.description}"
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-[#A39171] font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-[#A39171]/70" />
                      {new Date(photo.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* elegant add photo modal popup */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#2D2926]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-sm w-full max-w-lg p-6 border border-[#E5E2D9] shadow-none relative"
            id="add-memory-modal"
          >
            <button
              onClick={() => {
                setShowAddModal(false);
                setImageUrl('');
                setFileError('');
              }}
              className="absolute top-4 right-4 p-1.5 hover:bg-[#F3F1ED] rounded-sm text-[#2D2926]/40 hover:text-[#2D2926] transition-all cursor-pointer border border-transparent hover:border-[#E5E2D9]"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif italic text-xl text-[#2D2926] mb-2">
              Yeni Anı Kaydet
            </h3>
            <p className="text-xs text-[#2D2926]/60 font-light mb-6">
              Albüm: <strong className="font-semibold text-[#A39171]">{selectedAlbum === 'together' ? 'Beraber Anılarımız' : 'Diğer Fotoğraflar'}</strong>
            </p>

            <form onSubmit={handleAddPhoto} className="space-y-5">
              {/* Image Input Selection Method switcher */}
              <div className="space-y-2">
                <span className="block text-[9px] font-bold tracking-widest text-[#A39171] uppercase">
                  Resim Seçim Yöntemi
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3F1ED] rounded-sm text-xs font-semibold border border-[#E5E2D9]/80 text-[#2D2926]">
                  <button
                    type="button"
                    onClick={() => { setMethod('upload'); setImageUrl(''); setFileError(''); }}
                    className={`py-2 rounded-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${method === 'upload' ? 'bg-[#2D2926] text-white' : 'text-[#2D2926]/60 hover:text-[#2D2926]'}`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Bilgisayardan Yükle
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMethod('url'); setImageUrl(''); setFileError(''); }}
                    className={`py-2 rounded-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${method === 'url' ? 'bg-[#2D2926] text-white' : 'text-[#2D2926]/60 hover:text-[#2D2926]'}`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Web Bağlantısı (URL)
                  </button>
                </div>
              </div>

              {/* Input targets */}
              {method === 'upload' ? (
                <div className="space-y-2">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#E5E2D9] bg-[#FAF9F6]/50 rounded-sm hover:border-[#A39171] hover:bg-[#F9F7F2]/50 p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group relative overflow-hidden h-[160px]"
                  >
                    {imageUrl ? (
                      <div className="absolute inset-0">
                        <img 
                          src={imageUrl} 
                          alt="Önizleme" 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute inset-0 bg-[#2D2926]/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-white text-xs font-bold uppercase tracking-widest">DEĞİŞTİRMEK İÇİN TIKLA</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 bg-[#F3F1ED] text-[#A39171] border border-[#E5E2D9] rounded-full flex items-center justify-center group-hover:scale-105 transition-all">
                          <Upload className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-semibold text-[#2D2926] block">Bir fotoğraf seçin</span>
                        <span className="text-[10px] text-[#2D2926]/50 font-light block">PNG, JPG formatlarında</span>
                      </>
                    )}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-[9px] font-bold tracking-widest text-[#A39171] uppercase">
                    Resim Bağlantı Adresi (URL)
                  </label>
                  <input
                    type="url"
                    id="photo-url-input"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... gibi bir görsel bağlantısı yapıştırın"
                    className="w-full px-4 py-3 rounded-sm border border-[#E5E2D9] bg-[#FAF9F6]/50 text-xs focus:outline-none focus:border-[#A39171] focus:bg-white transition-all text-[#2D2926] placeholder-[#2D2926]/30 font-serif italic"
                  />
                  {imageUrl && (
                    <div className="mt-2 text-center border border-[#E5E2D9] rounded-sm overflow-hidden bg-[#FAF9F6] h-[100px] flex items-center justify-center aspect-video mx-auto">
                      <img 
                        src={imageUrl} 
                        alt="Önizleme" 
                        onError={() => setFileError('Görsel bağlantısı yüklenemedi. Lütfen geçerli bir resim linki girin.')}
                        onLoad={() => setFileError('')}
                        className="h-full object-contain" 
                      />
                    </div>
                  )}
                </div>
              )}

              {fileError && (
                <p className="text-red-600 text-xs font-semibold text-left">{fileError}</p>
              )}

              {/* Description Input */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold tracking-widest text-[#A39171] uppercase flex items-center gap-1">
                  Anının Hikayesi / Açıklama
                </label>
                <input
                  type="text"
                  id="photo-desc-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Yerin / anının hissini anlatan küçük bir söz yazın..."
                  className="w-full px-4 py-3 rounded-sm border border-[#E5E2D9] bg-[#FAF9F6]/50 text-sm focus:outline-none focus:border-[#A39171] focus:bg-white transition-all text-[#2D2926] placeholder-[#2D2926]/35 font-serif italic"
                  maxLength={120}
                  required
                />
              </div>

              {/* Date Input */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold tracking-widest text-[#A39171] uppercase flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#A39171]" /> Çekildiğimiz Gün/Tarih
                </label>
                <input
                  type="date"
                  id="photo-date-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-sm border border-[#E5E2D9] bg-[#FAF9F6]/50 text-sm focus:outline-none focus:border-[#A39171] focus:bg-white transition-all text-[#2D2926]"
                  required
                />
              </div>

              <button
                type="submit"
                id="photo-submit-btn"
                disabled={isSubmitting || !imageUrl || !description}
                className="w-full py-4 bg-[#2D2926] hover:bg-[#A39171] text-white font-bold uppercase tracking-widest rounded-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>KAYDEDİLİYOR...</span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-white" />
                    Anıyı Ebedileştir
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
