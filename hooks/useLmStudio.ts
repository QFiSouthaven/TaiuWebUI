import { useState, useEffect } from 'react';

export const useLmStudio = (enabled: boolean, autoConnect: boolean) => {
  const [isConnected, setIsConnected] = useState(false);
  const [modelId, setModelId] = useState(""); // Current active model
  const [models, setModels] = useState<string[]>([]); // All available models
  const [baseUrl, setBaseUrl] = useState("http://127.0.0.1:1234");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let intervalId: any;
    let isMounted = true;

    const checkConnection = async () => {
      if (!enabled || !autoConnect) {
        return;
      }

      let timeoutId;
      try {
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 3000);

        const res = await fetch(`${baseUrl}/v1/models`, {
          method: 'GET',
          signal: controller.signal
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setIsConnected(true);
            setError(null);
            
            // Parse models list
            if (data?.data && Array.isArray(data.data)) {
               const modelIds = data.data.map((m: any) => m.id);
               setModels(modelIds);
               
               // Auto-select first if none selected
               if (!modelId && modelIds.length > 0) {
                 setModelId(modelIds[0]);
               }
            } else {
               setModels([]);
            }
          }
        } else {
          if (isMounted) {
            setIsConnected(false);
            if (res.status === 404) {
              setError(`Endpoint not found (404).`);
            } else {
              setError(`Server Error: ${res.status}`);
            }
          }
        }
      } catch (e: any) {
        if (isMounted) {
          setIsConnected(false);
          setModels([]);
          if (e.name !== 'AbortError') {
             setError("Connection failed. Is LM Studio running?");
          }
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    if (enabled && autoConnect) {
      checkConnection();
      intervalId = setInterval(checkConnection, 5000);
    } else if (!enabled) {
      setIsConnected(false);
      setError(null);
    }

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [enabled, baseUrl, autoConnect, modelId]);

  return {
    isConnected,
    modelId,
    models,
    setModelId,
    baseUrl,
    setBaseUrl,
    error
  };
};