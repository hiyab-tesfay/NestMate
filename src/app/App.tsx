import CreateListingForm from "./components/CreateListingForm";
import AuthPanel from "./components/AuthPanel";
import MessagesView from "./components/MessagesView";
import { useHouses } from "../hooks/useHouses";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { getMe, signOut, type Account } from "../services/authService";
import { getReviews, saveReview } from "../services/houseService";
import {
  MapPin, Search, Star, Heart, Bot, Send, Home,
  User, Bed, Bath, Maximize2, ChevronRight, ArrowLeft,
  Bell, Wifi, Car, TreePine, Zap, Dumbbell, Check,
  ChevronLeft, Mail, Plus, Sparkles, Filter,
  Building2, Shield, X,
} from "lucide-react";
import { fetchAIReply, type ChatMsg } from "../lib/aiChat";

// ─── Types ────────────────────────────────────────────────────────────────────
type View = "home" | "inbox" | "profile" | "survey";
type RightTab = "chat" | "detail" | "people";
interface Review { user: string; rating: number; text: string; date: string; }
interface House {
  id: number; title: string; address: string; price: number;
  beds: number; baths: number; sqft: number; type: string;
  available: string; image: string; images: string[];
  amenities: string[]; rating: number; reviewCount: number;
  interestedCount: number;
  latitude: number | null; longitude: number | null; owner_id: number | null;
  landlordName: string; landlordRating: number; description: string;
  reviews: Review[];
}
type AIChatMessage = { from: "me" | "bot"; text: string };
type AIChatProps = { msgs: AIChatMessage[]; setMsgs: Dispatch<SetStateAction<AIChatMessage[]>> };

const INIT_AI: { from: "bot" | "me"; text: string }[] = [
  { from: "bot", text: "Hey! I'm NestBot, your AI housing assistant. Based on your profile I'll find you the perfect place. What matters most to you in a home?" },
];



const SURVEY_QS = [
  { id: "status", q: "Which best describes you?", opts: ["Undergraduate Student", "Graduate Student", "Working Professional", "Looking to Sublease"] },
  { id: "budget", q: "What's your monthly budget?", opts: ["Under $1,000", "$1,000–$1,500", "$1,500–$2,000", "$2,000–$3,000", "$3,000+"] },
  { id: "cleanliness", q: "How would you describe your cleanliness?", opts: ["Very clean — I clean daily", "Clean — weekly tidying", "Moderate — I try my best", "Relaxed — not a priority"] },
  { id: "schedule", q: "What's your typical sleep schedule?", opts: ["Early Bird (up by 7am)", "Flexible", "Night Owl (up past midnight)"] },
  { id: "guests", q: "How often do you have guests over?", opts: ["Rarely or never", "Occasionally on weekends", "Often", "Frequent gatherings"] },
  { id: "pets", q: "Pets — what's your situation?", opts: ["I have pets", "Fine with others' pets", "I prefer no pets", "Allergic to pets"] },
  { id: "smoking", q: "Smoking preferences?", opts: ["Non-smoker, prefer smoke-free", "I smoke — outside only", "Indoor smoking is fine"] },
];

const AMENITY_ICON: Record<string, typeof Zap> = {
  "In-unit Laundry": Zap, "Laundry": Zap, "Dishwasher": Zap,
  "Pet Friendly": TreePine, "Dog Friendly": TreePine, "Backyard": TreePine, "Fireplace": TreePine,
  "Parking": Car, "Garage": Car,
  "AC": Shield, "Bike Storage": Shield,
  "Gym": Dumbbell,
  "WiFi Included": Wifi,
  "Furnished": Home, "Hardwood Floors": Home, "New Kitchen": Home, "Storage": Home,
  "Rooftop Deck": Building2,
};

const PALETTE = [
  "bg-amber-100 text-amber-700", "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700", "bg-purple-100 text-purple-700",
  "bg-rose-100 text-rose-700", "bg-cyan-100 text-cyan-700",
];

