import { useEffect, useRef } from 'react';

const SCRIPT_ID = 'google-gsi';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

interface GoogleContinueProps {
  onCredential: (credential: string) => void;
}

function GoogleContinue({ onCredential }: GoogleContinueProps) {
  const clientId = import.meta.env.VITE_GOOGLE_OAUTH_KEY as string | undefined;
  const hostRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;

  useEffect(() => {
    if (!clientId) {
      return;
    }
    let cancelled = false;

    const render = () => {
      const host = hostRef.current;
      if (cancelled || !host || !window.google) {
        return;
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => onCredentialRef.current(response.credential),
      });
      host.replaceChildren();
      window.google.accounts.id.renderButton(host, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: 280,
      });
    };

    if (window.google) {
      render();
      return () => {
        cancelled = true;
      };
    }

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', render);
    return () => {
      cancelled = true;
      script?.removeEventListener('load', render);
    };
  }, [clientId]);

  if (!clientId) {
    return null;
  }

  return <div ref={hostRef} style={{ minHeight: 44 }} />;
}

export default GoogleContinue;
