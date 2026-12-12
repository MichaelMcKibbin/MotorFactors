"use client";

import { createContext, useContext, useState } from "react";

const MessageContext = createContext<(message: string) => void>(() => {});

export function useCustomerMessage() {
  return useContext(MessageContext);
}

export default function CustomerMessages({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  return (
    <MessageContext.Provider value={setMessage}>
      {message && <p className="notice" role="status">{message}</p>}
      {children}
    </MessageContext.Provider>
  );
}