// ─── Shared Components ────────────────────────────────────────────────────────
function Avi({ ini, size = "md", idx = 0 }: { ini: string; size?: "sm" | "md" | "lg"; idx?: number }) {
  const sz = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-14 h-14 text-base" }[size];
  return (
    <div className={`${sz} ${PALETTE[idx % PALETTE.length]} rounded-full flex items-center justify-center font-semibold flex-shrink-0 select-none`}>
      {ini}
    </div>
  );
}

function Stars({ n, sm }: { n: number | string; sm?: boolean }) {
  const s = sm ? 10 : 12;
  const rating = Number(n);

  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={s}
          className={
            i <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-stone-200 text-stone-200"
          }
        />
      ))}
      <span className={`${sm ? "text-[10px]" : "text-xs"} text-stone-500 ml-0.5`}>
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

// ─── Map Area ─────────────────────────────────────────────────────────────────
function MapArea({ houses, selId, onSel }: { houses: House[]; selId: number | null; onSel: (h: House) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: 640 });
  const [zoom, setZoom] = useState(12);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(entries => {
      const box = entries[0].contentRect;
      setSize({ width: box.width, height: box.height });
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const located = houses.filter(h => h.latitude != null && h.longitude != null);
  const center = located.length ? {
    lat: located.reduce((sum, h) => sum + h.latitude!, 0) / located.length,
    lng: located.reduce((sum, h) => sum + h.longitude!, 0) / located.length,
  } : { lat: 37.8715, lng: -122.2730 };
  const mercator = (lat: number, lng: number) => {
    const sin = Math.sin(lat * Math.PI / 180);
    const world = 256 * 2 ** zoom;
    return { x: (lng + 180) / 360 * world,
      y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world };
  };
  const centerPoint = mercator(center.lat, center.lng);
  const scale = Math.max(size.width, size.height) / 640;
  const mapUrl = new URL('https://maps.googleapis.com/maps/api/staticmap');
  mapUrl.searchParams.set('center', `${center.lat},${center.lng}`);
  mapUrl.searchParams.set('zoom', String(zoom));
  mapUrl.searchParams.set('size', '640x640');
  mapUrl.searchParams.set('maptype', 'roadmap');
  mapUrl.searchParams.set('key', import.meta.env.VITE_MAPS_API || '');
  return (
    <div ref={ref} className="relative flex-1 min-w-0 overflow-hidden" style={{ background: "#D9D3C5" }}>
      {import.meta.env.VITE_MAPS_API ? <img alt="Map of listings" src={mapUrl.toString()} className="w-full h-full object-cover" /> :
        <div className="absolute inset-0 flex items-center justify-center text-sm text-stone-600">Set VITE_MAPS_API to display the map</div>}
      {/* Label */}
      <div className="absolute bottom-4 left-4 bg-white/80 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs text-stone-500 font-medium shadow-sm">
        Berkeley · Oakland, CA
      </div>
      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1 shadow-sm">
        {["+", "−"].map(c => (
          <button key={c} onClick={() => setZoom(z => Math.max(9, Math.min(16, z + (c === '+' ? 1 : -1))))} className="w-8 h-8 bg-white/90 backdrop-blur-sm rounded-lg text-stone-600 font-bold text-base flex items-center justify-center border border-stone-200/50">
            {c}
          </button>
        ))}
      </div>
      {/* only need to remember this part that iterates through housing to create buttons */}
      {/* Pins */}
      {located.map(house => {
        const sel = house.id === selId;
        const point = mercator(house.latitude!, house.longitude!);
        return (
          <button
            key={house.id}
            onClick={() => onSel(house)}
            className="absolute group"
            style={{
              left: `${size.width / 2 + (point.x - centerPoint.x) * scale}px`,
              top: `${size.height / 2 + (point.y - centerPoint.y) * scale}px`,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shadow-lg transition-all duration-150 whitespace-nowrap ${sel ? "bg-[#E55A1C] text-white scale-110 shadow-orange-300/60" : "bg-white text-stone-900 hover:scale-105 hover:shadow-xl hover:bg-orange-50"}`}>
              <MapPin size={9} className={sel ? "text-white" : "text-[#E55A1C]"} />
              ${Number(house.price).toLocaleString()}
            </div>
            <div className="flex justify-center mt-0.5">
              <div className={`w-1.5 h-1.5 rounded-full ${sel ? "bg-[#E55A1C]" : "bg-stone-400"}`} />
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─── House Card ───────────────────────────────────────────────────────────────
function HouseCard({ house, sel, onSel, fav, onFav }: { house: House; sel: boolean; onSel: (h: House) => void; fav: boolean; onFav: (id: number) => void }) {
  return (
    <div onClick={() => onSel(house)} className={`w-full text-left rounded-xl overflow-hidden transition-all border-2 bg-white shadow-sm cursor-pointer ${sel ? "border-[#E55A1C] shadow-orange-100" : "border-transparent hover:border-stone-200"}`}>
      <div className="relative h-36 bg-stone-100">
        {house.image && <img src={house.image} alt={house.title} className="w-full h-full object-cover" />}
        <button onClick={e => { e.stopPropagation(); onFav(house.id); }} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform">
          <Heart size={13} className={fav ? "fill-rose-500 text-rose-500" : "text-stone-400"} />
        </button>
        <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-full">{house.type}</span>
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-1">
          <p className="text-sm font-semibold text-stone-900 leading-tight">{house.title}</p>
          <span className="text-sm font-bold text-[#E55A1C] whitespace-nowrap">${house.price.toLocaleString()}<span className="text-[10px] font-normal text-stone-400">/mo</span></span>
        </div>
        <p className="text-xs text-stone-400 mt-0.5 truncate">{house.address}</p>
        <div className="flex items-center gap-3 mt-2 text-xs text-stone-500" style={{ fontFamily: "'DM Mono', monospace" }}>
          <span className="flex items-center gap-1"><Bed size={10} />{house.beds === 0 ? "Studio" : `${house.beds}bd`}</span>
          <span className="flex items-center gap-1"><Bath size={10} />{house.baths}ba</span>
          <span className="flex items-center gap-1"><Maximize2 size={10} />{house.sqft.toLocaleString()}ft²</span>
        </div>
        <div className="flex items-center justify-between mt-2">
          <Stars n={house.rating} sm />
          <span className="text-[10px] text-stone-400 flex items-center gap-0.5"><User size={9} />{house.interestedCount} interested</span>
        </div>
      </div>
    </div>
  );
}

// ─── AI Chat ──────────────────────────────────────────────────────────────────
function AIChat({ msgs, setMsgs }: AIChatProps) {
  const [inp, setInp] = useState("");
  const suggestions = ["Find me a 2BR under $2,500", "Best options for a grad student?", "Which places allow pets?", "Tell me about the Victorian house"];
  const [loading, setLoading] = useState(false);

  const send = async (text: string) => {
    const value = text.trim();
    if (!value || loading) return;

    setMsgs(prev => [...prev, { from: "me", text: value }]);
    setInp("");
    setLoading(true);

    try {
      const history: ChatMsg[] = msgs.map(message => ({
        role: message.from === "me" ? "user" : "assistant",
        content: message.text,
      }));
      const reply = await fetchAIReply(value, history);
      setMsgs(prev => [...prev, { from: "bot", text: reply }]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown error";
      setMsgs(prev => [...prev, { from: "bot", text: `The AI service is unavailable right now: ${detail}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-stone-100 flex items-center gap-2.5 flex-shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-sm flex-shrink-0">
          <Sparkles size={15} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-900">NestBot</p>
          <p className="text-xs text-stone-400">AI Housing Assistant</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-[10px] text-emerald-600 font-medium">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Online
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {msgs.map((m, i) => (
          <div key={`${m.from}-${i}`} className={`flex gap-2 ${m.from === "me" ? "justify-end" : "justify-start"}`}>
            {m.from === "bot" && (
              <div className="w-7 h-7 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot size={13} className="text-orange-600" />
              </div>
            )}
            <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.from === "me" ? "bg-[#E55A1C] text-white rounded-tr-sm" : "bg-stone-100 text-stone-800 rounded-tl-sm"}`}>
              {m.text}
            </div>
          </div>
        ))}
        {msgs.length === 1 && (
          <div className="space-y-2 pt-1">
            {suggestions.map(s => (
              <button key={s} onClick={() => void send(s)} className="w-full text-left text-xs px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-orange-50 hover:border-orange-200 transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="p-4 border-t border-stone-100 flex-shrink-0 flex gap-2">
        <input value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void send(inp); } }} placeholder="Ask about housing..." className="flex-1 text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 transition-shadow" />
        <button onClick={() => void send(inp)} disabled={!inp.trim() || loading} className="w-10 h-10 rounded-xl bg-[#E55A1C] text-white flex items-center justify-center hover:bg-orange-700 disabled:opacity-40 transition-colors flex-shrink-0">
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}

// ─── House Detail ─────────────────────────────────────────────────────────────
function HouseDetail({ house, fav, onFav, onPeople, onMessage, interested, onInterest }: { house: House; fav: boolean; onFav: (id: number) => void; onPeople: () => void; onMessage: (id: number) => void; interested: boolean; onInterest: (id: number) => void }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [showRv, setShowRv] = useState(false);
  const [rvText, setRvText] = useState("");
  const [allRvs, setReviews] = useState<Review[]>([]);
  const [rvRating, setRvRating] = useState(5);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    setImgIdx(0);
    setReviews([]);
    getReviews(house.id).then(setReviews).catch(() => setReviewError('Could not load reviews'));
  }, [house.id]);

  const addRv = async () => {
    if (!rvText.trim()) return;
    try {
      await saveReview(house.id, rvRating, rvText);
      setReviews(await getReviews(house.id));
      setRvText(""); setShowRv(false); setReviewError("");
    } catch (error) { setReviewError(error instanceof Error ? error.message : 'Could not save review'); }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Photo slider */}
      <div className="relative h-52 bg-stone-200 flex-shrink-0">
        {house.images[imgIdx] && <img src={house.images[imgIdx]} alt={house.title} className="w-full h-full object-cover" />}
        <button onClick={() => onFav(house.id)} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow hover:scale-110 transition-transform">
          <Heart size={14} className={fav ? "fill-rose-500 text-rose-500" : "text-stone-400"} />
        </button>
        {house.images.length > 1 && (
          <>
            <button onClick={() => setImgIdx(Math.max(0, imgIdx - 1))} className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/80 flex items-center justify-center shadow">
              <ChevronLeft size={14} />
            </button>
            <button onClick={() => setImgIdx(Math.min(house.images.length - 1, imgIdx + 1))} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/80 flex items-center justify-center shadow">
              <ChevronRight size={14} />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
              {house.images.map((_, i) => (
                <div key={i} className={`rounded-full transition-all ${i === imgIdx ? "w-4 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/50"}`} />
              ))}
            </div>
          </>
        )}
        <span className="absolute bottom-3 left-3 bg-black/50 text-white text-[10px] font-medium px-2 py-0.5 rounded-full">{house.type}</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Header */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-bold text-stone-900 leading-tight" style={{ fontFamily: "Fraunces, serif" }}>{house.title}</h2>
            <div className="text-right shrink-0">
              <span className="text-xl font-bold text-[#E55A1C]">${house.price.toLocaleString()}</span>
              <span className="text-xs text-stone-400">/mo</span>
            </div>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">{house.address}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-stone-600" style={{ fontFamily: "'DM Mono', monospace" }}>
            <span className="flex items-center gap-1"><Bed size={11} />{house.beds === 0 ? "Studio" : `${house.beds} BD`}</span>
            <span className="flex items-center gap-1"><Bath size={11} />{house.baths} BA</span>
            {house.sqft > 0 && <span className="flex items-center gap-1"><Maximize2 size={11} />{house.sqft.toLocaleString()} ft²</span>}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Stars n={house.rating} />
            <span className="text-xs text-stone-400">({allRvs.length} reviews)</span>
          </div>
        </div>

        {/* Availability */}
        <div className="flex items-center gap-2 text-sm bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl border border-emerald-100">
          <Check size={13} />
          <span className="font-medium">Available {house.available}</span>
        </div>

        {/* Interested button */}
        <button
          onClick={() => onInterest(house.id)}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${
            interested
              ? "bg-[#E55A1C] text-white hover:bg-orange-700"
              : "bg-stone-100 text-stone-700 hover:bg-orange-50 hover:text-[#E55A1C] border border-stone-200 hover:border-orange-200"
          }`}
        >
          <User size={14} />
          {interested ? "You're interested — remove me" : "I'm interested in this place"}
        </button>

        {/* Description */}
        <p className="text-sm text-stone-600 leading-relaxed">{house.description}</p>

        {/* Amenities */}
        <div>
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-2">Amenities</p>
          <div className="flex flex-wrap gap-1.5">
            {house.amenities.map(a => {
              const Icon = AMENITY_ICON[a] ?? Check;
              return (
                <span key={a} className="flex items-center gap-1.5 text-xs bg-stone-100 text-stone-700 px-2.5 py-1.5 rounded-lg">
                  <Icon size={10} className="text-stone-500" />{a}
                </span>
              );
            })}
          </div>
        </div>

        {/* Landlord */}
        <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-100">
          <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center text-sm font-bold text-stone-600 shrink-0">
            {house.landlordName.split(" ").map(n => n[0]).join("")}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-stone-800">{house.landlordName}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Stars n={house.landlordRating} sm />
              <span className="text-[10px] text-stone-400">· Landlord</span>
            </div>
          </div>
          {house.owner_id && <button onClick={() => onMessage(house.owner_id!)} className="text-xs font-medium text-[#E55A1C] hover:underline shrink-0">Message</button>}
        </div>

        {/* People Interested */}
        <button onClick={onPeople} className="w-full flex items-center justify-between px-4 py-3 bg-orange-50 border border-orange-100 text-orange-700 rounded-xl hover:bg-orange-100 transition-colors">
          <span className="flex items-center gap-2 text-sm font-medium">
            <User size={13} />
            Message another member
          </span>
          <ChevronRight size={13} />
        </button>

        {/* Reviews */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Reviews</p>
            <button onClick={() => setShowRv(v => !v)} className="text-xs font-medium text-[#E55A1C] hover:underline">
              {showRv ? "Cancel" : "+ Write a review"}
            </button>
          </div>
          {showRv && (
            <div className="mb-3 space-y-2">
              <select value={rvRating} onChange={e => setRvRating(Number(e.target.value))} className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5" aria-label="Rating">
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}
              </select>
              <textarea value={rvText} onChange={e => setRvText(e.target.value)} placeholder="Share your experience..." className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 resize-none" rows={3} />
              <button onClick={() => void addRv()} className="w-full py-2 bg-[#E55A1C] text-white text-sm font-medium rounded-xl hover:bg-orange-700 transition-colors">Submit</button>
            </div>
          )}
          {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}
          <div className="space-y-3">
            {allRvs.map((r, i) => (
              <div key={i} className="pb-3 border-b border-stone-100 last:border-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-stone-800">{r.user}</span>
                  <span className="text-xs text-stone-400">{new Date(r.date).toLocaleDateString()}</span>
                </div>
                <Stars n={r.rating} sm />
                <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── People Panel ─────────────────────────────────────────────────────────────
function PeoplePanel({ onChat, onBack }: { onChat: (id: number) => void; onBack: () => void }) {
  const [members, setMembers] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => {
    fetch('/api/messages/users').then(r => r.json()).then((rows: { id: number; name: string }[]) => setMembers(rows.map(m => ({ ...m, id: Number(m.id) })))).catch(() => setMembers([]));
  }, []);
  return <div className="p-4 space-y-3">
    <button onClick={onBack} className="text-xs text-orange-700">← Back to listing</button>
    <h2 className="font-bold">Message a member</h2>
    <p className="text-xs text-stone-500">Registered members</p>
    {members.map(member => <button key={member.id} onClick={() => onChat(member.id)} className="block w-full text-left p-3 rounded-xl bg-stone-100 hover:bg-orange-50">{member.name}</button>)}
    {!members.length && <p className="text-sm text-stone-500">No other members yet.</p>}
  </div>;
}

// ─── Survey View ──────────────────────────────────────────────────────────────
function SurveyView({ onDone }: { onDone: (a: Record<string, string>) => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const q = SURVEY_QS[step];
  const progress = (step / SURVEY_QS.length) * 100;

  const pick = (opt: string) => {
    setPicked(opt);
    const next = { ...answers, [q.id]: opt };
    setAnswers(next);
    setTimeout(() => {
      setPicked(null);
      if (step === SURVEY_QS.length - 1) onDone(next);
      else setStep(s => s + 1);
    }, 250);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center px-6" style={{ background: "#F5F3EF" }}>
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="flex justify-between text-xs text-stone-400 font-medium mb-2">
            <span>Step {step + 1} of {SURVEY_QS.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="h-1.5 bg-stone-200 rounded-full overflow-hidden">
            <div className="h-1.5 bg-[#E55A1C] rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-stone-900 mb-8 text-center" style={{ fontFamily: "Fraunces, serif" }}>{q.q}</h2>
        <div className="space-y-3">
          {q.opts.map(opt => (
            <button key={opt} onClick={() => pick(opt)} className={`w-full text-left px-5 py-4 rounded-2xl border-2 font-medium text-sm transition-all duration-150 ${picked === opt ? "border-[#E55A1C] bg-orange-50 text-orange-700 scale-[0.98]" : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"}`}>
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${picked === opt ? "border-[#E55A1C] bg-[#E55A1C]" : "border-stone-300"}`}>
                  {picked === opt && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                {opt}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Profile View ─────────────────────────────────────────────────────────────
function ProfileView({ answers, done, onSurvey, favs, houses, account }: { answers: Record<string, string>; done: boolean; onSurvey: () => void; favs: Set<number>; houses: House[]; account: Account }) {
  const favHouses = houses.filter(h => favs.has(h.id));
  const [showForm, setShowForm] = useState(false);
  return (
    <div className="h-full overflow-y-auto" style={{ background: "#F5F3EF" }}>
      <div className="max-w-2xl mx-auto py-8 px-6 space-y-6">
        {/* Profile card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-2xl font-bold text-white shadow-md shrink-0">
              {account.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-stone-900" style={{ fontFamily: "Fraunces, serif" }}>Your Profile</h2>
              <p className="text-sm text-stone-400 mt-0.5">{account.name} · {account.email}</p>
              {done ? (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {answers.status && <span className="text-xs bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full font-medium">{answers.status}</span>}
                  {answers.budget && <span className="text-xs bg-stone-100 text-stone-700 px-2.5 py-1 rounded-full font-medium">{answers.budget}/mo</span>}
                  {answers.schedule && <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full font-medium">{answers.schedule}</span>}
                </div>
              ) : (
                <button onClick={onSurvey} className="mt-3 px-4 py-2 bg-[#E55A1C] text-white text-sm font-medium rounded-xl hover:bg-orange-700 transition-colors">
                  Complete your profile survey →
                </button>
              )}
            </div>
          </div>
          {done && (
            <div className="mt-5 pt-5 border-t border-stone-100 grid grid-cols-2 gap-3">
              {Object.entries(answers).map(([k, v]) => (
                <div key={k} className="bg-stone-50 rounded-xl p-3">
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{k}</p>
                  <p className="text-sm font-medium text-stone-800 mt-0.5 leading-tight">{v}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved listings */}
        <div>
          <h3 className="text-sm font-bold text-stone-900 mb-3 flex items-center gap-2">
            <Heart size={13} className="text-rose-500 fill-rose-500" />
            Saved Listings ({favHouses.length})
          </h3>
          {favHouses.length > 0 ? (
            <div className="space-y-3">
              {favHouses.map(h => (
                <div key={h.id} className="bg-white rounded-xl p-3 shadow-sm border border-stone-100 flex items-center gap-3">
                  <img src={h.image} alt={h.title} className="w-16 h-16 rounded-lg object-cover bg-stone-100 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{h.title}</p>
                    <p className="text-xs text-stone-400 truncate mt-0.5">{h.address}</p>
                    <p className="text-sm font-bold text-[#E55A1C] mt-1">${h.price.toLocaleString()}/mo</p>
                  </div>
                  <Stars n={h.rating} sm />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-stone-100 shadow-sm">
              <Heart size={28} className="text-stone-200 mx-auto mb-2" />
              <p className="text-sm text-stone-400">No saved listings yet — heart a house to save it here.</p>
            </div>
          )}
        </div>

        {/* List your space */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-stone-900">List Your Space</h3>
            <button onClick={() => setShowForm(v => !v)} className="text-xs font-medium text-[#E55A1C] hover:underline flex items-center gap-1">
              {showForm ? <X size={12} /> : <Plus size={12} />}
              {showForm ? "Cancel" : "Create listing"}
            </button>
          </div>
          <p className="text-xs text-stone-400">Have a room or unit to sublease? Publish a listing for other members.</p>
          {showForm && <CreateListingForm addHouse={addHouse} />}
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    getMe().then(setAccount).catch(() => setAccount(null)).finally(() => setAuthReady(true));
  }, []);
  const [view, setView] = useState<View>("home");
  const [selHouse, setSelHouse] = useState<House | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("chat");
  const [favs, setFavs] = useState<Set<number>>(new Set());
  const [interestedHouses, setInterestedHouses] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");
  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [aiMsgs, setAiMsgs] = useState(INIT_AI);
  const [surveyAns, setSurveyAns] = useState<Record<string, string>>({});
  const [surveyDone, setSurveyDone] = useState(false);

  const {
    houses,
    loading,
    error,
    addHouse,
    reload,
  } = useHouses();

  useEffect(() => { if (account) void reload(); }, [account?.id]);

  const filtered = houses.filter((h: any) =>
    h.title.toLowerCase().includes(query.toLowerCase()) ||
    h.address.toLowerCase().includes(query.toLowerCase())
  );

  const toggleFav = (id: number) => setFavs(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleInterest = (id: number) => setInterestedHouses(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  //gets called when pin on map selected and sets the selected house and right tab to detail
  const pickHouse = (h: House) => { setSelHouse(h); setRightTab("detail"); };

  const openDm = (id: number) => { setSelectedContactId(id); setView("inbox"); };

  const finishSurvey = (a: Record<string, string>) => { setSurveyAns(a); setSurveyDone(true); setView("profile"); };

  const NAV = [
    { id: "home" as const, label: "Search", Icon: Search },
    { id: "inbox" as const, label: "Inbox", Icon: Mail },
    { id: "profile" as const, label: "Profile", Icon: User },
  ];

  if (!authReady) return <div className="p-6">Loading NestMate...</div>;
  if (!account) return <AuthPanel onAuth={setAccount} />;

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", background: "#F5F3EF" }}>
      {/* Nav */}
      <nav className="shrink-0 h-14 bg-white border-b border-stone-100 flex items-center px-4 gap-3 shadow-sm z-10">
        <button onClick={() => setView("home")} className="flex items-center gap-2 shrink-0 mr-1">
          <div className="w-7 h-7 rounded-lg bg-[#E55A1C] flex items-center justify-center shadow-sm">
            <Home size={13} className="text-white" />
          </div>
          <span className="text-base font-bold text-stone-900 tracking-tight" style={{ fontFamily: "Fraunces, serif" }}>nestmate</span>
        </button>

        {view === "home" && (
          <div className="relative flex-1 max-w-sm">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search address, neighborhood..." className="w-full text-sm bg-stone-100 rounded-xl pl-8 pr-4 py-2 outline-none focus:ring-2 focus:ring-orange-300 transition-shadow" />
          </div>
        )}

        <div className="flex-1" />

        {/* Nav links */}
        <div className="flex items-center gap-0.5">
          {NAV.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setView(id)} className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${view === id ? "bg-orange-100 text-[#E55A1C]" : "text-stone-500 hover:bg-stone-100 hover:text-stone-800"}`}>
              <Icon size={13} />{label}
              {id === "inbox" && 2 > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E55A1C] text-white text-[9px] font-bold flex items-center justify-center">2</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 ml-1">
          <button className="w-8 h-8 rounded-xl hover:bg-stone-100 flex items-center justify-center text-stone-400 hover:text-stone-600 transition-colors">
            <Bell size={15} />
          </button>
          <button onClick={() => { void signOut().then(() => setAccount(null)); }} title="Sign out" className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
            {account.name.slice(0, 2).toUpperCase()}
          </button>
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 overflow-hidden">
        {/* HOME */}
        {view === "home" && (
          <div className="flex h-full">
            {/* Left: house list */}
            <div className="w-[278px] shrink-0 flex flex-col border-r border-stone-200 bg-white">
              <div className="px-3 py-2.5 border-b border-stone-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">{filtered.length} listings nearby</span>
                <button className="flex items-center gap-1 text-xs text-stone-400 hover:text-stone-700 px-2 py-1 rounded-lg hover:bg-stone-100 transition-colors">
                  <Filter size={11} />Filters
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {loading && <p className="text-xs text-stone-500">Loading listings...</p>}
                {error && <p className="text-xs text-red-700">{error}</p>}
                {filtered.map(h => (
                  <HouseCard key={h.id} house={h} sel={selHouse?.id === h.id} onSel={pickHouse} fav={favs.has(h.id)} onFav={toggleFav} />
                ))}
              </div>
            </div>
            
            {/* structure of main app where map is */}
            {/* Center: Map */}
            <MapArea houses={filtered} selId={selHouse?.id ?? null} onSel={pickHouse} />

            {/* Right panel */}
            <div className="w-[360px] shrink-0 flex flex-col border-l border-stone-200 bg-white">
              {/* Tabs */}
              <div className="shrink-0 flex border-b border-stone-100">
                {([
                  { id: "chat" as RightTab, label: "AI Chat", Icon: Bot },
                  ...(selHouse ? [
                    { id: "detail" as RightTab, label: "Listing", Icon: Building2 },
                    { id: "people" as RightTab, label: "People", Icon: User },
                  ] : []),
                ]).map(({ id, label, Icon }) => (
                  <button key={id} onClick={() => setRightTab(id)} className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-colors ${rightTab === id ? "border-[#E55A1C] text-[#E55A1C]" : "border-transparent text-stone-400 hover:text-stone-600"}`}>
                    <Icon size={13} />{label}
                  </button>
                ))}
              </div>
              {/* Panel */}
              <div className="flex-1 overflow-hidden">
                {rightTab === "chat" && <AIChat msgs={aiMsgs} setMsgs={setAiMsgs} />}
                {rightTab === "detail" && selHouse && <HouseDetail house={selHouse} fav={favs.has(selHouse.id)} onFav={toggleFav} onPeople={() => setRightTab("people")} onMessage={openDm} interested={interestedHouses.has(selHouse.id)} onInterest={toggleInterest} />}
                {rightTab === "people" && selHouse && <PeoplePanel onChat={openDm} onBack={() => setRightTab("detail")} />}
              </div>
            </div>
          </div>
        )}

        {/* INBOX */}
        {view === "inbox" && (
          <div className="h-full p-6">
            <MessagesView me={account} selectedId={selectedContactId} />
          </div>
        )}

        {/* PROFILE */}
        {view === "profile" && (
          <ProfileView answers={surveyAns} done={surveyDone} onSurvey={() => setView("survey")} favs={favs} houses={houses} account={account} />
        )}

        {/* SURVEY */}
        {view === "survey" && <SurveyView onDone={finishSurvey} />}
      </main>
    </div>
  );
}
