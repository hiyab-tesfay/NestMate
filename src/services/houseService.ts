const API_URL = "http://localhost:5000/api/houses";

export async function getHouses() {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch houses");
  }

  const houses = await response.json();

  return houses.map((house: any) => ({
    ...house,

    // Convert database fields to the UI model
    type: house.property_type,
    available: house.available_date,
    reviewCount: Number(house.review_count),
    landlordName: house.landlord_name,
    landlordRating: Number(house.landlord_rating),

    // Ensure numeric values are numbers
    price: Number(house.price),
    beds: Number(house.beds),
    baths: Number(house.baths),
    sqft: Number(house.sqft),
    rating: Number(house.rating),
    interestedCount: Number(house.interested_count),

    // Temporary defaults until we store these in PostgreSQL
    images: house.image ? [house.image] : [],
    amenities: house.amenities ?? [],
    reviews: house.reviews ?? [],

    // Temporary map positions
    pinX: house.pinX ?? (20 + (house.id * 17) % 60),
    pinY: house.pinY ?? (25 + (house.id * 13) % 50),
  }));
}

export async function createHouse(house: any) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(house),
  });

  if (!response.ok) {
    throw new Error("Failed to create house");
  }

  return response.json();
}