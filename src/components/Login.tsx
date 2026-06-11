import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Lock, UserCheck } from 'lucide-react';
import { auth } from '../firebase';
import { signInAnonymously } from 'firebase/auth';
import { Partner } from '../types';

interface LoginProps {
  onLoginSuccess: (partner: Partner) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const [passcode, setPasscode] = useState('');
  const [errorOnSubmit, setErrorOnSubmit] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) return;
    
    if (passcode !== '010226') {
      setErrorOnSubmit('Girdiğiniz şifre hatalı, lütfen gününüzü kontrol edin.');
      return;
    }

    try {
      setIsAuthenticating(true);
      setErrorOnSubmit('');
      // Authenticate anonymously onto Firebase to access secured documents safely
      await signInAnonymously(auth);
      
      // Store in session/localStorage
      localStorage.setItem('selected_partner', selectedPartner);
      onLoginSuccess(selectedPartner);
    } catch (err: any) {
      console.error('Firebase Auth Error:', err);
      let userMessage = 'Firebase sunucusuna bağlanırken hata oluştu. Lütfen bağlantınızı kontrol edin.';
      
      if (err && typeof err === 'object') {
        const code = err.code || '';
        const message = err.message || '';
        
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          userMessage = 'Firebase projenizde "Anonim Giriş" (Anonymous Auth) kapalı! Lütfen Firebase Console\'a giderek Build > Authentication > Sign-in method altından "Anonymous" (Anonim) sağlayıcısını etkinleştirin.';
        } else if (code === 'auth/network-request-failed') {
          userMessage = 'İnternet bağlantı hatası oluştu. Lütfen internetinizi ve Firebase yapılandırma bilgilerinizi kontrol edin.';
        } else {
          userMessage = `Firebase Bağlantı Hatası (${code}): ${message}`;
        }
      }
      
      setErrorOnSubmit(userMessage);
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] p-6 font-sans text-[#2D2926]">
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-sm bg-white rounded-sm border border-[#E5E2D9] p-8 shadow-none"
        id="login-card"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-[#F9F7F2] border border-[#E5E2D9] rounded-full flex items-center justify-center mb-4 text-[#A39171]">
            <Heart className="w-6 h-6 fill-[#A39171]/10" />
          </div>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-[#2D2926] text-center">
            Sümeyra & Turgay
          </h1>
          <p className="text-[#2D2926]/60 text-xs mt-2 font-light tracking-wide text-center">
            Size özel, minimal ortak çift alanına hoş geldiniz
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User selector */}
          <div className="space-y-3">
            <span className="block text-[10px] font-bold tracking-widest text-[#2D2926]/50 uppercase">
              Lütfen Giriş Yapın
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="btn-sumeyra"
                onClick={() => {
                  setSelectedPartner('Sümeyra');
                  setErrorOnSubmit('');
                }}
                className={`py-4 px-4 rounded-sm font-serif text-base tracking-wide border transition-all duration-300 flex flex-col items-center justify-center gap-2 cursor-pointer ${
                  selectedPartner === 'Sümeyra'
                    ? 'border-[#A39171] bg-[#F9F7F2] text-[#2D2926] font-medium'
                    : 'border-[#E5E2D9] hover:border-[#A39171] text-[#2D2926]/75 bg-white'
                }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full transition-all ${selectedPartner === 'Sümeyra' ? 'bg-[#A39171]' : 'bg-stone-300'}`} />
                Sümeyra
              </button>
              
              <button
                type="button"
                id="btn-turgay"
                onClick={() => {
                  setSelectedPartner('Turgay');
                  setErrorOnSubmit('');
                }}
                className={`py-4 px-4 rounded-sm font-serif text-base tracking-wide border transition-all duration-300 flex flex-col items-center justify-center gap-2 cursor-pointer ${
                  selectedPartner === 'Turgay'
                    ? 'border-[#2D2926] bg-[#F3F1ED] text-[#2D2926] font-medium'
                    : 'border-[#E5E2D9] hover:border-[#2D2926] text-[#2D2926]/75 bg-white'
                }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full transition-all ${selectedPartner === 'Turgay' ? 'bg-[#2D2926]' : 'bg-stone-300'}`} />
                Turgay
              </button>
            </div>
          </div>

          {/* Passcode field */}
          {selectedPartner && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.3 }}
              className="space-y-2 overflow-hidden"
            >
              <label className="text-[10px] font-bold tracking-widest text-[#2D2926]/50 uppercase flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Şifre (Özel Tarih)
              </label>
              <div className="relative">
                <input
                  type="password"
                  id="passcode-input"
                  placeholder="GGAAaa şeklinde girin"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full pl-4 pr-12 py-3.5 rounded-sm border border-[#E5E2D9] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#A39171] transition-all font-mono tracking-widest text-center text-base text-[#2D2926]"
                  maxLength={6}
                />
                <div className="absolute inset-y-0 right-4 flex items-center text-[#2D2926]/40 pointer-events-none text-xs font-mono">
                  {passcode.length}/6
                </div>
              </div>
            </motion.div>
          )}

          {errorOnSubmit && (
            <p className="text-red-500 text-xs text-center font-medium mt-2">
              {errorOnSubmit}
            </p>
          )}

          <button
            type="submit"
            id="login-submit-btn"
            disabled={!selectedPartner || passcode.length < 6 || isAuthenticating}
            className={`w-full py-4 rounded-sm font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${
              selectedPartner && passcode.length === 6 && !isAuthenticating
                ? 'bg-[#2D2926] hover:bg-[#A39171] text-white cursor-pointer'
                : 'bg-[#F3F1ED] border border-[#E5E2D9] text-[#2D2926]/35 cursor-not-allowed'
            }`}
          >
            {isAuthenticating ? (
              <span className="animate-pulse">Bağlanılıyor...</span>
            ) : (
              <>
                <UserCheck className="w-4 h-4" />
                Oturum Aç
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
