import { useEffect, useState } from "react";
import { getHouses, createHouse } from "../services/houseService";

export function useHouses() {
  const [houses, setHouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHouses() {
    try {
      setLoading(true);

      const data = await getHouses();

      setHouses(data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to load houses.");
    } finally {
      setLoading(false);
    }
  }

  async function addHouse(house: any) {
    await createHouse(house);
    await loadHouses();
  }

  useEffect(() => {
    loadHouses();
  }, []);

  return {
    houses,
    loading,
    error,
    addHouse,
    reload: loadHouses,
  };
}
