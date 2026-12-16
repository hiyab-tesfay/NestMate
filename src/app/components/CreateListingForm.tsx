import { useState } from "react";
import { parseMonthlyRent } from "../../lib/listingPrice.js";

type Props = {
  addHouse: (house: any) => Promise<void>;
};

export default function CreateListingForm({ addHouse }: Props) {
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [beds, setBeds] = useState("");
  const [available, setAvailable] = useState("");
  const [title, setTitle] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit() {
    try {
      const monthlyRent = parseMonthlyRent(price);
      if (!title.trim() || !address.trim() || !latitude.trim() || !longitude.trim() ||
          !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) {
        setMessage("Enter a title, address, latitude, and longitude."); return;
      }
      if (monthlyRent === null) {
        setMessage("Enter a positive monthly rent in whole dollars, such as $1,800."); return;
      }
      setLoading(true);
      setMessage("");

      await addHouse({
        title,
        address,
        latitude: Number(latitude),
        longitude: Number(longitude),
        price: monthlyRent,
        beds: Number(beds),
        baths: 1,
        property_type: "Apartment",
        available_date: available,
        image: image || null,
        description,
      });

      setMessage("✅ Listing published successfully!");

      // Clear the form after a successful submission
      setAddress("");
      setPrice("");
      setBeds("");
      setAvailable("");
      setTitle(""); setLatitude(""); setLongitude("");
      setDescription(""); setImage("");
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to publish listing.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-stone-100 space-y-3">
      <div>
        <label className="text-xs font-semibold text-stone-500 block mb-1">Listing title</label>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Sunny studio" className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5" />
      </div>
      <div>
        <label className="text-xs font-semibold text-stone-500 block mb-1">
          Property address
        </label>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="123 Main St, Berkeley, CA"
          className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-stone-500 block mb-1">
          Monthly rent
        </label>
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="$1800"
          className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-stone-500 block mb-1">
          Bedrooms
        </label>
        <input
          value={beds}
          onChange={(e) => setBeds(e.target.value)}
          placeholder="2"
          className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-stone-500 block mb-1">
          Available From
        </label>
        <input
          value={available}
          onChange={(e) => setAvailable(e.target.value)}
          placeholder="2026-08-01"
          className="w-full text-sm bg-stone-100 rounded-xl px-3.5 py-2.5 outline-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="text-xs font-semibold text-stone-500 block mb-1">Latitude</label><input required type="number" step="any" value={latitude} onChange={e => setLatitude(e.target.value)} placeholder="37.8715" className="w-full text-sm bg-stone-100 rounded-xl px-3 py-2.5" /></div>
        <div><label className="text-xs font-semibold text-stone-500 block mb-1">Longitude</label><input required type="number" step="any" value={longitude} onChange={e => setLongitude(e.target.value)} placeholder="-122.2730" className="w-full text-sm bg-stone-100 rounded-xl px-3 py-2.5" /></div>
      </div>
      <div><label className="text-xs font-semibold text-stone-500 block mb-1">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={5000} className="w-full text-sm bg-stone-100 rounded-xl px-3 py-2.5" rows={3} /></div>
      <div><label className="text-xs font-semibold text-stone-500 block mb-1">Photo URL (optional)</label><input type="url" value={image} onChange={e => setImage(e.target.value)} className="w-full text-sm bg-stone-100 rounded-xl px-3 py-2.5" /></div>

      <button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full py-2.5 bg-[#E55A1C] text-white rounded-xl disabled:opacity-50"
      >
        {loading ? "Publishing..." : "Publish Listing"}
      </button>

      {message && (
        <p className="text-sm text-center mt-2">
          {message}
        </p>
      )}
    </div>
  );
}
