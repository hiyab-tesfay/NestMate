export type ChatMsg = { role: "user" | "assistant"; content: string };

export type ListingSummary = {
  title: string;
  price: number;
  beds: number;
  baths: number;
  address: string;
  rating: number;
  amenities: string[];
  description: string;
};

function buildListingsContext(houses: ListingSummary[]) {
  return houses
    .map(
      (h) =>
        `- ${h.title}: $${h.price}/mo, ${h.beds === 0 ? "Studio" : `${h.beds}bd`}/${h.baths}ba, ${h.address}, rating ${h.rating}, amenities: ${h.amenities.join(", ")}, ${h.description}`
    )
    .join("\n");
}

export async function fetchAIReply(
  userText: string,
  history: ChatMsg[],
  houses: ListingSummary[]
): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [...history, { role: "user", content: userText }],
      listingsContext: buildListingsContext(houses),
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to get reply");
  return data.reply;
}