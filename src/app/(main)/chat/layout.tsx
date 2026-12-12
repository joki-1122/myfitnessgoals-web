'use client';

import { ChatListPanel } from './_components/chat-list-panel';

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full overflow-hidden">
      <ChatListPanel className="hidden md:flex md:w-72 lg:w-80 xl:w-96 h-full flex-shrink-0" />
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
