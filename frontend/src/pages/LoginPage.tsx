import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema } from '../types/schemas';
import type { LoginData } from '../types/schemas';
import type { components } from '../types/api';

type LoginError = components['schemas']['HTTPValidationError'];

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginData>({
    resolver: zodResolver(LoginSchema),
  });

  useEffect(() => {
    if (location.state?.message) {
      setError(location.state.message);
      navigate('/login', { replace: true, state: {} });
    }
  }, [location, navigate]);

  if (isAuthenticated && !error) {
    return <Navigate to="/" />;
  }

  const onSubmit = async (data: LoginData) => {
    setError(null);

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
        credentials: 'include',
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorDetail = 'Login failed';
        try {
          const errorData: LoginError = JSON.parse(errorText);
          // @ts-ignore
          errorDetail = errorData.detail?.[0]?.msg || errorData.detail || errorDetail;
        } catch (parseError) {
          // Keep the generic error if parsing fails
        }
        throw new Error(errorDetail);
      }

      const responseData = await response.json();
      login(responseData.access_token);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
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
              {...register("email")}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid var(--text-secondary)', 
                borderRadius: '4px', 
                boxSizing: 'border-box' 
              }}
            />
            {errors.email && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.email.message}</p>}
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="password" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Password:</label>
            <input
              type="password"
              id="password"
              {...register("password")}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid var(--text-secondary)', 
                borderRadius: '4px', 
                boxSizing: 'border-box' 
              }}
            />
            {errors.password && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.password.message}</p>}
          </div>
          {error && (
            <div style={{ color: 'var(--action-destructive)', marginBottom: '15px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          <button 
            type="submit" 
            disabled={isSubmitting} 
            style={{ 
              backgroundColor: isSubmitting ? 'var(--action-accent)' : 'var(--action-primary)', 
              color: 'var(--text-primary)', 
              padding: '12px 20px', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: isSubmitting ? 'not-allowed' : 'pointer', 
              fontSize: '16px' 
            }}>
            {isSubmitting ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
