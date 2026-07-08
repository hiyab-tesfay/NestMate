import { useState, type Dispatch, type SetStateAction } from "react";
import {
  MapPin, Search, Star, Heart, Bot, Send, Home,
  User, Bed, Bath, Maximize2, ChevronRight, ArrowLeft,
  Bell, Wifi, Car, TreePine, Zap, Dumbbell, Check,
  ChevronLeft, Mail, Plus, Sparkles, Filter,
  Building2, Shield, X,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type View = "home" | "inbox" | "profile" | "survey";
type RightTab = "chat" | "detail" | "people";
interface Review { user: string; rating: number; text: string; date: string; }
interface House {
  id: number; title: string; address: string; price: number;
  beds: number; baths: number; sqft: number; type: string;
  available: string; image: string; images: string[];
  amenities: string[]; rating: number; reviewCount: number;
  pinX: number; pinY: number; interestedCount: number;
  landlordName: string; landlordRating: number; description: string;
  reviews: Review[];
}
interface UserProfile {
  id: number; name: string; initials: string; age: number;
  major: string; year: string; budget: string; cleanliness: string;
  schedule: string; pets: boolean; smoking: boolean; bio: string;
}
type Msg = { from: "me" | "them"; text: string; time: string };
type Convos = Record<number, Msg[]>;

// ─── Data ─────────────────────────────────────────────────────────────────────
const HOUSES: House[] = [
  {
    id: 1, title: "Bright Corner 2BR", address: "1247 Telegraph Ave, Berkeley, CA 94704",
    price: 2850, beds: 2, baths: 1, sqft: 920, type: "Apartment", available: "Aug 1, 2026",
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&h=400&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&h=400&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=600&h=400&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=400&fit=crop&auto=format",
    ],
    amenities: ["In-unit Laundry", "Pet Friendly", "Parking", "AC", "Gym"],
    rating: 4.7, reviewCount: 18, pinX: 38, pinY: 32, interestedCount: 11,
    landlordName: "Sarah Kim", landlordRating: 4.9,
    description: "Bright corner unit in Southside. Walking distance to campus, shops, and BART. Large windows, hardwood floors throughout, updated kitchen.",
    reviews: [
      { user: "Alex M.", rating: 5, text: "Amazing location, responsive landlord. Loved my time here!", date: "May 2026" },
      { user: "Jordan T.", rating: 4, text: "Great place, a bit noisy on weekends but worth it for the location.", date: "Mar 2026" },
      { user: "Riley S.", rating: 5, text: "Modern appliances, clean, landlord fixes issues fast.", date: "Jan 2026" },
    ],
  },
  {
    id: 2, title: "Cozy Studio, Furnished", address: "842 Durant Ave, Berkeley, CA 94710",
    price: 1750, beds: 0, baths: 1, sqft: 460, type: "Studio", available: "Jul 15, 2026",
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=400&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=400&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&h=400&fit=crop&auto=format",
    ],
    amenities: ["Furnished", "WiFi Included", "AC", "Bike Storage"],
    rating: 4.3, reviewCount: 9, pinX: 57, pinY: 55, interestedCount: 6,
    landlordName: "Marcus Chen", landlordRating: 4.6,
    description: "Fully furnished studio — all utilities and WiFi included. Perfect for a grad student or working professional who wants zero setup hassle.",
    reviews: [
      { user: "Priya K.", rating: 4, text: "Perfect for one person. Love that everything is included.", date: "Apr 2026" },
      { user: "Sam W.", rating: 5, text: "Super clean and modern. Exactly as described.", date: "Feb 2026" },
    ],
  },
  {
    id: 3, title: "4BR Victorian House", address: "2109 Haste St, Berkeley, CA 94704",
    price: 5200, beds: 4, baths: 2, sqft: 1840, type: "House", available: "Aug 15, 2026",
    image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop&auto=format",
    ],
    amenities: ["Backyard", "Garage", "Dishwasher", "Pet Friendly", "Fireplace"],
    rating: 4.9, reviewCount: 31, pinX: 24, pinY: 62, interestedCount: 17,
    landlordName: "Diana Flores", landlordRating: 5.0,
    description: "Stunning Victorian with original hardwood floors, bay windows, and a private backyard. $1,300/room when split 4 ways. Diana is consistently rated the best landlord in Berkeley.",
    reviews: [
      { user: "Chris B.", rating: 5, text: "Dream house! The backyard is perfect for summer. Diana is the best landlord I've ever had.", date: "Jun 2026" },
      { user: "Nadia R.", rating: 5, text: "Beautiful space, well-maintained, ideal for housemates.", date: "Apr 2026" },
    ],
  },
  {
    id: 4, title: "3BR Near MacArthur BART", address: "519 Adeline St, Oakland, CA 94607",
    price: 3400, beds: 3, baths: 2, sqft: 1200, type: "Apartment", available: "Aug 1, 2026",
    image: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600&h=400&fit=crop&auto=format",
    images: ["https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600&h=400&fit=crop&auto=format"],
    amenities: ["Rooftop Deck", "In-unit Laundry", "AC", "Dog Friendly"],
    rating: 4.4, reviewCount: 14, pinX: 70, pinY: 44, interestedCount: 9,
    landlordName: "Tom Okafor", landlordRating: 4.7,
    description: "Spacious 3-bedroom with exclusive rooftop deck access. Steps from MacArthur BART. Perfect for young professionals who need an easy commute.",
    reviews: [
      { user: "Ming L.", rating: 4, text: "Great location for commuters. Rooftop deck is a major bonus!", date: "May 2026" },
      { user: "Dev P.", rating: 5, text: "Best apartment I've lived in. Worth every penny.", date: "Mar 2026" },
    ],
  },
  {
    id: 5, title: "Sunny 1BR in Rockridge", address: "412 College Ave, Oakland, CA 94618",
    price: 2100, beds: 1, baths: 1, sqft: 650, type: "Apartment", available: "Jul 1, 2026",
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=400&fit=crop&auto=format",
    images: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=400&fit=crop&auto=format"],
    amenities: ["Hardwood Floors", "New Kitchen", "Storage", "Laundry"],
    rating: 4.6, reviewCount: 22, pinX: 80, pinY: 72, interestedCount: 5,
    landlordName: "Jennifer Park", landlordRating: 4.8,
    description: "Charming 1BR right on the Rockridge strip. Walk to Zachary's Pizza, Belotti, and BART. Brand-new kitchen with quartz counters.",
    reviews: [
      { user: "Sam T.", rating: 5, text: "Perfect spot. The new kitchen is a real upgrade, and the location is unbeatable.", date: "Jun 2026" },
    ],
  },
];

