import React from 'react';
import { X } from 'lucide-react';
import { WalletButton } from '@txnlab/use-wallet-ui-react';
import { useWallet } from '@txnlab/use-wallet-react';
import { useAuth } from '../contexts/AuthContext';

interface WalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletConnectModal: React.FC<WalletConnectModalProps> = ({ isOpen, onClose }) => {
  const { activeAddress } = useWallet();
  const { login } = useAuth();

  React.useEffect(() => {
    if (activeAddress) {
      login('wallet', {
        walletAddress: activeAddress,
      });
      onClose();
    }
  }, [activeAddress, login, onClose]);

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
          Connect Your Wallet
        </h2>
        
        <div className="space-y-4">
          <div className="flex justify-center">
            <WalletButton />
          </div>
          
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            Connect your Algorand wallet to continue. Your wallet address will be used as your account identifier.
          </p>
        </div>
      </div>
    </div>
  );
};