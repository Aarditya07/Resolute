'use client';

import { useState } from 'react';
import { createClient } from '../../lib/supabase/client';

export default function TestSupabase() {
  const [status, setStatus] = useState('Not tested');

  async function testConnection() {
    setStatus('Connecting...');

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.getUser();

      if (error && error.name !== 'AuthSessionMissingError') {
        throw error;
      }

      setStatus('Client initialized. Testing network...');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
        {
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      setStatus('Supabase connected successfully!');
    } catch (error) {
      setStatus(`Connection failed: ${String(error)}`);
    }
  }

  return (
    <div style={{ padding: '40px' }}>
      <h1>Supabase Connection Test</h1>

      <button onClick={testConnection}>
        Test Connection
      </button>

      <p>{status}</p>
    </div>
  );
}