export type ChatMsg = { role: 'user' | 'assistant'; content: string };

export async function fetchAIReply(userText: string, history: ChatMsg[]): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [...history, { role: 'user', content: userText }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? 'Failed to get reply');
  return data.reply;
}
