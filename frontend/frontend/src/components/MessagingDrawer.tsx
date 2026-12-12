import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronUp, MessageSquare, Search, Users } from "lucide-react";
import API from "../services/api";
import DirectChatPopup from "./DirectChatPopup";
import GroupChatPopup from "./GroupChatPopup";
import NotificationBadge from "./NotificationBadge";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import type { ChatGroup, Contact, OpenChat } from "../utils/chatHelpers";
import { chatKey, getMediaUrl, getWsUrl } from "../utils/chatHelpers";
import Button from "./Button";
import Input from "./Input";

const HIDDEN_PATHS = new Set([
  "/",
  "/admin-login",
  "/register",
  "/verify-choice",
  "/verify-face",
  "/verify-otp",
  "/verify-pin",
  "/forgot-password",
]);

const MAX_OPEN_CHATS = 3;
const MOBILE_BP = 768;

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < MOBILE_BP : false,
  );

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BP - 1}px)`);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

export default function MessagingDrawer() {
  const location = useLocation();
  const employeeId = localStorage.getItem("employee_id") || "";
  const employeeName = localStorage.getItem("employee_name") || "You";
  const role = localStorage.getItem("role") || "employee";
  const isStaffRole = role === "admin" || role === "hr";
  const profileImg = getMediaUrl(localStorage.getItem("profile_img"));

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const wsHandlers = useRef(new Set<(data: Record<string, unknown>) => void>());

  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<"direct" | "group">("direct");
  const [search, setSearch] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [openChats, setOpenChats] = useState<OpenChat[]>([]);
  const [minimizedChats, setMinimizedChats] = useState<Record<string, boolean>>({});
  const [typingById, setTypingById] = useState<Record<string, boolean>>({});

  const { summary, refreshUnread } = useUnreadMessages(employeeId, 15000);
  const isMobile = useIsMobile();
  const visible = Boolean(employeeId) && !HIDDEN_PATHS.has(location.pathname);

  const activeChat = openChats[openChats.length - 1] ?? null;
  const activeChatKey = activeChat ? chatKey(activeChat) : "";
  const showMobileChat =
    isMobile &&
    activeChat &&
    !minimizedChats[activeChatKey];

  const registerHandler = useCallback(
    (handler: (data: Record<string, unknown>) => void) => {
      wsHandlers.current.add(handler);
      return () => wsHandlers.current.delete(handler);
    },
    [],
  );

  const broadcastWs = useCallback((data: Record<string, unknown>) => {
    wsHandlers.current.forEach((handler) => handler(data));
  }, []);

  const loadContacts = useCallback(async () => {
    const res = await API.get("/employees/chat-contacts/", {
      params: { employee_id: employeeId },
    });
    setContacts(res.data.contacts || []);
  }, [employeeId]);

  const loadData = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const [contactsRes, groupsRes] = await Promise.all([
        API.get("/employees/chat-contacts/", {
          params: { employee_id: employeeId },
        }),
        API.get("/employees/chat-groups/", {
          params: { employee_id: employeeId },
        }),
      ]);
      setContacts(contactsRes.data.contacts || []);
      setGroups(groupsRes.data.groups || []);
      refreshUnread();
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [employeeId, refreshUnread]);

  useEffect(() => {
    if (visible) loadData();
  }, [visible, loadData]);

  useEffect(() => {
    if (expanded && visible) loadData();
  }, [expanded, visible, loadData]);

  useEffect(() => {
    if (!employeeId || !visible) return;

    let active = true;
    let socket: WebSocket | null = null;

    const clearReconnectTimer = () => {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    const connectSocket = () => {
      if (!active) return;
      clearReconnectTimer();
      socket = new WebSocket(getWsUrl(employeeId));
      socketRef.current = socket;

      socket.onopen = () => {
        loadContacts();
      };
      socket.onclose = () => {
        if (!active) return;
        reconnectTimerRef.current = window.setTimeout(connectSocket, 2000);
      };
      socket.onerror = () => socket?.close();
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data) as Record<string, unknown>;
        broadcastWs(data);

        if (data.type === "typing") {
          setTypingById((cur) => ({
            ...cur,
            [String(data.sender_id)]: Boolean(data.is_typing),
          }));
        } else if (data.type === "presence") {
          setContacts((cur) =>
            cur.map((contact) =>
              contact.employee_id === data.employee_id
                ? {
                  ...contact,
                  is_online: Boolean(data.is_online),
                  last_seen: (data.last_seen as string) || contact.last_seen,
                }
                : contact,
            ),
          );
        } else if (data.type === "message" || data.type === "read") {
          refreshUnread();
        }
      };
    };

    const timer = window.setTimeout(connectSocket, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
      clearReconnectTimer();
      if (socket) {
        socket.onopen = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.onmessage = null;
        if (socket.readyState === WebSocket.OPEN) socket.close();
      }
      socketRef.current = null;
    };
  }, [broadcastWs, employeeId, loadContacts, refreshUnread, visible]);

  const unreadByContact = useMemo(() => {
    const map: Record<string, number> = {};
    summary.directContacts.forEach((c) => {
      map[c.employee_id] = c.unread;
    });
    return map;
  }, [summary.directContacts]);

  const unreadByGroup = useMemo(() => {
    const map: Record<string, number> = {};
    summary.groupUnread.forEach((g) => {
      map[g.group_id] = g.unread;
    });
    return map;
  }, [summary.groupUnread]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.employee_id.toLowerCase().includes(q),
      )
      : [...contacts];
    return list.sort((a, b) => {
      const diff =
        (unreadByContact[b.employee_id] || 0) -
        (unreadByContact[a.employee_id] || 0);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
  }, [contacts, search, unreadByContact]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? groups.filter((g) => g.group_name.toLowerCase().includes(q))
      : [...groups];
    return list.sort((a, b) => {
      const diff = (unreadByGroup[b.id] || 0) - (unreadByGroup[a.id] || 0);
      if (diff !== 0) return diff;
      return a.group_name.localeCompare(b.group_name);
    });
  }, [groups, search, unreadByGroup]);

  const openChat = (chat: OpenChat) => {
    setMinimizedChats((cur) => ({ ...cur, [chatKey(chat)]: false }));
    setExpanded(false);
    if (isMobile) {
      setOpenChats([chat]);
      return;
    }
    setOpenChats((cur) => {
      const key = chatKey(chat);
      const without = cur.filter((item) => chatKey(item) !== key);
      return [...without, chat].slice(-MAX_OPEN_CHATS);
    });
  };

  const closeChat = (chat: OpenChat) => {
    const key = chatKey(chat);
    setOpenChats((cur) => cur.filter((item) => chatKey(item) !== key));
    setMinimizedChats((cur) => {
      const next = { ...cur };
      delete next[key];
      return next;
    });
    setExpanded(true);
  };

  const toggleMinimize = (chat: OpenChat) => {
    const key = chatKey(chat);
    setMinimizedChats((cur) => {
      const next = !cur[key];
      return { ...cur, [key]: next };
    });
    if (isMobile) return;
    setExpanded(false);
  };

  const contactById = useMemo(() => {
    const map: Record<string, Contact> = {};
    contacts.forEach((c) => {
      map[c.employee_id] = c;
    });
    return map;
  }, [contacts]);

  const groupById = useMemo(() => {
    const map: Record<string, ChatGroup> = {};
    groups.forEach((g) => {
      map[g.id] = g;
    });
    return map;
  }, [groups]);

  const renderChatPopup = (chat: OpenChat, fullScreen: boolean) => {
    const key = chatKey(chat);
    const minimized = Boolean(minimizedChats[key]);
    const commonClose = () => closeChat(chat);

    if (chat.type === "direct") {
      const contact = contactById[chat.id];
      if (!contact) return null;
      return (
        <DirectChatPopup
          key={key}
          contact={contact}
          employeeId={employeeId}
          socketRef={socketRef}
          registerHandler={registerHandler}
          onClose={commonClose}
          onMinimize={() => toggleMinimize(chat)}
          minimized={minimized}
          fullScreen={fullScreen}
          refreshUnread={refreshUnread}
          typing={Boolean(typingById[chat.id])}
        />
      );
    }

    const group = groupById[chat.id];
    if (!group) return null;
    return (
      <GroupChatPopup
        key={key}
        group={group}
        employeeId={employeeId}
        isStaffRole={isStaffRole}
        allContacts={contacts}
        onClose={commonClose}
        onMinimize={() => toggleMinimize(chat)}
        minimized={minimized}
        fullScreen={fullScreen}
        refreshUnread={refreshUnread}
        unreadByGroup={unreadByGroup}
      />
    );
  };

  const drawerPanel = (
    <div
      className={`flex flex-col overflow-hidden border border-white/15 bg-slate-900/95 shadow-2xl shadow-black/70 backdrop-blur-2xl ${isMobile
        ? "max-h-[min(85dvh,640px)] w-full rounded-t-3xl border-b-0"
        : "max-h-[min(75vh,520px)] w-full rounded-t-3xl border-b-0"
        }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 bg-linear-to-r from-white/5 to-cyan-500/10 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
            <MessageSquare className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Messages</p>
            <p className="text-[11px] text-slate-400">
              {contacts.length} contacts · {groups.length} groups
            </p>
          </div>
        </div>
        {isMobile && (
          <Button
            text="Close"
            type="button"
            onClick={() => setExpanded(false)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          />
        )}
      </div>

      <div className="border-b border-white/10 p-3 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="w-full rounded-2xl border border-white/10 bg-slate-950/75 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/60"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-slate-950/60 p-1">
          <Button
            text={
              <span className="flex items-center justify-center gap-2">
                <span>Personal</span>
                <NotificationBadge count={summary.direct} />
              </span>
            }
            type="button"
            onClick={() => setTab("direct")}
            className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${tab === "direct"
              ? "bg-linear-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20"
              : "text-slate-400 hover:text-white"
              }`}
          />
          <Button
            text={
              <span className="flex items-center justify-center gap-2">
                <span>Groups</span>
                <NotificationBadge count={summary.group} />
              </span>
            }
            type="button"
            onClick={() => setTab("group")}
            className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${tab === "group"
              ? "bg-linear-to-r from-violet-600 to-indigo-500 text-white shadow-md shadow-violet-500/20"
              : "text-slate-400 hover:text-white"
              }`}
          />
        </div>
      </div>

      <div className="pro-chat-scroll min-h-0 flex-1 divide-y divide-white/5">
        {loading ? (
          <p className="p-6 text-center text-sm text-slate-500">
            Loading conversations...
          </p>
        ) : tab === "direct" ? (
          filteredContacts.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No personal chats found
            </p>
          ) : (
            filteredContacts.map((contact) => (
              <button
                key={contact.employee_id}
                type="button"
                onClick={() =>
                  openChat({ type: "direct", id: contact.employee_id })
                }
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.06] cursor-pointer"
              >
                <div className="relative h-11 w-11 shrink-0">
                  {contact.profile_img ? (
                    <img
                      src={getMediaUrl(contact.profile_img)}
                      alt={contact.name}
                      className="h-11 w-11 rounded-full object-cover ring-2 ring-white/10"
                    />
                  ) : (
                    <div className="grid h-11 w-11 place-items-center rounded-full bg-linear-to-br from-blue-500 to-cyan-500 text-sm font-bold text-white ring-2 ring-white/10">
                      {contact.name.charAt(0)}
                    </div>
                  )}
                  <span
                    className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-slate-900 ${contact.is_online ? "bg-emerald-400" : "bg-slate-500"
                      }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-sm text-white">
                      {contact.name}
                    </p>
                    <NotificationBadge
                      count={unreadByContact[contact.employee_id] || 0}
                    />
                  </div>
                  <p className="truncate text-xs text-slate-400 mt-0.5">
                    {contact.is_online
                      ? "Online"
                      : contact.role === "hr"
                        ? "HR"
                        : contact.role === "admin"
                          ? "Admin"
                          : contact.department || "Employee"}
                  </p>
                </div>
              </button>
            ))
          )
        ) : filteredGroups.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No groups found
          </p>
        ) : (
          filteredGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => openChat({ type: "group", id: group.id })}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.06] cursor-pointer"
            >
              <div className="relative h-11 w-11 shrink-0">
                {group.group_img ? (
                  <img
                    src={getMediaUrl(group.group_img)}
                    alt={group.group_name}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-white/10"
                  />
                ) : (
                  <div className="grid h-11 w-11 place-items-center rounded-full bg-linear-to-br from-violet-600 to-indigo-500 text-white ring-2 ring-white/10">
                    <Users className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold text-sm text-white">
                    {group.group_name}
                  </p>
                  <NotificationBadge count={unreadByGroup[group.id] || 0} />
                </div>
                <p className="truncate text-xs text-slate-400 mt-0.5">
                  {group.member_count
                    ? `${group.member_count} members`
                    : "Group chat"}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );

  const fabButton = (
    <button
      type="button"
      onClick={() => setExpanded((v) => !v)}
      className={`group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/15 bg-linear-to-r from-slate-900/95 via-slate-900/90 to-cyan-950/75 text-cyan-300 shadow-2xl shadow-black/50 backdrop-blur-2xl transition-all duration-200 hover:border-cyan-400/50 cursor-pointer md:h-13 md:w-full md:justify-between md:px-4 ${
        expanded
          ? "md:rounded-b-2xl md:rounded-t-none md:border-t-white/10"
          : "md:rounded-2xl hover:scale-105 md:hover:scale-100 md:hover:-translate-y-0.5"
      }`}
      aria-label={expanded ? "Close messages" : "Open messages"}
    >
      <MessageSquare className="h-6 w-6 md:hidden" />
      <div className="hidden md:flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          {profileImg ? (
            <img
              src={profileImg}
              alt={employeeName}
              className="h-8 w-8 rounded-full object-cover ring-2 ring-cyan-400/40"
            />
          ) : (
            <div className="grid h-8 w-8 place-items-center rounded-full bg-linear-to-br from-blue-500 to-cyan-400 text-xs font-bold text-white ring-2 ring-cyan-400/40">
              {employeeName.charAt(0)}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-emerald-400" />
        </div>
        <div className="text-left min-w-0">
          <p className="text-sm font-bold text-white leading-tight">Messages</p>
          <p className="text-[11px] text-slate-400 truncate">
            {summary.total > 0 ? `${summary.total} unread` : "Team & direct chat"}
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2">
        {summary.total > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow">
            {summary.total > 99 ? "99+" : summary.total}
          </span>
        )}
        <ChevronUp
          size={18}
          className={`text-slate-400 transition-transform duration-200 group-hover:text-cyan-300 ${
            expanded ? "rotate-180" : "rotate-0"
          }`}
        />
      </div>

      {summary.total > 0 && (
        <span className="md:hidden absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-slate-900">
          {summary.total > 99 ? "99+" : summary.total}
        </span>
      )}
    </button>
  );

  if (!visible) return null;

  return (
    <>
      {/* Mobile: backdrop when list open */}
      {isMobile && expanded && !showMobileChat && (
        <button
          type="button"
          aria-label="Close messages"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] md:hidden"
          onClick={() => setExpanded(false)}
        />
      )}

      {/* Mobile: full-screen chat */}
      {showMobileChat && activeChat && (
        <div className="pointer-events-auto fixed inset-0 z-[60] md:hidden">
          {renderChatPopup(activeChat, true)}
        </div>
      )}

      {/* Desktop: floating chat windows */}
      <div className="fixed bottom-0 right-0 z-50 hidden items-end gap-2 p-4 md:flex">
        {openChats.map((chat) => (
          <div key={chatKey(chat)} className="pointer-events-auto shrink-0">
            {renderChatPopup(chat, false)}
          </div>
        ))}
        <div className="pointer-events-auto flex w-[min(calc(100vw-2rem),360px)] flex-col">
          {expanded && drawerPanel}
          {fabButton}
        </div>
      </div>

      {/* Mobile: bottom sheet + FAB */}
      {!showMobileChat && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-end p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          {expanded && (
            <div className="pointer-events-auto mb-3 w-full">
              {drawerPanel}
            </div>
          )}
          <div className="pointer-events-auto">{fabButton}</div>
        </div>
      )}
    </>
  );
}
