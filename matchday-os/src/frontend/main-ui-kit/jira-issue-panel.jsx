import React, { useEffect, useState } from "react";
import ForgeReconciler, { Text } from "@forge/react";
import { apiRequest } from "./api";

const App = () => {
  const [status, setStatus] = useState(
    "Checking backend connection...",
  );

  useEffect(() => {
    let active = true;

    async function checkConnection() {
      try {
        await apiRequest("/health");

        if (!active) return;

        setStatus("MATCHDAY OS backend is online");
      } catch (error) {
        if (!active) return;

        setStatus(`Backend connection failed: ${error.message}`);
      }
    }

    void checkConnection();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Text>MATCHDAY OS</Text>
      <Text>{status}</Text>
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