const USERS: UserProfile[] = [
  { id: 1, name: "Alex Martinez", initials: "AM", age: 22, major: "Computer Science", year: "Junior", budget: "$1,500–2,500", cleanliness: "Very Clean", schedule: "Night Owl", pets: false, smoking: false, bio: "Looking for 2–3 roommates near campus. Chill and reliable, just need consistent housemates." },
  { id: 2, name: "Jordan Thompson", initials: "JT", age: 24, major: "Biology", year: "PhD Student", budget: "$1,800–2,800", cleanliness: "Clean", schedule: "Early Bird", pets: true, smoking: false, bio: "PhD student who studies a lot. I have a cat named Mochi — she's very well-behaved." },
  { id: 3, name: "Priya Kumar", initials: "PK", age: 21, major: "Economics", year: "Senior", budget: "$1,200–2,000", cleanliness: "Moderate", schedule: "Flexible", pets: false, smoking: false, bio: "Outgoing and love cooking. Looking for social housemates who enjoy hosting occasionally." },
  { id: 4, name: "Sam Wilson", initials: "SW", age: 23, major: "Architecture", year: "Master's", budget: "$2,000–3,000", cleanliness: "Very Clean", schedule: "Night Owl", pets: false, smoking: false, bio: "Design student, always have projects running. Looking for creative, easygoing housemates." },
  { id: 5, name: "Riley Santos", initials: "RS", age: 22, major: "Mathematics", year: "Junior", budget: "$1,500–2,200", cleanliness: "Clean", schedule: "Flexible", pets: false, smoking: false, bio: "Introverted but friendly. Reliable with shared chores and costs." },
  { id: 6, name: "Morgan Lee", initials: "ML", age: 25, major: "Engineering", year: "Grad Student", budget: "$2,200–3,200", cleanliness: "Very Clean", schedule: "Early Bird", pets: false, smoking: false, bio: "Working in tech part-time while finishing my Master's. Need a quiet, clean home base." },
];

