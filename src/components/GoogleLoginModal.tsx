import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface GoogleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

declare global {
  interface Window {
    google: any;
  }
}

export const GoogleLoginModal: React.FC<GoogleLoginModalProps> = ({ isOpen, onClose }) => {
  const { login } = useAuth();

  useEffect(() => {
    if (isOpen) {
      // Load Google OAuth script
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);

      script.onload = () => {
        if (window.google) {
          window.google.accounts.id.initialize({
            client_id: '999958886943-i9dho0k3utka124o1r8nl67in4sthbrv.apps.googleusercontent.com',
            callback: handleGoogleResponse,
          });

          window.google.accounts.id.renderButton(
            document.getElementById('google-signin-button'),
            {
              theme: 'outline',
              size: 'large',
              width: '100%',
            }
          );
        }
      };

      return () => {
        document.body.removeChild(script);
      };
    }
  }, [isOpen]);

  const handleGoogleResponse = async (response: any) => {
    try {
      // Decode the JWT token to get user info
      const payload = JSON.parse(atob(response.credential.split('.')[1]));

      // Store credential temporarily for address fetching
      localStorage.setItem('googleCredential', response.credential);

      // Fetch address from backend
      let address = undefined;
      try {
        const res = await fetch('http://localhost:3002/api/get-address', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential: response.credential }),
        });
        if (res.ok) {
          const data = await res.json();
          address = data.address;
        }
      } catch (err) {
        console.error('Failed to fetch address:', err);
      }

      login('google', {
        id: payload.sub,
        name: payload.name,
        email: payload.email,
        avatar: payload.picture,
        walletAddress: address,
      });

      onClose();
    } catch (error) {
      console.error('Google login error:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <X size={20} />
        </button>
        
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
          Sign in with Google
        </h2>
        
        <div className="space-y-4">
          <div id="google-signin-button" className="w-full"></div>
          
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
};