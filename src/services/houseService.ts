const API_URL = "http://localhost:5000/api/houses";

export async function getHouses() {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch houses");
  }

  return response.json();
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