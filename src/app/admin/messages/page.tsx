"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock3,
  Inbox,
  Mail,
  MessageSquareText,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { showToast } from "@/components/ToastProvider";

type Message = {
  id: string;
  name: string;
  email: string;
  subject?: string;
  project_type?: string;
  created_at: string;
  message: string;
};

type Conversation = {
  email: string;
  name: string;
  messages: Message[];
};

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function messageSubject(message: Message) {
  return message.subject || message.project_type || "Website enquiry";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<Message | null>(null);

  useEffect(() => {
    fetch("/api/messages")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error ?? "Could not load messages.");
        setMessages(data);
      })
      .catch((reason) =>
        setError(
          reason instanceof Error ? reason.message : "Could not load messages.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const conversations = useMemo(() => {
    const byEmail = new Map<string, Conversation>();
    for (const message of messages) {
      const email = message.email.trim().toLowerCase();
      const conversation = byEmail.get(email);
      if (conversation) {
        conversation.messages.push(message);
      } else {
        byEmail.set(email, {
          email: message.email,
          name: message.name,
          messages: [message],
        });
      }
    }
    return [...byEmail.values()].sort(
      (a, b) =>
        new Date(b.messages[0].created_at).getTime() -
        new Date(a.messages[0].created_at).getTime(),
    );
  }, [messages]);

  const filteredConversations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return conversations;
    return conversations.filter(
      ({ name, email }) =>
        name.toLowerCase().includes(normalizedQuery) ||
        email.toLowerCase().includes(normalizedQuery),
    );
  }, [conversations, query]);

  const selectedConversation =
    conversations.find(
      ({ email }) => email.toLowerCase() === selectedEmail,
    ) ?? null;

  async function sendReply(
    event: FormEvent<HTMLFormElement>,
    message: Message,
  ) {
    event.preventDefault();
    setSending(true);
    try {
      const response = await fetch(`/api/messages/${message.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: reply }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "Could not send reply.");
      showToast(`Reply sent to ${message.email}.`);
      setReply("");
      setReplyTo(null);
    } catch (reason) {
      showToast(
        reason instanceof Error ? reason.message : "Could not send reply.",
        "error",
      );
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(message: Message) {
    setDeletingId(message.id);
    try {
      const response = await fetch(`/api/messages/${message.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "Could not delete message.");
      setMessages((current) =>
        current.filter((item) => item.id !== message.id),
      );
      setReplyTo((current) => (current === message.id ? null : current));
      setReply("");
      setMessageToDelete(null);
      showToast("Message deleted.");
    } catch (reason) {
      showToast(
        reason instanceof Error ? reason.message : "Could not delete message.",
        "error",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="admin-content">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-semibold text-[#147ee8]">
            Client communication
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Messages</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Select a client to view their messages and reply to their enquiries.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-[#147ee8]">
            <Inbox size={19} />
          </span>
          <div>
            <p className="text-2xl font-black leading-none">{messages.length}</p>
            <p className="mt-1 text-xs text-slate-500">Total messages</p>
          </div>
        </div>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-4 md:p-5">
          <div className="flex items-center gap-3">
            {selectedConversation && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEmail(null);
                  setReplyTo(null);
                  setReply("");
                }}
                aria-label="Back to clients"
                className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <ArrowLeft size={17} />
              </button>
            )}
            <div>
              <h2 className="font-black">
                {selectedConversation
                  ? selectedConversation.name
                  : "Client inbox"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {selectedConversation
                  ? `${selectedConversation.email} · ${selectedConversation.messages.length} ${
                      selectedConversation.messages.length === 1
                        ? "message"
                        : "messages"
                    }`
                  : `${conversations.length} ${
                      conversations.length === 1 ? "client" : "clients"
                    } · Select a client to view their messages.`}
              </p>
            </div>
          </div>
          {!selectedConversation && (
            <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 sm:max-w-sm">
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                aria-label="Search clients"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full border-0 bg-transparent py-2.5 text-sm outline-none"
                placeholder="Search name or email…"
              />
            </label>
          )}
        </div>
        {error && (
          <p
            role="alert"
            className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {loading ? (
          <div className="grid gap-3 p-5">
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
          </div>
        ) : selectedConversation ? (
          <div className="divide-y divide-slate-100">
            {selectedConversation.messages.map((message) => (
              <article key={message.id} className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex max-w-full rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                      <span className="truncate">
                        {messageSubject(message)}
                      </span>
                    </span>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock3 size={13} />
                      <time dateTime={message.created_at}>
                        {formatDate(message.created_at)}{" "}
                        {new Date(message.created_at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-expanded={replyTo === message.id}
                      onClick={() => {
                        setReplyTo(replyTo === message.id ? null : message.id);
                        setReply("");
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#147ee8] transition hover:bg-blue-100"
                    >
                      <Mail size={14} />
                      {replyTo === message.id ? "Close" : "Reply"}
                    </button>
                    <button
                      type="button"
                      title="Delete message"
                      aria-label={`Delete message from ${message.name} dated ${formatDate(message.created_at)}`}
                      disabled={deletingId === message.id}
                      onClick={() => setMessageToDelete(message)}
                      className="grid size-9 place-items-center rounded-lg text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                  {message.message}
                </p>
                {replyTo === message.id && (
                  <form
                    onSubmit={(event) => sendReply(event, message)}
                    className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold">
                          Reply to {message.name}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          To: {message.email}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          Subject: Re: {messageSubject(message)}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close reply form"
                        onClick={() => setReplyTo(null)}
                        className="rounded-lg p-1 text-slate-500 transition hover:bg-blue-100"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <textarea
                      required
                      rows={5}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder={`Write a reply to ${message.name}…`}
                      className="input mt-4 min-h-28 w-full resize-y bg-white"
                    />
                    <button
                      disabled={sending || !reply.trim()}
                      className="btn btn-primary mt-3 w-full disabled:cursor-wait disabled:opacity-60"
                    >
                      <Send size={15} />
                      {sending ? "Sending reply…" : "Send reply"}
                    </button>
                  </form>
                )}
              </article>
            ))}
          </div>
        ) : !filteredConversations.length ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-[#147ee8]">
              {query ? <Search size={23} /> : <MessageSquareText size={23} />}
            </span>
            <h3 className="mt-4 font-black">
              {query
                ? "No matching clients"
                : "Your inbox is clear"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {query
                ? "Try another name or email."
                : "New messages from the website will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredConversations.map((conversation) => {
              const latestMessage = conversation.messages[0];
              return (
                <button
                  key={conversation.email.toLowerCase()}
                  type="button"
                  onClick={() =>
                    setSelectedEmail(conversation.email.toLowerCase())
                  }
                  className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-slate-50 md:px-5"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-sm font-black text-[#147ee8]">
                    {initials(conversation.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-slate-900">
                      {conversation.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                      {conversation.email}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block text-xs font-semibold text-slate-600">
                      {conversation.messages.length}{" "}
                      {conversation.messages.length === 1
                        ? "message"
                        : "messages"}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-400">
                      Latest {formatDate(latestMessage.created_at)}
                    </span>
                  </span>
                  <Users
                    size={17}
                    className="shrink-0 text-slate-400 sm:hidden"
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>
      {messageToDelete && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-message-title"
            aria-describedby="delete-message-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <span className="grid size-12 place-items-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={21} />
            </span>
            <h2
              id="delete-message-title"
              className="mt-4 text-lg font-black text-slate-900"
            >
              Delete message?
            </h2>
            <p
              id="delete-message-description"
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              Delete this message from{" "}
              <span className="font-bold text-slate-800">
                {messageToDelete.name}
              </span>
              ? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingId === messageToDelete.id}
                onClick={() => setMessageToDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === messageToDelete.id}
                onClick={() => void deleteMessage(messageToDelete)}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deletingId === messageToDelete.id
                  ? "Deleting…"
                  : "Delete message"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
