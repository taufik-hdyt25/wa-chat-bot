import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { readFileSync } from "node:fs";

export const dynamic = "force-dynamic";

function readAiConfig() {
  try {
    return JSON.parse(readFileSync("/app/prisma/ai-config.json", "utf8")) as {
      autoReplyEnabled?: boolean;
      autoReplyScope?: "all" | "selected";
    };
  } catch {
    return { autoReplyEnabled: false, autoReplyScope: "all" as const };
  }
}

export default async function Logs() {
  const [contactsCount, messagesCount, sentRepliesCount, activeConversations] = await Promise.all([
    prisma.contact.count(),
    prisma.message.count(),
    prisma.message.count({ where: { direction: "outgoing" } }),
    prisma.contact.findMany({
      where: { messages: { some: {} } },
      include: {
        messages: {
          orderBy: { timestamp: "desc" },
          take: 5,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
  ]);
  const aiConfig = readAiConfig();

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-700">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-sm font-black tracking-tight text-white shadow-lg shadow-slate-900/20">TH</div>
            <div><p className="text-lg font-extrabold tracking-tight text-slate-950">TH Bot</p><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">WhatsApp AI</p></div>
          </Link>
          <nav className="flex flex-wrap items-center justify-end gap-3 text-sm font-semibold sm:gap-5">
            <Link href="/" className="text-slate-500 transition hover:text-slate-950">Chat</Link>
            <Link href="/logs" className="text-slate-950">Logs</Link>
            <Link href="/contacts" className="text-slate-500 transition hover:text-slate-950">Conversations</Link>
            <Link href="/settings" className="text-slate-500 transition hover:text-slate-950">Settings</Link>
            <a href="/api/auth/logout" className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600 transition hover:bg-slate-200">Logout</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-10 text-white shadow-2xl shadow-slate-900/10 sm:px-10">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-300"><span className={`h-2 w-2 rounded-full ${aiConfig.autoReplyEnabled ? "bg-emerald-400" : "bg-amber-400"}`} />{aiConfig.autoReplyEnabled ? "AI automation active" : "AI automation paused"}</div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Your conversations, handled by TH Bot.</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">TH Bot replies naturally on your behalf. No approval queue, no manual draft review — just configure your contacts and let the AI work.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/settings" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300">Configure AI</Link><Link href="/contacts" className="rounded-xl border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">Open conversations</Link></div>
          </div>
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" /><div className="absolute -bottom-40 right-20 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {[{ label: "Messages processed", value: messagesCount, tone: "text-slate-950" }, { label: "Active contacts", value: contactsCount, tone: "text-blue-600" }, { label: "AI replies sent", value: sentRepliesCount, tone: "text-emerald-600" }].map((stat) => <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">{stat.label}</p><p className={`mt-3 text-4xl font-black ${stat.tone}`}>{stat.value}</p></div>)}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-10 sm:p-8">
          <div className="mb-5 flex flex-col items-start gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-600">Active conversations</p><h2 className="mt-1 text-xl font-black text-slate-950 sm:text-2xl">Conversation history</h2><p className="mt-1 text-sm text-slate-500">Recent chats and message history for active contacts.</p></div><Link href="/contacts" className="text-sm font-bold text-blue-600 hover:text-blue-800">View all conversations</Link></div>
          {activeConversations.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No conversation history yet.</p> : <div className="grid gap-4 lg:grid-cols-2">{activeConversations.map((contact) => { const messages = [...contact.messages].reverse(); return <Link key={contact.id} href={`/contacts/${contact.id}`} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-300 hover:bg-white hover:shadow-md sm:p-5"><div className="mb-4 flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-white sm:h-11 sm:w-11">{(contact.name || contact.phoneNumber).charAt(0).toUpperCase()}</div><div className="min-w-0"><p className="truncate font-bold text-slate-950">{contact.name || contact.phoneNumber}</p><p className="text-xs text-slate-500">{contact.messages.length} recent messages shown</p></div></div><div className="space-y-2">{messages.map((message) => <div key={message.id} className={`flex min-w-0 ${message.direction === "outgoing" ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] overflow-hidden rounded-2xl px-3 py-2 text-sm sm:max-w-[88%] ${message.direction === "outgoing" ? "rounded-br-md bg-emerald-100 text-emerald-900" : "rounded-bl-md bg-white text-slate-700 shadow-sm"}`}><p className="mb-1 text-[10px] font-bold uppercase tracking-wide opacity-60">{message.direction === "outgoing" ? "TH Bot" : "Incoming"}</p><p className="break-words whitespace-pre-wrap">{message.message}</p></div></div>)}</div></Link>})}</div>}
        </section>
      </main>
    </div>
  );
}
