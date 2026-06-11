import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Partner, LocationData } from '../types';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { MapPin, Navigation, Orbit, RefreshCw } from 'lucide-react';

interface MapComponentProps {
  currentUser: Partner;
  partnerUser: Partner;
}

export default function MapComponent({ currentUser, partnerUser }: MapComponentProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  
  const [currentUserLoc, setCurrentUserLoc] = useState<LocationData | null>(null);
  const [partnerUserLoc, setPartnerUserLoc] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Create Leaflet map instance centered over Turkey initially [39.92077, 32.85411] if no coords available
    const initialCenter: L.LatLngTuple = [39.92077, 32.85411];
    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 11,
      zoomControl: false
    });

    // Add high-end elegant aesthetic "CartoDB Positron" map tiles (minimalist style fitting our tonality)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO'
    }).addTo(map);

    // Add zoom controls at the bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    // Clean up
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Set up Firebase Realtime Synchronization for Locations
  useEffect(() => {
    // 1. Current user sync
    const currentDocPath = `locations/${currentUser}`;
    const unsubscribeCurrent = onSnapshot(doc(db, 'locations', currentUser), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setCurrentUserLoc({
          id: currentUser,
          user: currentUser,
          latitude: data.latitude,
          longitude: data.longitude,
          updatedAt: data.updatedAt
        });
      }
      setIsLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, currentDocPath);
    });

    // 2. Partner user sync
    const partnerDocPath = `locations/${partnerUser}`;
    const unsubscribePartner = onSnapshot(doc(db, 'locations', partnerUser), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setPartnerUserLoc({
          id: partnerUser,
          user: partnerUser,
          latitude: data.latitude,
          longitude: data.longitude,
          updatedAt: data.updatedAt
        });
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, partnerDocPath);
    });

    return () => {
      unsubscribeCurrent();
      unsubscribePartner();
    };
  }, [currentUser, partnerUser]);

  // Helper function to generate custom HTML-styled pulsing markers
  const createMarkerIcon = (initial: string, isCurrentUser: boolean) => {
    const isSümeyra = (currentUser === 'Sümeyra' && isCurrentUser) || (partnerUser === 'Sümeyra' && !isCurrentUser);
    const colorClass = isSümeyra ? 'bg-[#A39171]' : 'bg-[#2D2926]';
    const bgPulse = isSümeyra ? 'bg-[#A39171]/20' : 'bg-[#2D2926]/20';
    
    return L.divIcon({
      className: 'custom-animated-marker',
      html: `
        <div class="relative flex items-center justify-center w-10 h-10">
          <div class="absolute w-10 h-10 rounded-full ${bgPulse} animate-ping"></div>
          <div class="relative w-8 h-8 rounded-full ${colorClass} border-2 border-white flex items-center justify-center text-white font-serif italic text-sm shadow-sm transition-all duration-300">
            ${initial}
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });
  };

  // Update Leaflet marker presence on the actual map when coordinates fluctuate
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const bounds: L.LatLngExpression[] = [];

    // Current User Marker integration
    if (currentUserLoc?.latitude && currentUserLoc?.longitude) {
      const position: L.LatLngTuple = [currentUserLoc.latitude, currentUserLoc.longitude];
      bounds.push(position);

      if (markersRef.current[currentUser]) {
        markersRef.current[currentUser].setLatLng(position);
      } else {
        const icon = createMarkerIcon(currentUser === 'Sümeyra' ? 'S' : 'T', true);
        markersRef.current[currentUser] = L.marker(position, { icon }).addTo(map)
          .bindPopup(`<span class="font-sans font-medium">Sen (${currentUser})</span>`);
      }
    }

    // Partner User Marker integration
    if (partnerUserLoc?.latitude && partnerUserLoc?.longitude) {
      const position: L.LatLngTuple = [partnerUserLoc.latitude, partnerUserLoc.longitude];
      bounds.push(position);

      if (markersRef.current[partnerUser]) {
        markersRef.current[partnerUser].setLatLng(position);
      } else {
        const icon = createMarkerIcon(partnerUser === 'Sümeyra' ? 'S' : 'T', false);
        markersRef.current[partnerUser] = L.marker(position, { icon }).addTo(map)
          .bindPopup(`<span class="font-sans font-medium">${partnerUser}</span>`);
      }
    }

    // Auto-fit bounds if both locations are registered
    if (bounds.length > 0) {
      if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      } else {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }
    }
  }, [currentUserLoc, partnerUserLoc, currentUser, partnerUser]);

  // Handle manual Geolocation retrieval and save
  const handleUpdateLocation = () => {
    if (!navigator.geolocation) {
      setPermissionError('Tarayıcınız konum paylaşımını desteklemiyor.');
      return;
    }

    setIsUpdating(true);
    setPermissionError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const docPath = `locations/${currentUser}`;
          await setDoc(doc(db, 'locations', currentUser), {
            latitude,
            longitude,
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          console.error(err);
          setPermissionError('Konum veritabanına kaydedilirken hata oluştu.');
        } finally {
          setIsUpdating(false);
        }
      },
      (error) => {
        setIsUpdating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setPermissionError('Konum izni reddedildi. Lütfen tarayıcı ayarlarından konuma izin verin.');
            break;
          case error.POSITION_UNAVAILABLE:
            setPermissionError('Konum bilgisi alınamadı.');
            break;
          case error.TIMEOUT:
            setPermissionError('Konum alma isteği zaman aşımına uğradı.');
            break;
          default:
            setPermissionError('Bilinmeyen bir konum hatası oluştu.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Convert firebase timestamp to readable text
  const formatTime = (timestamp: any) => {
    if (!timestamp) return 'Bilinmiyor';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="bg-white rounded-sm border border-[#E5E2D9] p-5 shadow-none flex flex-col md:flex-row gap-6">
      <div className="flex-1 md:w-[45%] lg:w-[40%] space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F9F7F2] border border-[#E5E2D9] flex items-center justify-center text-[#A39171]">
              <MapPin className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-serif italic text-xl text-[#2D2926]">
                Anlık Konum Paylaşımı
              </h2>
              <p className="text-[#2D2926]/60 text-xs font-light">
                Birbirinizin nerede olduğunu güvenle takip edin
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {/* Sümeyra Location Card */}
            <div className="p-4 rounded-sm bg-[#F9F7F2]/40 border border-[#E5E2D9] flex items-center justify-between">
              <div className="text-left">
                <div className="flex items-center gap-1.5 font-sans font-medium text-[#2D2926] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#A39171] inline-block" />
                  Sümeyra'nın Konumu
                </div>
                <p className="text-[#2D2926]/50 text-xs mt-1">
                  {currentUserLoc?.user === 'Sümeyra' ? 'Senin son konumun' : 'Onun son konumu'}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs text-[#2D2926]/80 block font-medium">
                  {currentUser === 'Sümeyra' 
                    ? (currentUserLoc ? `${currentUserLoc.latitude.toFixed(5)}, ${currentUserLoc.longitude.toFixed(5)}` : 'Konum yok')
                    : (partnerUserLoc ? `${partnerUserLoc.latitude.toFixed(5)}, ${partnerUserLoc.longitude.toFixed(5)}` : 'Konum yok')
                  }
                </span>
                <span className="text-[9px] text-[#A39171] font-mono block mt-0.5 uppercase tracking-widest font-semibold">
                  Saat: {currentUser === 'Sümeyra' 
                    ? formatTime(currentUserLoc?.updatedAt)
                    : formatTime(partnerUserLoc?.updatedAt)
                  }
                </span>
              </div>
            </div>

            {/* Turgay Location Card */}
            <div className="p-4 rounded-sm bg-[#F3F1ED]/50 border border-[#E5E2D9] flex items-center justify-between">
              <div className="text-left">
                <div className="flex items-center gap-1.5 font-sans font-medium text-[#2D2926] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2D2926] inline-block" />
                  Turgay'ın Konumu
                </div>
                <p className="text-[#2D2926]/50 text-xs mt-1">
                  {currentUserLoc?.user === 'Turgay' ? 'Senin son konumun' : 'Onun son konumu'}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs text-[#2D2926]/80 block font-medium">
                  {currentUser === 'Turgay' 
                    ? (currentUserLoc ? `${currentUserLoc.latitude.toFixed(5)}, ${currentUserLoc.longitude.toFixed(5)}` : 'Konum yok')
                    : (partnerUserLoc ? `${partnerUserLoc.latitude.toFixed(5)}, ${partnerUserLoc.longitude.toFixed(5)}` : 'Konum yok')
                  }
                </span>
                <span className="text-[9px] text-[#A39171] font-mono block mt-0.5 uppercase tracking-widest font-semibold">
                  Saat: {currentUser === 'Turgay' 
                    ? formatTime(currentUserLoc?.updatedAt)
                    : formatTime(partnerUserLoc?.updatedAt)
                  }
                </span>
              </div>
            </div>
          </div>

          {permissionError && (
            <p className="text-red-600 text-xs leading-relaxed p-3 bg-red-50 rounded-sm border border-red-200 text-left">
              {permissionError}
            </p>
          )}
        </div>

        <button
          onClick={handleUpdateLocation}
          disabled={isUpdating}
          id="btn-update-location"
          className="w-full py-3.5 bg-[#2D2926] hover:bg-[#A39171] text-white rounded-sm text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          {isUpdating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
              GÜNCELLENİYOR...
            </>
          ) : (
            <>
              <Navigation className="w-4 h-4 text-white" />
              KONUMUMU GÜNCELLE
            </>
          )}
        </button>
      </div>

      {/* Actual Map Target Div */}
      <div className="flex-1 h-[280px] md:h-auto min-h-[300px] relative rounded-sm overflow-hidden border border-[#E5E2D9]">
        {isLoading && (
          <div className="absolute inset-0 bg-stone-50/80 z-20 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-[#2D2926]/40">
            <Orbit className="w-7 h-7 text-[#2D2926] animate-spin" />
            <span className="text-xs font-medium">Harita yükleniyor...</span>
          </div>
        )}
        <div ref={mapContainerRef} className="w-full h-full z-10" id="leaflet-map-element" />
      </div>
    </div>
  );
}
