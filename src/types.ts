export type Partner = 'Sümeyra' | 'Turgay';

export interface Photo {
  id: string;
  uploader: Partner;
  album: 'together' | 'others';
  imageUrl: string; // supports online URLs or optimized Base64
  description: string;
  date: string;
  createdAt: any; // Firestore Timestamp or ISO string
}

export interface Note {
  id: string;
  sender: Partner;
  recipient: Partner;
  content: string;
  createdAt: any; // Firestore Timestamp or ISO string
}

export interface Song {
  id: string; // Sümeyra or Turgay
  user: Partner;
  songTitle: string;
  songArtist: string;
  songUrl: string;
  updatedAt: any; // Firestore Timestamp
}

export interface LocationData {
  id: string; // Sümeyra or Turgay
  user: Partner;
  latitude: number;
  longitude: number;
  updatedAt: any; // Firestore Timestamp
}
