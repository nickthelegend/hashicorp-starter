import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { WalletButton } from '@txnlab/use-wallet-ui-react';
import { useWallet } from '@txnlab/use-wallet-react';
import { useAccountInfo } from '@txnlab/use-wallet-ui-react';
import { useAuth } from '../contexts/AuthContext';
import { formatNumber, formatShortAddress } from '@txnlab/utils-ts';

interface WalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletConnectModal: React.FC<WalletConnectModalProps> = ({ isOpen, onClose }) => {
  const { activeAddress } = useWallet();
  const { login, user } = useAuth();
  const accountQuery = useAccountInfo();
  const [fetchedAddress, setFetchedAddress] = useState<string | null>(null);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);

  // Fetch address from API when user is authenticated
  useEffect(() => {
    const fetchAddress = async () => {
      if (user && user.provider === 'google' && !fetchedAddress && !isLoadingAddress) {
        setIsLoadingAddress(true);
        try {
          // Get the stored credential from localStorage
          const credential = localStorage.getItem('googleCredential');
          if (credential) {
            const res = await fetch('http://localhost:3002/api/get-address', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential }),
            });
            if (res.ok) {
              const data = await res.json();
              setFetchedAddress(data.address);
            } else {
              console.error('Failed to fetch address:', res.status);
              setFetchedAddress('Failed to fetch address');
            }
          } else {
            setFetchedAddress('No credential available');
          }
        } catch (error) {
          console.error('Failed to fetch address:', error);
          setFetchedAddress('Error fetching address');
        } finally {
          setIsLoadingAddress(false);
        }
      }
    };

    fetchAddress();
  }, [user, fetchedAddress, isLoadingAddress]);

  React.useEffect(() => {
    if (activeAddress) {
      login('wallet', {
        walletAddress: activeAddress,
      });
      onClose();
    }
  }, [activeAddress, login, onClose]);

  if (!isOpen) return null;

  const accountInfo = accountQuery.data;
  const algoBalance = accountInfo ? Number(accountInfo.amount) / 1_000_000 : 0;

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
          Connect Your Wallet
        </h2>
        
        <div className="space-y-4">
          <div className="flex justify-center">
            <WalletButton />
          </div>
          
          {/* Show fetched address if available */}
          {fetchedAddress && (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Connected Address (from API)
              </h3>
              <p className="text-sm font-mono text-gray-900 dark:text-white break-all">
                {fetchedAddress}
              </p>
            </div>
          )}

          {/* Show wallet balance if connected */}
          {activeAddress && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
                Wallet Balance (MainNet)
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {formatShortAddress(activeAddress)}
                </span>
                <span className="text-lg font-bold text-blue-900 dark:text-blue-100">
                  {formatNumber(algoBalance, { fractionDigits: 4 })} ALGO
                </span>
              </div>
            </div>
          )}

          {isLoadingAddress && (
            <div className="text-center py-2">
              <div className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Loading address from API...
                </p>
              </div>
            </div>
          )}
          
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            Connect your Algorand wallet to continue. Your wallet address will be used as your account identifier.
          </p>
        </div>
      </div>
    </div>
  );
};