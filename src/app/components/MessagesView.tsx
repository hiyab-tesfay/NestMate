import { useEffect, useState } from 'react';
import type { Account } from '../../services/authService';

type Contact = { id: number; name: string };
type Message = { id: number; sender_id: number; recipient_id: number; body: string; created_at: string };
function normalizeMessage(message: Message): Message {
  return { ...message, id: Number(message.id), sender_id: Number(message.sender_id), recipient_id: Number(message.recipient_id) };
}

export default function MessagesView({ me, selectedId }: { me: Account; selectedId: number | null }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activeId, setActiveId] = useState<number | null>(selectedId);
  const [thread, setThread] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { setActiveId(selectedId); }, [selectedId]);
  useEffect(() => {
    fetch('/api/messages/users').then(r => r.json()).then((rows: Contact[]) => setContacts(rows.map(c => ({ ...c, id: Number(c.id) })))).catch(() => setError('Could not load members'));
  }, []);
  useEffect(() => {
    if (!activeId) { setThread([]); return; }
    fetch(`/api/messages/thread/${activeId}`).then(r => r.json()).then((rows: Message[]) => setThread(rows.map(normalizeMessage))).catch(() => setError('Could not load messages'));
  }, [activeId]);
  useEffect(() => {
    const stream = new EventSource('/api/messages/stream');
    stream.onmessage = event => {
      const message: Message = normalizeMessage(JSON.parse(event.data));
      if ((message.sender_id === activeId || message.recipient_id === activeId) &&
          (message.sender_id === me.id || message.recipient_id === me.id)) {
        setThread(prev => prev.some(item => item.id === message.id) ? prev : [...prev, message]);
      }
    };
    return () => stream.close();
  }, [activeId, me.id]);

  async function send() {
    const body = input.trim();
    if (!activeId || !body) return;
    setError('');
    const response = await fetch('/api/messages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientId: activeId, body }),
    });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? 'Could not send message'); return; }
    setInput('');
    const message = normalizeMessage(data);
    setThread(prev => prev.some(item => item.id === message.id) ? prev : [...prev, message]);
  }

  const active = contacts.find(c => c.id === activeId);
  return <div className="h-full flex bg-white rounded-2xl overflow-hidden border">
    <div className="w-64 border-r overflow-y-auto p-3">
      <h2 className="font-bold mb-3">Messages</h2>
      {contacts.map(c => <button key={c.id} onClick={() => setActiveId(c.id)} className={`block w-full text-left p-2 rounded ${activeId === c.id ? 'bg-orange-100' : 'hover:bg-stone-100'}`}>{c.name}</button>)}
      {!contacts.length && <p className="text-sm text-stone-500">No other members yet.</p>}
    </div>
    <div className="flex-1 flex flex-col min-w-0">
      <div className="p-4 border-b font-semibold">{active?.name ?? 'Select a member'}</div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {thread.map(m => <div key={m.id} className={`max-w-[75%] p-3 rounded-xl text-sm ${m.sender_id === me.id ? 'ml-auto bg-orange-600 text-white' : 'bg-stone-100'}`}>{m.body}<div className="text-xs opacity-70 mt-1">{new Date(m.created_at).toLocaleString()}</div></div>)}
      </div>
      {error && <p className="px-4 text-sm text-red-700">{error}</p>}
      {active && <div className="p-4 border-t flex gap-2"><input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void send(); }} className="flex-1 border rounded-lg p-2" placeholder="Write a message" /><button onClick={() => void send()} className="bg-orange-600 text-white rounded-lg px-4">Send</button></div>}
    </div>
  </div>;
}
