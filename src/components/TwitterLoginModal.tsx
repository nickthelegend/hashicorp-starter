import React, { useState, useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface TwitterLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TwitterLoginModal: React.FC<TwitterLoginModalProps> = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Listen for messages from the popup window
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'http://localhost:3001') return;

      if (event.data.type === 'TWITTER_LOGIN_SUCCESS') {
        const userData = event.data.user;
        login('twitter', {
          id: userData.id,
          name: userData.name,
          username: userData.username,
          avatar: userData.avatar,
          description: userData.description,
          followers: userData.followers,
        });
        setIsLoading(false);
        onClose();
      } else if (event.data.type === 'TWITTER_LOGIN_ERROR') {
        setError(event.data.error);
        setIsLoading(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [login, onClose]);

  const handleTwitterLogin = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Step 1: Get request token from our backend
      const response = await fetch('http://localhost:3001/auth/twitter/request-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get request token');
      }

      const data = await response.json();
      
      // Step 2: Open popup to Twitter authorization URL
      const popup = window.open(
        data.authorize_url,
        'twitter-login',
        'width=600,height=600,scrollbars=yes,resizable=yes,left=' + 
        (window.screen.width / 2 - 300) + ',top=' + (window.screen.height / 2 - 300)
      );

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }

      // Check if popup is closed manually
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          setIsLoading(false);
        }
      }, 1000);

    } catch (error) {
      console.error('Twitter login error:', error);
      setError(error instanceof Error ? error.message : 'An error occurred');
      setIsLoading(false);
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
          Sign in with X (Twitter)
        </h2>
        
        <div className="space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
              <p className="text-sm text-red-800 dark:text-red-200">
                <strong>Error:</strong> {error}
              </p>
            </div>
          )}

          <button
            onClick={handleTwitterLogin}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-black hover:bg-gray-800 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                Continue with X
              </>
            )}
          </button>
          
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            {isLoading 
              ? 'Opening X authorization...' 
              : 'You\'ll be redirected to X to authorize this application.'
            }
          </p>

          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Note:</strong> Make sure popups are enabled for this site. The authorization will open in a new window.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};