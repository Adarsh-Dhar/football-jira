import React, { useEffect, useState } from "react";
import ForgeReconciler, { Text } from "@forge/react";
import { apiRequest } from "./api";

const App = () => {
  const [status, setStatus] = useState(
    "Connecting to MATCHDAY OS...",
  );
  const [identity, setIdentity] = useState(null);

  useEffect(() => {
    let active = true;

    async function connect() {
      try {
        const result = await apiRequest("/forge/bootstrap");

        if (!active) return;

        setIdentity(result);
        setStatus("Connected successfully");
      } catch (error) {
        if (!active) return;

        setStatus(`Connection failed: ${error.message}`);
      }
    }

    void connect();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Text>MATCHDAY OS</Text>
      <Text>{status}</Text>
      {identity && (
        <>
          <Text>Account: {identity.accountId}</Text>
          <Text>Cloud ID: {identity.cloudId}</Text>
          <Text>Installation: {identity.installationId}</Text>
        </>
      )}
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
