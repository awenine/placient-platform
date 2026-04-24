import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { userName } = useAuth();

  return (
    <div style={{ padding: '50px', textAlign: 'center' }}>
      <h1>Welcome to the Placient Platform, {userName || 'User'}!</h1>
      <p>Use the sidebar to navigate to the different sections of the application.</p>
    </div>
  );
}
