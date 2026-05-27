import { createContext, useContext, useState } from "react";

const RoomContext = createContext(null);

export function RoomProvider({ children }) {
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [roomConfig, setRoomConfig]     = useState(null);

  return (
    <RoomContext.Provider value={{ activeRoomId, setActiveRoomId, roomConfig, setRoomConfig }}>
      {children}
    </RoomContext.Provider>
  );
}

export function useRoom() {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom must be used within RoomProvider");
  return ctx;
}