const INIT_CONVOS: Convos = {
  1: [
    { from: "them", text: "Hey! Saw you're also interested in the Telegraph Ave place. Have you toured it yet?", time: "10:32 AM" },
    { from: "me", text: "Not yet! Planning to go Thursday. You?", time: "10:45 AM" },
    { from: "them", text: "Same day! Maybe we could go together and see if we'd be a good match?", time: "10:47 AM" },
  ],
  2: [
    { from: "them", text: "Hi! I noticed we both saved the Victorian on Haste. Are you looking for 3 roommates?", time: "Yesterday" },
    { from: "me", text: "Yes! Budget around $1,300/room. Do you have a group already?", time: "Yesterday" },
  ],
  3: [], 4: [], 5: [], 6: [],
};

const INIT_AI: { from: "bot" | "me"; text: string }[] = [
  { from: "bot", text: "Hey! I'm NestBot, your AI housing assistant. Based on your profile I'll find you the perfect place. What matters most to you in a home?" },
];

const AI_REPLIES: Record<string, string> = {
  "2br": "I found 2 strong 2BR options: the Bright Corner on Telegraph ($2,850/mo, ★4.7 — great landlord) and the 3BR on Adeline split three ways at ~$1,133/person. Want me to compare them?",
  "grad": "For grad students I'd recommend the Furnished Studio on Durant ($1,750 all-in — utilities + WiFi included) or the 2BR on Telegraph to split with a housemate. Both are close to campus with highly-rated landlords.",
  "pet": "3 pet-friendly listings in the area: the 2BR on Telegraph, the 4BR Victorian on Haste (has a backyard — great for dogs!), and the 3BR in Oakland. The Victorian is the most popular.",
  "victorian": "The Victorian on Haste St is stunning — 4BD, 2BA, 1,840 sqft, rated 4.9/5 with 31 reviews. Split 4 ways it's ~$1,300/room. 17 people are interested so I'd move fast.",
  "cheap": "Most affordable: the Furnished Studio at $1,750/mo (all utilities included — best value) or the Sunny 1BR in Rockridge at $2,100/mo. The studio is available now if you need to move quickly.",
  "default": "Based on what's available nearby, I'd start with the Bright Corner 2BR — strong reviews, a responsive landlord, and 11 people interested so you could find a roommate easily. Want to see it?",
};

function getAIReply(input: string): string {
  const l = input.toLowerCase();
  if (l.includes("2br") || l.includes("2 bed") || l.includes("2500")) return AI_REPLIES["2br"];
  if (l.includes("grad") || l.includes("student") || l.includes("phd")) return AI_REPLIES["grad"];
  if (l.includes("pet") || l.includes("dog") || l.includes("cat")) return AI_REPLIES["pet"];
  if (l.includes("victorian") || l.includes("backyard") || l.includes("haste")) return AI_REPLIES["victorian"];
  if (l.includes("cheap") || l.includes("afford") || l.includes("budget") || l.includes("1500") || l.includes("1,500")) return AI_REPLIES["cheap"];
  return AI_REPLIES["default"];
}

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

function Stars({ n, sm }: { n: number; sm?: boolean }) {
  const s = sm ? 10 : 12;
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={s} className={i <= Math.round(n) ? "fill-amber-400 text-amber-400" : "fill-stone-200 text-stone-200"} />
      ))}
      <span className={`${sm ? "text-[10px]" : "text-xs"} text-stone-500 ml-0.5`}>{n.toFixed(1)}</span>
    </span>
  );
}


