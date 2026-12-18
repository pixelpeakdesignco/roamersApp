import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageCircle,
  Wallet,
  Bell,
  Menu,
  Plus,
  User,
  Map,
  Camera,
  MapPin,
  Pin,
  Check,
  QrCode,
  Plane,
  Compass,
  Navigation,
  Wifi,
  Battery,
  Signal,
  Users,
  Heart,
  Clock,
  X,
  Search,
  RotateCw,
  ExternalLink,
  Loader2,
} from 'lucide-react';

const DEFAULT_CENTER = { lat: 32.7555, lon: -117.1945 }; // San Diego

const INITIAL_ITINERARY = [
  { id: 1, time: '7:30 AM', task: 'Dawn patrol surf at La Jolla Shores', done: true },
  { id: 2, time: '10:30 AM', task: 'Tacos & iced coffee at Oscar’s Mexican Seafood', done: false },
  { id: 3, time: '2:00 PM', task: 'Walk Sunset Cliffs Natural Park', done: false },
  { id: 4, time: '6:30 PM', task: 'Golden hour shoot at Scripps Pier', done: false },
];

const DISCOVERY_SPOTS = [
  { id: 'd1', name: 'Tourmaline Surfing Park', category: 'Surf Break', distance: '2.4 mi' },
  { id: 'd2', name: 'Bird Rock Coffee Roasters', category: 'Coffee', distance: '1.1 mi' },
  { id: 'd3', name: 'Torrey Pines Gliderport', category: 'Viewpoint', distance: '5.8 mi' },
  { id: 'd4', name: 'Pacific Beach Boardwalk', category: 'Local Vibe', distance: '1.9 mi' },
];

const SAMPLE_PHOTOS = [
  { id: 'p1', title: 'Scripps Pier Dawn', gradient: 'from-amber-400 via-orange-500 to-rose-600' },
  { id: 'p2', title: 'La Jolla Cove', gradient: 'from-cyan-400 via-sky-500 to-blue-700' },
  { id: 'p3', title: 'Sunset Cliffs', gradient: 'from-purple-500 via-pink-500 to-amber-400' },
  { id: 'p4', title: 'Pacific Swell', gradient: 'from-teal-400 via-emerald-500 to-cyan-700' },
];

const INITIAL_GROUPS = [
  { id: 'g1', name: 'SoCal Surf Crew', members: 4, status: 'Checked in at La Jolla', active: true },
  { id: 'g2', name: 'West Coast Roadtrip', members: 6, status: '2 pins dropped in Encinitas', active: false },
];

// Swap these queries to adapt the explorer for other prototypes (e.g., music venues/open mics)
const DEST_FILTERS = [
  { id: 'popular', label: 'Popular', mode: 'wiki' },
  { id: 'beaches', label: 'Beaches', mode: 'photon', query: 'beach' },
  { id: 'coffee', label: 'Coffee', mode: 'photon', query: 'coffee shop' },
  { id: 'food', label: 'Food', mode: 'photon', query: 'restaurant' },
  { id: 'parks', label: 'Parks', mode: 'photon', query: 'park' },
];

