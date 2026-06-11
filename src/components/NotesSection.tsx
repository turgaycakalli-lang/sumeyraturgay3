import React, { useEffect, useState } from 'react';
import { Partner, Note } from '../types';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Send, Trash2, Heart, MessageSquare, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NotesSectionProps {
  currentUser: Partner;
  partnerUser: Partner;
}

export default function NotesSection({ currentUser, partnerUser }: NotesSectionProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'from-me' | 'from-partner'>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const notesQuery = query(collection(db, 'notes'), orderBy('createdAt', 'desc'));
    const path = 'notes';

    const unsubscribe = onSnapshot(notesQuery, (snapshot) => {
      const notesList: Note[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        notesList.push({
          id: doc.id,
          sender: data.sender,
          recipient: data.recipient,
          content: data.content,
          createdAt: data.createdAt
        });
      });
      setNotes(notesList);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, []);

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      setIsSubmitting(true);
      const path = 'notes';
      await addDoc(collection(db, 'notes'), {
        sender: currentUser,
        recipient: partnerUser,
        content: newNote.trim(),
        createdAt: serverTimestamp()
      });
      setNewNote('');
    } catch (error) {
      console.error(error);
      alert('Not gönderilirken bir sorun oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Bu notu silmek istediğinize emin misiniz?')) return;

    try {
      const path = `notes/${id}`;
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
    }
  };

  // Filter calculations
  const filteredNotes = notes.filter((note) => {
    if (activeTab === 'from-me') return note.sender === currentUser;
    if (activeTab === 'from-partner') return note.sender === partnerUser;
    return true; // all
  });

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Şimdi';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-white rounded-sm border border-[#E5E2D9] p-5 shadow-none space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F9F7F2] border border-[#E5E2D9] flex items-center justify-center text-[#A39171]">
            <MessageSquare className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-serif italic text-xl text-[#2D2926]">
              Not Bırakma Köşesi
            </h2>
            <p className="text-[#2D2926]/60 text-xs font-light">
              Birbirinize anlık, samimi ve kalıcı notlar bırakın
            </p>
          </div>
        </div>
        
        {/* Custom tabs */}
        <div className="flex bg-[#F3F1ED] p-1 rounded-sm border border-[#E5E2D9] text-xs font-semibold text-[#2D2926]">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-sm transition-all cursor-pointer ${activeTab === 'all' ? 'bg-[#2D2926] text-white shadow-none' : 'hover:text-[#A39171]'}`}
          >
            Hepsi
          </button>
          <button
            onClick={() => setActiveTab('from-me')}
            className={`px-3 py-1.5 rounded-sm transition-all cursor-pointer ${activeTab === 'from-me' ? 'bg-[#2D2926] text-white shadow-none' : 'hover:text-[#A39171]'}`}
          >
            Benimkiler
          </button>
          <button
            onClick={() => setActiveTab('from-partner')}
            className={`px-3 py-1.5 rounded-sm transition-all cursor-pointer ${activeTab === 'from-partner' ? 'bg-[#2D2926] text-white shadow-none' : 'hover:text-[#A39171]'}`}
          >
            Onunkiler
          </button>
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSendNote} className="relative">
        <textarea
          id="note-textarea"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder={`${partnerUser} için bir şeyler yaz...`}
          className="w-full h-24 p-4 pr-14 rounded-sm border border-[#E5E2D9] focus:outline-none focus:border-[#A39171] bg-white text-[#2D2926] text-sm placeholder-[#2D2926]/40 resize-none transition-all duration-300 font-serif italic"
          maxLength={400}
        />
        <button
          type="submit"
          id="note-submit-btn"
          disabled={isSubmitting || !newNote.trim()}
          className={`absolute bottom-4 right-4 p-2.5 rounded-sm text-white transition-all duration-300 ${
            newNote.trim() && !isSubmitting
              ? 'bg-[#2D2926] hover:bg-[#A39171] cursor-pointer'
              : 'bg-[#F3F1ED] border border-[#E5E2D9] text-[#2D2926]/25 cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Notes Grid Feed */}
      <div className="max-h-[380px] overflow-y-auto pr-1 space-y-4" id="notes-list-feed">
        <AnimatePresence initial={false}>
          {filteredNotes.length === 0 ? (
            <div className="text-center py-10 text-[#2D2926]/40 font-light flex flex-col items-center justify-center gap-1.5">
              <Sparkles className="w-5 h-5 text-[#A39171] stroke-[1.5]" />
              <p className="text-sm">Henüz hiçbir not bulunmuyor.</p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isFromMe = note.sender === currentUser;
              const senderIsSumeyra = note.sender === 'Sümeyra';
              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className={`p-5 rounded-sm border flex flex-col justify-between transition-all relative group ${
                    senderIsSumeyra
                      ? 'bg-[#F9F7F2] border-[#E5E2D9]'
                      : 'bg-[#F3F1ED] border-[#E5E2D9]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-sm ${
                        senderIsSumeyra 
                          ? 'bg-[#A39171] text-white' 
                          : 'bg-[#2D2926] text-white'
                      }`}>
                        {note.sender}
                      </span>
                      <span className="text-[9px] text-[#2D2926]/50 font-mono tracking-widest uppercase">
                        {formatDate(note.createdAt)}
                      </span>
                    </div>
                    
                    <p className="text-[#2D2926] text-[14px] leading-relaxed whitespace-pre-wrap font-serif italic text-left">
                      "{note.content}"
                    </p>
                  </div>

                  {/* Actions (Only the author of the note can delete it) */}
                  {isFromMe && (
                    <button
                      onClick={() => handleDeleteNote(note.id)}
                      className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 hover:text-red-600 text-[#2D2926]/40 transition-opacity p-1.5 hover:bg-white rounded-sm cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  
                  {/* Small decorative heart */}
                  {!isFromMe && (
                    <div className="absolute bottom-4 right-4 text-[#A39171]/40">
                      <Heart className="w-3.5 h-3.5 fill-[#A39171]/20" />
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