//TODO: add google maps integration here add housing datapoints with those pindrops
//ask claude for a react export or something where we can just plug in maps api key then add pindrops onto it off that
// ─── Map Area ─────────────────────────────────────────────────────────────────
function MapArea({ houses, selId, onSel }: { houses: House[]; selId: number | null; onSel: (h: House) => void }) {
  return (
    <div className="relative flex-1 min-w-0 overflow-hidden" style={{ background: "#D9D3C5" }}>
      {/* Road grid */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: [
          "linear-gradient(rgba(255,255,255,0.6) 3px, transparent 3px)",
          "linear-gradient(90deg, rgba(255,255,255,0.6) 3px, transparent 3px)",
          "linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
          "linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)",
        ].join(","),
        backgroundSize: "128px 128px, 128px 128px, 32px 32px, 32px 32px",
      }} />
      {/* Parks */}
      <div className="absolute rounded-2xl" style={{ left: "7%", top: "9%", width: "13%", height: "17%", background: "rgba(110,175,90,0.42)" }} />
      <div className="absolute rounded-xl" style={{ left: "63%", top: "62%", width: "8%", height: "10%", background: "rgba(110,175,90,0.36)" }} />
      <div className="absolute rounded-lg" style={{ left: "46%", top: "14%", width: "5%", height: "7%", background: "rgba(110,175,90,0.3)" }} />
      {/* Building blocks */}
      {[{ l: "18%", t: "31%", w: "7%", h: "9%" }, { l: "51%", t: "29%", w: "6%", h: "8%" }, { l: "73%", t: "20%", w: "5%", h: "7%" }, { l: "31%", t: "72%", w: "8%", h: "7%" }].map((b, i) => (
        <div key={i} className="absolute rounded opacity-20" style={{ left: b.l, top: b.t, width: b.w, height: b.h, background: "#7A6E5E" }} />
      ))}
      {/* Label */}
      <div className="absolute bottom-4 left-4 bg-white/80 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs text-stone-500 font-medium shadow-sm">
        Berkeley · Oakland, CA
      </div>
      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1 shadow-sm">
        {["+", "−"].map(c => (
          <div key={c} className="w-8 h-8 bg-white/90 backdrop-blur-sm rounded-lg text-stone-600 font-bold text-base flex items-center justify-center select-none cursor-default border border-stone-200/50">
            {c}
          </div>
        ))}
      </div>
      {/* Pins */}
      {houses.map(house => {
        const sel = house.id === selId;
        return (
          <button
            key={house.id}
            onClick={() => onSel(house)}
            className="absolute group"
            style={{ left: `${house.pinX}%`, top: `${house.pinY}%`, transform: "translate(-50%, -100%)" }}
          >
            <div className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shadow-lg transition-all duration-150 whitespace-nowrap ${sel ? "bg-[#E55A1C] text-white scale-110 shadow-orange-300/60" : "bg-white text-stone-900 hover:scale-105 hover:shadow-xl hover:bg-orange-50"}`}>
              <MapPin size={9} className={sel ? "text-white" : "text-[#E55A1C]"} />
              ${house.price.toLocaleString()}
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
        <img src={house.image} alt={house.title} className="w-full h-full object-cover" />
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
function AIChat({ msgs, setMsgs }: { msgs: { from: "bot" | "me"; text: string }[]; setMsgs: Dispatch<SetStateAction<{ from: "bot" | "me"; text: string }[]>> }) {
  const [inp, setInp] = useState("");
  const suggestions = ["Find me a 2BR under $2,500", "Best options for a grad student?", "Which places allow pets?", "Tell me about the Victorian house"];

  const send = (text: string) => {
    if (!text.trim()) return;
    setMsgs(p => [...p, { from: "me", text }]);
    setInp("");
    setTimeout(() => setMsgs(p => [...p, { from: "bot", text: getAIReply(text) }]), 700);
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
          <div key={i} className={`flex gap-2 ${m.from === "me" ? "justify-end" : "justify-start"}`}>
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
              <button key={s} onClick={() => send(s)} className="w-full text-left text-xs px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-orange-50 hover:border-orange-200 transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="p-4 border-t border-stone-100 flex-shrink-0 flex gap-2">
        <input value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => e.key === "Enter" && send(inp)} placeholder="Ask about housing..." className="flex-1 text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 transition-shadow" />
        <button onClick={() => send(inp)} disabled={!inp.trim()} className="w-10 h-10 rounded-xl bg-[#E55A1C] text-white flex items-center justify-center hover:bg-orange-700 disabled:opacity-40 transition-colors flex-shrink-0">
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}

// ─── House Detail ─────────────────────────────────────────────────────────────
function HouseDetail({ house, fav, onFav, onPeople, interested, onInterest }: { house: House; fav: boolean; onFav: (id: number) => void; onPeople: () => void; interested: boolean; onInterest: (id: number) => void }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [showRv, setShowRv] = useState(false);
  const [rvText, setRvText] = useState("");
  const [xtraRvs, setXtraRvs] = useState<Review[]>([]);
  const allRvs = [...house.reviews, ...xtraRvs];

  const addRv = () => {
    if (!rvText.trim()) return;
    setXtraRvs(r => [...r, { user: "You", rating: 5, text: rvText, date: "Jul 2026" }]);
    setRvText(""); setShowRv(false);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Photo slider */}
      <div className="relative h-52 bg-stone-200 flex-shrink-0">
        <img src={house.images[imgIdx]} alt={house.title} className="w-full h-full object-cover" />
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
            <span className="flex items-center gap-1"><Maximize2 size={11} />{house.sqft.toLocaleString()} ft²</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Stars n={house.rating} />
            <span className="text-xs text-stone-400">({house.reviewCount} reviews)</span>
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
          <button className="text-xs font-medium text-[#E55A1C] hover:underline shrink-0">Message</button>
        </div>

        {/* People Interested */}
        <button onClick={onPeople} className="w-full flex items-center justify-between px-4 py-3 bg-orange-50 border border-orange-100 text-orange-700 rounded-xl hover:bg-orange-100 transition-colors">
          <span className="flex items-center gap-2 text-sm font-medium">
            <User size={13} />
            {house.interestedCount} people interested — find a roommate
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
              <textarea value={rvText} onChange={e => setRvText(e.target.value)} placeholder="Share your experience..." className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 resize-none" rows={3} />
              <button onClick={addRv} className="w-full py-2 bg-[#E55A1C] text-white text-sm font-medium rounded-xl hover:bg-orange-700 transition-colors">Submit</button>
            </div>
          )}
          <div className="space-y-3">
            {allRvs.map((r, i) => (
              <div key={i} className="pb-3 border-b border-stone-100 last:border-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-stone-800">{r.user}</span>
                  <span className="text-xs text-stone-400">{r.date}</span>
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
function PeoplePanel({ house, onChat, onBack }: { house: House; onChat: (u: UserProfile) => void; onBack: () => void }) {
  const list = USERS.slice(0, Math.min(house.interestedCount, USERS.length));
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-stone-100 flex-shrink-0">
        <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-800 mb-2 transition-colors">
          <ArrowLeft size={12} /> Back to listing
        </button>
        <h3 className="text-sm font-bold text-stone-900">{house.interestedCount} People Interested</h3>
        <p className="text-xs text-stone-400 mt-0.5 truncate">{house.title}</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {list.map((u, i) => (
          <div key={u.id} className="flex items-start gap-3 p-3 bg-stone-50 rounded-xl border border-stone-100 hover:bg-stone-100 transition-colors">
            <Avi ini={u.initials} idx={i} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-stone-900">{u.name}</p>
              <p className="text-xs text-stone-500">{u.year} · {u.major}</p>
              <p className="text-xs text-stone-400 mt-0.5">Budget: {u.budget}/mo</p>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {u.cleanliness === "Very Clean" && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md font-medium">Very Clean</span>}
                {u.schedule !== "Flexible" && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-md font-medium">{u.schedule}</span>}
                {!u.pets && <span className="text-[10px] bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded-md font-medium">No Pets</span>}
              </div>
              <p className="text-xs text-stone-500 mt-1.5 leading-relaxed line-clamp-2">{u.bio}</p>
            </div>
            <button onClick={() => onChat(u)} className="shrink-0 px-3 py-1.5 bg-[#E55A1C] text-white text-xs font-medium rounded-lg hover:bg-orange-700 transition-colors">DM</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Inbox View ───────────────────────────────────────────────────────────────
function InboxView({ activeConv, setActiveConv, convos, setConvos }: { activeConv: UserProfile | null; setActiveConv: (u: UserProfile | null) => void; convos: Convos; setConvos: Dispatch<SetStateAction<Convos>> }) {
  const [inp, setInp] = useState("");
  const list = USERS.slice(0, 4).map((u, i) => {
    const msgs = convos[u.id] ?? [];
    const last = msgs[msgs.length - 1];
    return { u, lastText: last?.text ?? "Start a conversation", time: last?.time ?? "", unread: i === 0 ? 2 : 0 };
  });

  const send = () => {
    if (!inp.trim() || !activeConv) return;
    const text = inp.trim();
    setConvos(p => ({ ...p, [activeConv.id]: [...(p[activeConv.id] ?? []), { from: "me", text, time: "Now" }] }));
    setInp("");
    const replies = ["That sounds great! When are you free?", "I was thinking the same thing!", "Absolutely, let's coordinate."];
    setTimeout(() => setConvos(p => ({ ...p, [activeConv.id]: [...(p[activeConv.id] ?? []), { from: "them", text: replies[Math.floor(Math.random() * replies.length)], time: "Now" }] })), 1200);
  };

  return (
    <div className="flex h-full bg-white rounded-2xl overflow-hidden border border-stone-100 shadow-sm">
      {/* Sidebar */}
      <div className="w-72 border-r border-stone-100 flex flex-col shrink-0">
        <div className="px-4 py-4 border-b border-stone-100">
          <h2 className="text-base font-bold text-stone-900" style={{ fontFamily: "Fraunces, serif" }}>Messages</h2>
          <p className="text-xs text-stone-400 mt-0.5">{list.reduce((a, c) => a + c.unread, 0)} unread</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {list.map(({ u, lastText, time, unread }) => (
            <button key={u.id} onClick={() => setActiveConv(u)} className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 transition-colors border-l-2 ${activeConv?.id === u.id ? "border-[#E55A1C] bg-orange-50/50" : "border-transparent"}`}>
              <div className="relative">
                <Avi ini={u.initials} idx={u.id - 1} />
                {unread > 0 && <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E55A1C] text-white text-[9px] font-bold flex items-center justify-center">{unread}</div>}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-baseline justify-between">
                  <p className={`text-sm ${unread > 0 ? "font-bold text-stone-900" : "font-medium text-stone-700"}`}>{u.name.split(" ")[0]}</p>
                  <span className="text-[10px] text-stone-400">{time}</span>
                </div>
                <p className={`text-xs truncate mt-0.5 ${unread > 0 ? "text-stone-700" : "text-stone-400"}`}>{lastText}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
      {/* Thread */}
      {activeConv ? (
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-stone-100 flex items-center gap-3 shrink-0">
            <Avi ini={activeConv.initials} idx={activeConv.id - 1} />
            <div>
              <p className="text-sm font-semibold text-stone-900">{activeConv.name}</p>
              <p className="text-xs text-stone-400">{activeConv.year} · {activeConv.major}</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {(convos[activeConv.id] ?? []).map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                {m.from === "them" && <Avi ini={activeConv.initials} size="sm" idx={activeConv.id - 1} />}
                <div className="max-w-[72%]">
                  <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.from === "me" ? "bg-[#E55A1C] text-white rounded-tr-sm" : "bg-stone-100 text-stone-800 rounded-tl-sm"}`}>{m.text}</div>
                  <p className="text-[10px] text-stone-400 mt-1 px-1">{m.time}</p>
                </div>
              </div>
            ))}
            {!(convos[activeConv.id]?.length) && (
              <div className="flex flex-col items-center justify-center h-40 text-stone-400">
                <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mb-3"><Mail size={20} className="text-stone-300" /></div>
                <p className="text-sm">Say hello to {activeConv.name.split(" ")[0]}!</p>
              </div>
            )}
          </div>
          <div className="p-4 border-t border-stone-100 flex gap-2 shrink-0">
            <input value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder={`Message ${activeConv.name.split(" ")[0]}...`} className="flex-1 text-sm bg-stone-100 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 transition-shadow" />
            <button onClick={send} disabled={!inp.trim()} className="w-10 h-10 rounded-xl bg-[#E55A1C] text-white flex items-center justify-center hover:bg-orange-700 disabled:opacity-40 transition-colors shrink-0"><Send size={14} /></button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-stone-400 gap-3">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 flex items-center justify-center"><Mail size={26} className="text-stone-300" /></div>
          <p className="text-sm">Select a conversation</p>
        </div>
      )}
    </div>
  );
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
function ProfileView({ answers, done, onSurvey, favs, houses }: { answers: Record<string, string>; done: boolean; onSurvey: () => void; favs: Set<number>; houses: House[] }) {
  const favHouses = houses.filter(h => favs.has(h.id));
  const [showForm, setShowForm] = useState(false);
  return (
    <div className="h-full overflow-y-auto" style={{ background: "#F5F3EF" }}>
      <div className="max-w-2xl mx-auto py-8 px-6 space-y-6">
        {/* Profile card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-2xl font-bold text-white shadow-md shrink-0">
              YO
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-stone-900" style={{ fontFamily: "Fraunces, serif" }}>Your Profile</h2>
              <p className="text-sm text-stone-400 mt-0.5">nestmate member</p>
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
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest capitalize">{k}</p>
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
          <p className="text-xs text-stone-400">Have a room or unit to sublease? Reach thousands of students and young professionals.</p>
          {showForm && (
            <div className="mt-4 pt-4 border-t border-stone-100 space-y-3">
              {[
                { label: "Property address", ph: "123 Main St, Berkeley, CA" },
                { label: "Monthly rent", ph: "$1,800" },
                { label: "Number of bedrooms", ph: "2" },
                { label: "Available from", ph: "Aug 1, 2026" },
              ].map(f => (
                <div key={f.label}>
                  <label className="text-xs font-semibold text-stone-500 block mb-1">{f.label}</label>
                  <input placeholder={f.ph} className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-orange-300 transition-shadow" />
                </div>
              ))}
              <button className="w-full py-2.5 bg-[#E55A1C] text-white text-sm font-medium rounded-xl hover:bg-orange-700 transition-colors">Publish Listing</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState<View>("home");
  const [selHouse, setSelHouse] = useState<House | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("chat");
  const [favs, setFavs] = useState<Set<number>>(new Set());
  const [interestedHouses, setInterestedHouses] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");
  const [convos, setConvos] = useState<Convos>(INIT_CONVOS);
  const [activeConv, setActiveConv] = useState<UserProfile | null>(null);
  const [aiMsgs, setAiMsgs] = useState(INIT_AI);
  const [surveyAns, setSurveyAns] = useState<Record<string, string>>({});
  const [surveyDone, setSurveyDone] = useState(false);

  const filtered = HOUSES.filter(h =>
    h.title.toLowerCase().includes(query.toLowerCase()) ||
    h.address.toLowerCase().includes(query.toLowerCase())
  );

  const toggleFav = (id: number) => setFavs(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleInterest = (id: number) => setInterestedHouses(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const pickHouse = (h: House) => { setSelHouse(h); setRightTab("detail"); };

  const openDm = (u: UserProfile) => { setActiveConv(u); setView("inbox"); };

  const finishSurvey = (a: Record<string, string>) => { setSurveyAns(a); setSurveyDone(true); setView("profile"); };

  const NAV = [
    { id: "home" as const, label: "Search", Icon: Search },
    { id: "inbox" as const, label: "Inbox", Icon: Mail },
    { id: "profile" as const, label: "Profile", Icon: User },
  ];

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
          <button onClick={() => setView("profile")} className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
            YO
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
                {filtered.map(h => (
                  <HouseCard key={h.id} house={h} sel={selHouse?.id === h.id} onSel={pickHouse} fav={favs.has(h.id)} onFav={toggleFav} />
                ))}
              </div>
            </div>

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
                {rightTab === "detail" && selHouse && <HouseDetail house={selHouse} fav={favs.has(selHouse.id)} onFav={toggleFav} onPeople={() => setRightTab("people")} interested={interestedHouses.has(selHouse.id)} onInterest={toggleInterest} />}
                {rightTab === "people" && selHouse && <PeoplePanel house={selHouse} onChat={openDm} onBack={() => setRightTab("detail")} />}
              </div>
            </div>
          </div>
        )}

        {/* INBOX */}
        {view === "inbox" && (
          <div className="h-full p-6">
            <InboxView activeConv={activeConv} setActiveConv={setActiveConv} convos={convos} setConvos={setConvos} />
          </div>
        )}

        {/* PROFILE */}
        {view === "profile" && (
          <ProfileView answers={surveyAns} done={surveyDone} onSurvey={() => setView("survey")} favs={favs} houses={HOUSES} />
        )}

        {/* SURVEY */}
        {view === "survey" && <SurveyView onDone={finishSurvey} />}
      </main>
    </div>
  );
}
