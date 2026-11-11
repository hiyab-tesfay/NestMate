const API_URL = '/api/houses';

export async function getHouses() {
  const response = await fetch(API_URL);
  if (!response.ok) throw new Error('Failed to fetch houses');
  const houses = await response.json();
  return houses.map((house: any) => ({
    ...house,
    id: Number(house.id),
    owner_id: house.owner_id == null ? null : Number(house.owner_id),
    type: house.property_type ?? 'Apartment',
    available: house.available_date ? new Date(house.available_date).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'Now',
    reviewCount: Number(house.actual_review_count),
    landlordName: house.owner_name ?? house.landlord_name ?? 'NestMate member',
    landlordRating: Number(house.landlord_rating ?? 0),
    price: Number(house.price),
    beds: Number(house.beds),
    baths: Number(house.baths),
    sqft: Number(house.sqft ?? 0),
    rating: Number(house.review_rating),
    interestedCount: Number(house.interested_count ?? 0),
    latitude: house.latitude == null ? null : Number(house.latitude),
    longitude: house.longitude == null ? null : Number(house.longitude),
    images: house.image ? [house.image] : [],
    amenities: [],
    reviews: [],
  }));
}

export async function createHouse(house: any) {
  const response = await fetch(API_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(house),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Failed to create house');
  return data;
}

export async function getReviews(id: number) {
  const response = await fetch(`${API_URL}/${id}/reviews`);
  if (!response.ok) throw new Error('Failed to fetch reviews');
  return response.json();
}

export async function saveReview(id: number, rating: number, text: string) {
  const response = await fetch(`${API_URL}/${id}/reviews`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating, text }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Failed to save review');
  return data;
}