function distanceMiles(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchPopularWikipediaPlaces(lat, lon) {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
    `&prop=coordinates|pageimages&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=12` +
    `&pithumbsize=160&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Wikipedia API error');
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  return pages
    .map((page) => {
      const coord = page.coordinates?.[0];
      if (!coord) return null;
      return {
        id: `wiki-${page.pageid}`,
        name: page.title,
        subtitle: 'Popular landmark',
        lat: coord.lat,
        lon: coord.lon,
        thumb: page.thumbnail?.source || null,
        distance: distanceMiles(lat, lon, coord.lat, coord.lon),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);
}

async function fetchPhotonPlaces(query, lat, lon, limit = 12) {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
    `&lat=${lat}&lon=${lon}&limit=${limit}&location_bias_scale=0.1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Photon API error');
  const data = await res.json();
  const features = data?.features || [];

  return features
    .map((f, idx) => {
      const coords = f.geometry?.coordinates;
      const p = f.properties || {};
      if (!coords || coords.length < 2 || !p.name) return null;
      const [pLon, pLat] = coords;
      const category = (p.osm_value || 'local spot').replace(/_/g, ' ');
      const area = p.city || p.district || p.state || '';
      return {
        id: `osm-${p.osm_id || idx}-${idx}`,
        name: p.name,
        subtitle: [category, area].filter(Boolean).join(' • '),
        lat: pLat,
        lon: pLon,
        thumb: null,
        distance: distanceMiles(lat, lon, pLat, pLon),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);
}

async function geocodeCity(locationText) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(locationText)}&limit=1`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const coords = data?.features?.[0]?.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  return { lat: coords[1], lon: coords[0] };
}

function ExploreMapModal({ destinationName, initialCenter, onClose, onAddToItinerary }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const centerRef = useRef(initialCenter);
  const cardRefs = useRef({});

  const [leafletMissing, setLeafletMissing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('popular');
  const [searchInput, setSearchInput] = useState('');
  const [places, setPlaces] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const runSearch = useCallback(async (filterId, customQuery = '') => {
    const { lat, lon } = centerRef.current;
    setLoading(true);
    setErrorMsg('');
    setSelectedId(null);

    try {
      const trimmed = customQuery.trim();
      let results = [];
      if (trimmed) {
        results = await fetchPhotonPlaces(trimmed, lat, lon, 12);
      } else {
        const filter = DEST_FILTERS.find((f) => f.id === filterId) || DEST_FILTERS[0];
        results =
          filter.mode === 'wiki'
            ? await fetchPopularWikipediaPlaces(lat, lon)
            : await fetchPhotonPlaces(filter.query, lat, lon, 12);
      }

      setPlaces(results);
      if (results.length > 0) {
        setSelectedId(results[0].id);
      } else {
        setErrorMsg('No spots found here—try panning or another search.');
      }
    } catch {
      setPlaces([]);
      setErrorMsg('Could not load nearby spots right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    const L = window.L;
    if (!L || !mapContainerRef.current) {
      setLeafletMissing(true);
      return;
    }

    setLeafletMissing(false);
    const map = L.map(mapContainerRef.current, {
      center: [initialCenter.lat, initialCenter.lon],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    map.on('moveend', () => {
      const c = map.getCenter();
      centerRef.current = { lat: c.lat, lon: c.lng };
    });

    // Ensure Leaflet sizes correctly inside the modal
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 60);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, [initialCenter.lat, initialCenter.lon]);

  // Fetch POIs on filter change
  useEffect(() => {
    if (!leafletMissing) {
      runSearch(activeFilter, '');
    }
  }, [activeFilter, leafletMissing, runSearch]);

  // Render custom circular markers synced to selected place
  useEffect(() => {
    const L = window.L;
    const layer = markersLayerRef.current;
    if (!L || !layer) return;

    layer.clearLayers();
    places.forEach((place) => {
      const isSelected = place.id === selectedId;
      const size = isSelected ? 22 : 14;
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${isSelected ? '#B84A6A' : '#5A8BA6'};
          border:${isSelected ? 3 : 2}px solid #ffffff;
          box-shadow:0 2px 6px rgba(0,0,0,0.35);
          transition:transform 0.15s ease;
        "></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([place.lat, place.lon], { icon }).addTo(layer);
      marker.on('click', () => {
        setSelectedId(place.id);
        cardRefs.current[place.id]?.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      });
    });
  }, [places, selectedId]);

  const handleFocusPlace = (place) => {
    setSelectedId(place.id);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([place.lat, place.lon], 14, { duration: 0.6 });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    runSearch(activeFilter, trimmed);
  };

  return (
    <div className="absolute inset-0 z-[60] bg-[#EFECE4] flex flex-col">
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

      {leafletMissing && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 bg-[#EFECE4]">
          <div className="bg-white rounded-2xl p-5 shadow-lg text-center space-y-2 max-w-[290px]">
            <p className="text-sm font-bold text-neutral-900">Leaflet script not loaded yet</p>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Add the Leaflet 1.9.4 stylesheet and script tags to <code className="font-mono">index.html</code>, then commit and refresh.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-4 py-2 rounded-lg bg-[#5A8BA6] text-white text-xs font-semibold cursor-pointer"
            >
              Back to Cards
            </button>
          </div>
        </div>
      )}

      {/* Floating Search & Category Controls */}
      <div className="relative z-20 p-3 pt-4 space-y-2.5 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full px-3.5 py-2 shadow-md border border-neutral-200/80"
          >
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Explore ${destinationName}...`}
              className="w-full text-xs text-neutral-900 placeholder-neutral-400 bg-transparent focus:outline-none select-text"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  runSearch(activeFilter, '');
                }}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close map explorer"
            className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-sm shadow-md border border-neutral-200/80 flex items-center justify-center text-neutral-800 hover:bg-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pointer-events-auto no-scrollbar">
          {DEST_FILTERS.map((filter) => {
            const isSelected = activeFilter === filter.id && !searchInput.trim();
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveFilter(filter.id);
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold shadow-sm whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#5A8BA6] text-white'
                    : 'bg-white/95 text-neutral-700 hover:bg-white'
                }`}
              >
                {filter.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => runSearch(activeFilter, searchInput)}
            className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-white/95 text-neutral-700 hover:bg-white shadow-sm whitespace-nowrap flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3 h-3" /> Search Area
          </button>
        </div>
      </div>

      {/* Bottom Carousel (bottom-7 leaves OSM attribution completely unobstructed) */}
      <div className="mt-auto relative z-20 px-3 bottom-7 pointer-events-none">
        {loading && (
          <div className="inline-flex items-center gap-2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-md text-xs font-medium text-neutral-700 pointer-events-auto">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5A8BA6]" />
            Finding nearby destinations...
          </div>
        )}

        {!loading && errorMsg && (
          <div className="inline-block bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-md text-xs font-medium text-neutral-700 pointer-events-auto">
            {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && places.length > 0 && (
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory pointer-events-auto">
            {places.map((place) => {
              const isSelected = place.id === selectedId;
              const appleMapsUrl = `https://maps.apple.com/?q=${encodeURIComponent(
                place.name
              )}&ll=${place.lat},${place.lon}`;

              return (
                <div
                  key={place.id}
                  ref={(el) => {
                    cardRefs.current[place.id] = el;
                  }}
                  onClick={() => handleFocusPlace(place)}
                  className={`snap-center shrink-0 w-[236px] bg-white rounded-2xl p-3 shadow-lg border transition-colors cursor-pointer ${
                    isSelected ? 'border-[#B84A6A]' : 'border-transparent'
                  }`}
                >
                  <div className="flex gap-2.5">
                    {place.thumb && (
                      <img
                        src={place.thumb}
                        alt=""
                        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-neutral-100"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-900 truncate">{place.name}</p>
                      <p className="text-[11px] text-neutral-500 truncate capitalize mt-0.5">
                        {place.distance.toFixed(1)} mi • {place.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToItinerary(place.name);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-[#5A8BA6] hover:bg-[#4E7B94] text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      + Add to Trip
                    </button>
                    <a
                      href={appleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      aria-label={`Open ${place.name} in Apple Maps`}
                    >
                      Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [activeCard, setActiveCard] = useState(null);
  const [showTickets, setShowTickets] = useState(false);
  const [showMapExplorer, setShowMapExplorer] = useState(false);
  const [topOverlay, setTopOverlay] = useState(null); // 'messages' | 'alerts' | 'menu' | null
  const [isPinned, setIsPinned] = useState(true);
  const [tripTitle, setTripTitle] = useState("San Diego Solo Surfin'");
  const [tripDates, setTripDates] = useState('May 22nd - May 25th');
  const [tripLocation, setTripLocation] = useState('San Diego, California');
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);

  const [itinerary, setItinerary] = useState(INITIAL_ITINERARY);
  const [newTripForm, setNewTripForm] = useState({ title: '', dates: '', location: '' });
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [groups, setGroups] = useState(INITIAL_GROUPS);

  // Re-center the interactive API map whenever the active trip destination changes
  useEffect(() => {
    let cancelled = false;
    if (tripLocation === 'San Diego, California') {
      setMapCenter(DEFAULT_CENTER);
      return;
    }

    geocodeCity(tripLocation)
      .then((coords) => {
        if (!cancelled && coords) setMapCenter(coords);
      })
      .catch(() => {
        // Keep previous coordinates if geocoding fails
      });

    return () => {
      cancelled = true;
    };
  }, [tripLocation]);

  const cards = [
    { id: 'trip', type: 'trip', bg: 'bg-white', text: 'text-neutral-900' },
    { id: 'new-trip', label: 'New Trip', icon: Plus, bg: 'bg-[#B84A6A]', text: 'text-white' },
    { id: 'profile', label: 'Joe Hendricks', icon: User, bg: 'bg-[#5A8BA6]', text: 'text-white' },
    { id: 'discovery', label: 'Discovery', icon: Map, bg: 'bg-[#E8A142]', text: 'text-white' },
    { id: 'photos', label: 'Photos', icon: Camera, bg: 'bg-[#C8553D]', text: 'text-white' },
    { id: 'groups', label: 'Groups', icon: MapPin, bg: 'bg-[#6B2E2E]', text: 'text-white' },
  ];

  const toggleTask = (id) => {
    setItinerary((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const addPlaceToItinerary = (name) => {
    setItinerary((prev) => [
      ...prev,
      { id: Date.now(), time: 'Flexible', task: `Visit ${name}`, done: false },
    ]);
    setShowMapExplorer(false);
    setActiveCard('trip');
  };

  const handleCreateTrip = (e) => {
    e.preventDefault();
    if (!newTripForm.title.trim()) return;
    setTripTitle(newTripForm.title.trim());
    setTripDates(newTripForm.dates.trim() || 'Upcoming Dates');
    setTripLocation(newTripForm.location.trim() || 'Destination TBD');
    setIsPinned(true);
    setNewTripForm({ title: '', dates: '', location: '' });
    setActiveCard('trip');
  };

  const handleCheckIn = (groupId) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, status: `Pin dropped in ${tripLocation}`, active: true } : g
      )
    );
  };

  const getCardStyle = (cardId, index) => {
    const baseTop = 64;
    const collapsedOffset = 68;

    if (!activeCard) {
      const top = index === 0 ? baseTop : baseTop + 102 + (index - 1) * collapsedOffset;
      return {
        transform: `translateY(${top}px)`,
        zIndex: 10 + index,
      };
    }

    if (activeCard === cardId) {
      return {
        transform: 'translateY(12px)',
        zIndex: 40,
      };
    }

    const inactiveIndex = cards
      .filter((c) => c.id !== activeCard)
      .findIndex((c) => c.id === cardId);

    return {
      transform: `translateY(${568 + inactiveIndex * 14}px)`,
      zIndex: 20 + inactiveIndex,
    };
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center sm:p-6 font-sans select-none">
      {/* iOS Device Frame */}
      <div className="relative w-full h-screen sm:w-[390px] sm:h-[780px] sm:rounded-[48px] sm:border-[10px] sm:border-neutral-800 bg-[#F4F1EA] overflow-hidden shadow-2xl flex flex-col">
        {/* Stylized Apple Maps Vector Background (tap to launch live API map) */}
        <div
          onClick={() => {
            if (!activeCard) {
              setTopOverlay(null);
              setShowMapExplorer(true);
            }
          }}
          className="absolute inset-0 cursor-pointer overflow-hidden"
          title="Click map to explore nearby destinations"
        >
          <svg
            className="w-full h-full object-cover opacity-90 pointer-events-none"
            viewBox="0 0 390 780"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="390" height="780" fill="#EFECE4" />
            <path d="M-20 120 L140 160 L110 310 L-20 280 Z" fill="#D5E8D4" />
            <path d="M260 220 L410 190 L410 390 L280 350 Z" fill="#D5E8D4" />
            <path d="M-10 420 Q120 460 160 780 L-10 780 Z" fill="#CFE4F5" />
            <path d="M40 0 L180 780" stroke="#FFFFFF" strokeWidth="14" />
            <path d="M290 0 L150 780" stroke="#FFFFFF" strokeWidth="10" />
            <path d="M0 240 L390 180" stroke="#F8D59B" strokeWidth="12" />
            <path d="M0 440 L390 360" stroke="#FFFFFF" strokeWidth="10" />
            <path d="M0 140 L390 290" stroke="#FFFFFF" strokeWidth="6" />
            <path d="M90 0 L390 520" stroke="#F8D59B" strokeWidth="8" />
          </svg>
        </div>

        {/* iOS Status Bar */}
        <div className="relative z-50 bg-white/95 backdrop-blur-sm px-6 pt-3 pb-2 flex items-center justify-between text-xs font-semibold text-neutral-900">
          <span>9:41</span>
          <div className="flex items-center gap-1.5">
            <Signal className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4" />
          </div>
        </div>

        {/* 4-Icon Navigation Header */}
        <div className="relative z-50 bg-white/95 backdrop-blur-sm px-7 py-2.5 flex items-center justify-between border-b border-neutral-100">
          <button
            type="button"
            onClick={() => setTopOverlay(topOverlay === 'messages' ? null : 'messages')}
            className="relative text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
            aria-label="Messages"
          >
            <MessageCircle className="w-6 h-6 fill-neutral-700 text-neutral-700" />
            <span className="absolute -top-1.5 -right-2 bg-neutral-900 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              3
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveCard(null);
              setTopOverlay(null);
              setShowTickets(false);
              setShowMapExplorer(false);
            }}
            className="text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
            aria-label="Wallet Stack"
          >
            <Wallet className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => setTopOverlay(topOverlay === 'alerts' ? null : 'alerts')}
            className="text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => setTopOverlay(topOverlay === 'menu' ? null : 'menu')}
            className="text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
            aria-label="Menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Slate-Blue Tickets Bar */}
        <button
          type="button"
          onClick={() => setShowTickets(true)}
          className="relative z-50 w-full bg-[#5A8BA6] hover:bg-[#4E7B94] text-white text-left px-5 py-1.5 text-xs font-semibold tracking-wide shadow-sm transition-colors flex items-center justify-between cursor-pointer"
        >
          <span>Tickets</span>
          <span className="text-[10px] opacity-85">SAN • Boarding Pass</span>
        </button>

        {/* Clickable Background Overlay to Close Active Card */}
        {activeCard && (
          <div
            onClick={() => setActiveCard(null)}
            className="absolute inset-0 z-30 bg-black/15 transition-opacity cursor-pointer"
            aria-label="Close active card"
          />
        )}

        {/* Stacked Apple Wallet Cards */}
        <div
          className="relative flex-1 w-full"
          onClick={() => {
            if (!activeCard) {
              setTopOverlay(null);
              setShowMapExplorer(true);
            }
          }}
        >
          {/* Subtle Explore Map trigger on the exposed map strip */}
          {!activeCard && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTopOverlay(null);
                setShowMapExplorer(true);
              }}
              className="absolute left-1/2 -translate-x-1/2 top-4 z-[5] px-3.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-neutral-800 text-[11px] font-semibold shadow-md border border-neutral-200/70 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Explore {tripLocation}
            </button>
          )}

          {cards.map((card, index) => {
            const isActive = activeCard === card.id;
            const Icon = card.icon;

            return (
              <div
                key={card.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isActive) setActiveCard(card.id);
                }}
                style={getCardStyle(card.id, index)}
                className={`absolute inset-x-4 rounded-2xl shadow-lg transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
                  card.bg
                } ${card.text} ${isActive ? 'h-[540px] shadow-2xl' : 'h-[260px] cursor-pointer hover:brightness-105'}`}
              >
                {/* CARD 1: Pinned Trip (White Card) */}
                {card.id === 'trip' && (
                  <div className="p-5 h-full flex flex-col">
                    <div className="flex items-center justify-between mb-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsPinned(!isPinned);
                        }}
                        className="flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-800 cursor-pointer"
                      >
                        <Pin className={`w-3 h-3 ${isPinned ? 'fill-neutral-700 text-neutral-700' : ''}`} />
                        {isPinned ? 'unpin from Home' : 'pin to Home'}
                      </button>

                      {isActive && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveCard(null);
                          }}
                          aria-label="Close card"
                          className="p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-neutral-700 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="text-center pb-3 border-b border-neutral-100">
                      <h2 className="text-lg font-bold tracking-tight text-neutral-900">{tripTitle}</h2>
                      <p className="text-xs font-medium text-neutral-500 mt-0.5">{tripDates}</p>
                      <p className="text-xs text-neutral-500">{tripLocation}</p>
                    </div>

                    {isActive && (
                      <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-400">
                          Daily Itinerary
                        </p>
                        {itinerary.map((item) => (
                          <div
                            key={item.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTask(item.id);
                            }}
                            className="flex items-start gap-3 p-2.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 cursor-pointer transition-colors"
                          >
                            <div
                              className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border ${
                                item.done
                                  ? 'bg-[#5A8BA6] border-[#5A8BA6] text-white'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              {item.done && <Check className="w-3 h-3" />}
                            </div>
                            <div className="flex-1">
                              <p
                                className={`text-sm font-medium ${
                                  item.done ? 'line-through text-neutral-400' : 'text-neutral-800'
                                }`}
                              >
                                {item.task}
                              </p>
                              <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" /> {item.time}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* CARDS 2–6: Colored Wallet Cards */}
                {card.id !== 'trip' && (
                  <div className="p-5 h-full flex flex-col">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-semibold tracking-tight">{card.label}</h3>
                      <div className="flex items-center gap-2.5">
                        {Icon && (
                          <Icon className={isActive ? 'w-5 h-5 opacity-80' : 'w-6 h-6 opacity-90'} />
                        )}
                        {isActive && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCard(null);
                            }}
                            aria-label={`Close ${card.label} card`}
                            className="p-1.5 rounded-full bg-black/20 hover:bg-black/30 text-white transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Content: New Trip */}
                    {isActive && card.id === 'new-trip' && (
                      <form
                        onSubmit={handleCreateTrip}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-6 space-y-3.5 flex-1 flex flex-col"
                      >
                        <div>
                          <label className="block text-xs uppercase tracking-wider opacity-80 mb-1">
                            Trip Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Big Sur Coastline"
                            value={newTripForm.title}
                            onChange={(e) => setNewTripForm({ ...newTripForm, title: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50 select-text"
                          />
                        </div>
                        <div>
                          <label className="block text-xs uppercase tracking-wider opacity-80 mb-1">
                            Dates
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Aug 14th - Aug 18th"
                            value={newTripForm.dates}
                            onChange={(e) => setNewTripForm({ ...newTripForm, dates: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50 select-text"
                          />
                        </div>
                        <div>
                          <label className="block text-xs uppercase tracking-wider opacity-80 mb-1">
                            Destination
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Monterey, California"
                            value={newTripForm.location}
                            onChange={(e) => setNewTripForm({ ...newTripForm, location: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50 select-text"
                          />
                        </div>
                        <button
                          type="submit"
                          className="mt-auto w-full py-3 rounded-xl bg-white text-[#B84A6A] font-semibold text-sm hover:bg-white/90 transition-colors cursor-pointer"
                        >
                          Pin New Trip to Home
                        </button>
                      </form>
                    )}

                    {/* Expanded Content: Profile */}
                    {isActive && card.id === 'profile' && (
                      <div className="mt-6 space-y-4">
                        <div className="flex items-center gap-3.5 bg-white/15 p-3.5 rounded-2xl">
                          <div className="w-12 h-12 rounded-full bg-white/25 flex items-center justify-center font-bold text-lg">
                            JH
                          </div>
                          <div>
                            <p className="font-semibold">Joe Hendricks</p>
                            <p className="text-xs opacity-80">Solo Traveler • Coastal Explorer</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 text-center">
                          <div className="bg-white/15 rounded-xl p-3">
                            <p className="text-xl font-bold">14</p>
                            <p className="text-[11px] opacity-80">Trips</p>
                          </div>
                          <div className="bg-white/15 rounded-xl p-3">
                            <p className="text-xl font-bold">9</p>
                            <p className="text-[11px] opacity-80">States</p>
                          </div>
                          <div className="bg-white/15 rounded-xl p-3">
                            <p className="text-xl font-bold">42</p>
                            <p className="text-[11px] opacity-80">Pins</p>
                          </div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-3.5 text-xs space-y-1.5 opacity-90">
                          <p className="font-semibold flex items-center gap-1.5">
                            <Compass className="w-3.5 h-3.5" /> Travel Preferences
                          </p>
                          <p>Window seat • Local coffee shops • Surf & coastal trails</p>
                        </div>
                      </div>
                    )}

                    {/* Expanded Content: Discovery */}
                    {isActive && card.id === 'discovery' && (
                      <div className="mt-5 space-y-2.5 overflow-y-auto pr-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs uppercase tracking-wider opacity-85 truncate">
                            Curated Near {tripLocation}
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCard(null);
                              setShowMapExplorer(true);
                            }}
                            className="px-2.5 py-1 rounded-full bg-white text-[#E8A142] text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            Open Live Map
                          </button>
                        </div>
                        {DISCOVERY_SPOTS.map((spot) => (
                          <div
                            key={spot.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-white/15"
                          >
                            <div>
                              <p className="text-sm font-semibold">{spot.name}</p>
                              <p className="text-xs opacity-85">
                                {spot.category} • {spot.distance}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                addPlaceToItinerary(spot.name);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white text-[#E8A142] text-xs font-bold hover:bg-white/90 transition-colors cursor-pointer"
                            >
                              + Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Expanded Content: Photos */}
                    {isActive && card.id === 'photos' && (
                      <div className="mt-5 flex-1 flex flex-col">
                        <div className="grid grid-cols-2 gap-3">
                          {SAMPLE_PHOTOS.map((photo) => (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPhoto(photo);
                              }}
                              className={`h-32 rounded-xl bg-gradient-to-br ${photo.gradient} p-3 flex flex-col justify-end text-left shadow-sm hover:scale-[1.02] transition-transform cursor-pointer`}
                            >
                              <span className="text-xs font-semibold drop-shadow">{photo.title}</span>
                            </button>
                          ))}
                        </div>
                        {selectedPhoto && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPhoto(null);
                            }}
                            className="mt-3 p-3 rounded-xl bg-black/25 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5">
                              <Heart className="w-3.5 h-3.5 fill-white" /> Viewing: {selectedPhoto.title}
                            </span>
                            <span className="opacity-75">Tap to dismiss</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Expanded Content: Groups */}
                    {isActive && card.id === 'groups' && (
                      <div className="mt-5 space-y-3">
                        {groups.map((group) => (
                          <div key={group.id} className="p-3.5 rounded-xl bg-white/15 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-semibold text-sm flex items-center gap-1.5">
                                  <Users className="w-4 h-4" /> {group.name}
                                </p>
                                <p className="text-xs opacity-80">{group.members} members</p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCheckIn(group.id);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white text-[#6B2E2E] text-xs font-bold flex items-center gap-1 hover:bg-white/90 cursor-pointer"
                              >
                                <Navigation className="w-3 h-3" /> Check In
                              </button>
                            </div>
                            <p className="text-xs bg-black/20 rounded-lg px-2.5 py-1.5 opacity-90">
                              {group.status}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Leaflet + API Map Explorer */}
        {showMapExplorer && (
          <ExploreMapModal
            destinationName={tripLocation}
            initialCenter={mapCenter}
            onClose={() => setShowMapExplorer(false)}
            onAddToItinerary={addPlaceToItinerary}
          />
        )}

        {/* Boarding Pass Modal (Tickets Bar) */}
        {showTickets && (
          <div
            onClick={() => setShowTickets(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-3xl overflow-hidden shadow-2xl text-neutral-900"
            >
              <div className="bg-[#5A8BA6] text-white p-5 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider opacity-80">Boarding Pass</p>
                  <p className="text-2xl font-bold mt-0.5">DEN → SAN</p>
                </div>
                <Plane className="w-7 h-7" />
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 text-center text-xs">
                  <div>
                    <p className="text-neutral-400">GATE</p>
                    <p className="font-bold text-sm">B24</p>
                  </div>
                  <div>
                    <p className="text-neutral-400">BOARDING</p>
                    <p className="font-bold text-sm">6:15 AM</p>
                  </div>
                  <div>
                    <p className="text-neutral-400">SEAT</p>
                    <p className="font-bold text-sm">12A</p>
                  </div>
                </div>
                <div className="border-t border-dashed border-neutral-200 pt-4 flex flex-col items-center">
                  <QrCode className="w-28 h-28 text-neutral-800" />
                  <p className="text-[11px] text-neutral-400 mt-2">Tap outside to close pass</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Header Quick Overlays */}
        {topOverlay && (
          <div
            onClick={() => setTopOverlay(null)}
            className="absolute inset-0 z-50 bg-black/30 flex items-start justify-center pt-24 px-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-2xl shadow-xl p-4 text-neutral-900 text-sm"
            >
              {topOverlay === 'messages' && (
                <div className="space-y-2.5">
                  <p className="font-bold text-xs uppercase tracking-wider text-neutral-400">
                    Messages (3)
                  </p>
                  <p className="p-2 rounded-lg bg-neutral-50">
                    <span className="font-semibold">Maya:</span> Waves are 3-4ft at La Jolla this morning!
                  </p>
                  <p className="p-2 rounded-lg bg-neutral-50">
                    <span className="font-semibold">Chris:</span> Grabbing coffee at Bird Rock at 10.
                  </p>
                </div>
              )}
              {topOverlay === 'alerts' && (
                <div className="space-y-2">
                  <p className="font-bold text-xs uppercase tracking-wider text-neutral-400">
                    Trip Alerts
                  </p>
                  <p className="text-xs text-neutral-600">
                    High tide at 9:14 AM • Clear skies 72°F in San Diego.
                  </p>
                </div>
              )}
              {topOverlay === 'menu' && (
                <div className="space-y-2">
                  <p className="font-bold text-xs uppercase tracking-wider text-neutral-400">
                    Roamers Settings
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCard(null);
                      setShowMapExplorer(false);
                      setTopOverlay(null);
                    }}
                    className="w-full text-left py-1.5 text-neutral-700 hover:text-neutral-950 cursor-pointer"
                  >
                    Reset Card Stack
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
