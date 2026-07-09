import { useState } from "react";

type Props = {
  addHouse: (house: any) => Promise<void>;
};

export default function CreateListingForm({ addHouse }: Props) {
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [beds, setBeds] = useState("");
  const [available, setAvailable] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit() {
    try {
      setLoading(true);
      setMessage("");

      await addHouse({
        title: "New Listing",
        address,
        price: Number(price.replace("$", "").replace(",", "")),
        beds: Number(beds),
        baths: 1,
        sqft: 800,
        property_type: "Apartment",
        available_date: available,
        image:
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600",
        description: "Listing created from NestMate",
        landlord_name: "NestMate User",
        landlord_rating: 5.0,
        rating: 5.0,
        review_count: 0,
        interested_count: 0,
      });

      setMessage("✅ Listing published successfully!");

      // Clear the form after a successful submission
      setAddress("");
      setPrice("");
      setBeds("");
      setAvailable("");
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