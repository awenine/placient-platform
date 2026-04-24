import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';

interface LoginError {
  detail: string;
}

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  
  const { register, handleSubmit } = useForm();

  useEffect(() => {
    if (location.state?.message) {
      setError(location.state.message);
      // Clear the state so it doesn't stay on refresh
      navigate('/login', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  // Only redirect if authenticated AND there's no incoming error message we need to display
  if (isAuthenticated && !location.state?.message && !error) {
    return <Navigate to="/" />;
  }

  const onSubmit = async (data: any) => {
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/v1/auth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          username: data.email,
          password: data.password,
        }).toString(),
        credentials: 'include', // Include cookies with the request
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.log("Login failed response status:", response.status);
        console.log("Login failed response text:", errorText);
        let errorDetail = 'Login failed';
        try {
          const errorData: LoginError = JSON.parse(errorText);
          errorDetail = errorData.detail || errorDetail;
        } catch (parseError) {
          console.error("Failed to parse error response as JSON", parseError);
        }
        throw new Error(errorDetail);
      }

      const responseData = await response.json();
      console.log("Login successful response status:", response.status);
      console.log("Login successful response data:", responseData);
      login(responseData.access_token);
      navigate('/'); // Redirect to home page after successful login
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '100vh', 
      backgroundColor: 'var(--background-page)' 
    }}>
      <div style={{ 
        backgroundColor: 'var(--background-main)', 
        padding: '40px', 
        borderRadius: '8px', 
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)', 
        width: '100%', 
        maxWidth: '400px' 
      }}>
        <h1 style={{ 
          textAlign: 'center', 
          color: 'var(--text-primary)', 
          marginBottom: '30px' 
        }}>Login</h1>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Email:</label>
            <input
              type="email"
              id="email"
              {...register("email", { required: true })}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid var(--text-secondary)', 
                borderRadius: '4px', 
                boxSizing: 'border-box' 
              }}
            />
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="password" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Password:</label>
            <input
              type="password"
              id="password"
              {...register("password", { required: true })}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid var(--text-secondary)', 
                borderRadius: '4px', 
                boxSizing: 'border-box' 
              }}
            />
          </div>
          {error && (
            <div style={{ color: 'var(--action-destructive)', marginBottom: '15px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          <button 
            type="submit" 
            disabled={isLoading} 
            style={{ 
              backgroundColor: isLoading ? 'var(--action-accent)' : 'var(--action-primary)', 
              color: 'var(--text-primary)', 
              padding: '12px 20px', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: isLoading ? 'not-allowed' : 'pointer', 
              fontSize: '16px' 
            }}>
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
