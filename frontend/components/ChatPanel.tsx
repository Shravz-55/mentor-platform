"use client";
import { useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/lib/api";

interface Props {
  messages: ChatMessage[];
  myId: string;
  names: Record<string, string>; // user id -> display name
  onSend: (text: string) => void;
}

/** Session chat: message list + input. Messages are saved by the backend. */
export default function ChatPanel({ messages, myId, names, onSend }: Props) {
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to the newest message whenever the list changes
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: "end" }); }, [messages]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <div className="panel flex min-h-[260px] flex-1 flex-col">
      <div className="border-b border-line px-3 py-2 text-sm font-medium">Chat</div>
      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {messages.length === 0 && <p className="text-sm text-muted">No messages yet. Say hello.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === myId;
          return (
            <div key={m.id} className={mine ? "text-right" : ""}>
              <div className="text-xs text-muted">{mine ? "You" : names[m.sender_id] ?? "Guest"}</div>
              <div className={`inline-block max-w-[85%] rounded-lg px-3 py-1.5 text-sm ${mine ? "bg-accent text-white" : "bg-paper"}`}>
                {m.message}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-line p-2">
        <input className="input" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary" type="submit">Send</button>
      </form>
    </div>
  );
}
