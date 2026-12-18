import React, { useState } from 'react';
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
  X
} from 'lucide-react';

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

export default function App() {
  const [activeCard, setActiveCard] = useState(null);
  const [showTickets, setShowTickets] = useState(false);
  const [topOverlay, setTopOverlay] = useState(null); // 'messages' | 'alerts' | 'menu' | null
  const [isPinned, setIsPinned] = useState(true);
  const [tripTitle, setTripTitle] = useState("San Diego Solo Surfin'");
  const [tripDates, setTripDates] = useState('May 22nd - May 25th');
  const [tripLocation, setTripLocation] = useState('San Diego, California');

  const [itinerary, setItinerary] = useState(INITIAL_ITINERARY);
  const [newTripForm, setNewTripForm] = useState({ title: '', dates: '', location: '' });
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [groups, setGroups] = useState(INITIAL_GROUPS);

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

  const addDiscoveryToItinerary = (spot) => {
    setItinerary((prev) => [
      ...prev,
      { id: Date.now(), time: 'Flexible', task: `Visit ${spot.name}`, done: false },
    ]);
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

  // Calculate vertical positioning for Apple Wallet stack behavior
  const getCardStyle = (cardId, index) => {
    const baseTop = 185;
    const collapsedOffset = 68;

    if (!activeCard) {
      // Default stacked state matching mockup
      const top = index === 0 ? baseTop : baseTop + 92 + (index - 1) * collapsedOffset;
      return {
        transform: `translateY(${top}px)`,
        zIndex: 10 + index,
      };
    }

    if (activeCard === cardId) {
      // Active card slides smoothly to the top below the Tickets bar
      return {
        transform: 'translateY(112px)',
        zIndex: 40,
      };
    }

    // Inactive cards tuck neatly at the bottom edge
    const inactiveIndex = cards
      .filter((c) => c.id !== activeCard)
      .findIndex((c) => c.id === cardId);

    return {
      transform: `translateY(${585 + inactiveIndex * 14}px)`,
      zIndex: 20 + inactiveIndex,
    };
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center sm:p-6 font-sans select-none">
      {/* iOS Device Frame */}
      <div className="relative w-full h-screen sm:w-[390px] sm:h-[780px] sm:rounded-[48px] sm:border-[10px] sm:border-neutral-800 bg-[#F4F1EA] overflow-hidden shadow-2xl flex flex-col">
        {/* Stylized Apple Maps Vector Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <svg
            className="w-full h-full object-cover opacity-90"
            viewBox="0 0 390 780"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="390" height="780" fill="#EFECE4" />
            {/* Parks & Water */}
            <path d="M-20 120 L140 160 L110 310 L-20 280 Z" fill="#D5E8D4" />
            <path d="M260 220 L410 190 L410 390 L280 350 Z" fill="#D5E8D4" />
            <path d="M-10 420 Q120 460 160 780 L-10 780 Z" fill="#CFE4F5" />
            {/* Major Roads */}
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
            onClick={() => setTopOverlay(topOverlay === 'messages' ? null : 'messages')}
            className="relative text-neutral-700 hover:text-neutral-950 transition-colors"
            aria-label="Messages"
          >
            <MessageCircle className="w-6 h-6 fill-neutral-700 text-neutral-700" />
            <span className="absolute -top-1.5 -right-2 bg-neutral-900 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              3
            </span>
          </button>

          <button
            onClick={() => {
              setActiveCard(null);
              setTopOverlay(null);
              setShowTickets(false);
            }}
            className="text-neutral-700 hover:text-neutral-950 transition-colors"
            aria-label="Wallet Stack"
          >
            <Wallet className="w-6 h-6" />
          </button>

          <button
            onClick={() => setTopOverlay(topOverlay === 'alerts' ? null : 'alerts')}
            className="text-neutral-700 hover:text-neutral-950 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-6 h-6" />
          </button>

          <button
            onClick={() => setTopOverlay(topOverlay === 'menu' ? null : 'menu')}
            className="text-neutral-700 hover:text-neutral-950 transition-colors"
            aria-label="Menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Slate-Blue Tickets Bar */}
        <button
          onClick={() => setShowTickets(true)}
          className="relative z-50 w-full bg-[#5A8BA6] hover:bg-[#4E7B94] text-white text-left px-5 py-1.5 text-xs font-semibold tracking-wide shadow-sm transition-colors flex items-center justify-between"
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
        <div className="relative flex-1 w-full">
          {cards.map((card, index) => {
            const isActive = activeCard === card.id;
            const Icon = card.icon;

            return (
              <div
                key={card.id}
                onClick={() => {
                  if (!isActive) setActiveCard(card.id);
                }}
                style={getCardStyle(card.id, index)}
                className={`absolute inset-x-4 rounded-2xl shadow-lg transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
                  card.bg
                } ${card.text} ${isActive ? 'h-[455px] shadow-2xl' : 'h-[260px] cursor-pointer hover:brightness-105'}`}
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
                        className="flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-800"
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

                {/* CARD 2-6: Colored Wallet Cards */}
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
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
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
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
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
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white/15 placeholder-white/60 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                          />
                        </div>
                        <button
                          type="submit"
                          className="mt-auto w-full py-3 rounded-xl bg-white text-[#B84A6A] font-semibold text-sm hover:bg-white/90 transition-colors"
                        >
                          Pin New Trip to Home
                        </button>
                      </form>
                    )}

                    {/* Expanded Content: Profile (Joe Hendricks) */}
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
                        <p className="text-xs uppercase tracking-wider opacity-85">
                          Curated Near {tripLocation}
                        </p>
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
                              onClick={(e) => {
                                e.stopPropagation();
                                addDiscoveryToItinerary(spot);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white text-[#E8A142] text-xs font-bold hover:bg-white/90 transition-colors"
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
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPhoto(photo);
                              }}
                              className={`h-32 rounded-xl bg-gradient-to-br ${photo.gradient} p-3 flex flex-col justify-end text-left shadow-sm hover:scale-[1.02] transition-transform`}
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
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCheckIn(group.id);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white text-[#6B2E2E] text-xs font-bold flex items-center gap-1 hover:bg-white/90"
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
                    onClick={() => {
                      setActiveCard(null);
                      setTopOverlay(null);
                    }}
                    className="w-full text-left py-1.5 text-neutral-700 hover:text-neutral-950"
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
