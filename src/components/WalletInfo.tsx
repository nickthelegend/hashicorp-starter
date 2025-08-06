import { useWallet } from '@txnlab/use-wallet-react';
import { useAccountInfo, useNfd, NfdAvatar } from '@txnlab/use-wallet-ui-react';
import { formatNumber } from '@txnlab/utils-ts';
import { useAuth } from '../contexts/AuthContext';
import React, { useEffect, useState } from 'react';

async function fetchAlgoBalance(address: string): Promise<number | null> {
  try {
    const res = await fetch(`https://mainnet-api.algonode.cloud/v2/accounts/${address}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.amount ? Number(data.amount) / 1_000_000 : 0;
  } catch {
    return null;
  }
}

export function WalletInfo() {
  const { activeAddress } = useWallet();
  const nfdQuery = useNfd();
  const accountQuery = useAccountInfo();
  const { user } = useAuth();
  const [googleBalance, setGoogleBalance] = useState<number | null>(null);
  const [loadingGoogleBalance, setLoadingGoogleBalance] = useState(false);

  // Show Google-connected address and balance if logged in with Google
  useEffect(() => {
    if (user && user.provider === 'google' && user.walletAddress) {
      setLoadingGoogleBalance(true);
      fetchAlgoBalance(user.walletAddress).then(balance => {
        setGoogleBalance(balance);
        setLoadingGoogleBalance(false);
      });
    }
  }, [user]);

  if (user && user.provider === 'google') {
    return (
      <div className="text-center p-8 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Connected with Google
        </h3>
        <p className="text-gray-600 dark:text-gray-300 mb-2">
          Your connected address:
        </p>
        <p className="text-lg font-mono text-blue-700 dark:text-blue-300 break-all mb-4">
          {user.walletAddress || 'No address found'}
        </p>
        <div className="mt-4">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Balance</p>
          {loadingGoogleBalance ? (
            <span className="text-gray-400">Loading...</span>
          ) : googleBalance !== null ? (
            <span className="text-xl font-bold text-gray-900 dark:text-white">{formatNumber(googleBalance, { fractionDigits: 4 })} ALGO</span>
          ) : (
            <span className="text-red-500">Unable to fetch balance</span>
          )}
        </div>
      </div>
    );
  }

  if (!activeAddress) {
    return (
      <div className="text-center p-8 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Connect Your Wallet
        </h3>
        <p className="text-gray-600 dark:text-gray-300">
          Connect your Algorand wallet to view your NFD profile and balance
        </p>
      </div>
    );
  }

  if (nfdQuery.isLoading || accountQuery.isLoading) {
    return (
      <div className="text-center p-8 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
        <p className="text-gray-600 dark:text-gray-300">
          Loading wallet data...
        </p>
      </div>
    );
  }

  const nfd = nfdQuery.data ?? null;
  const accountInfo = accountQuery.data;
  const algoBalance = accountInfo ? Number(accountInfo.amount) / 1_000_000 : 0;

  return (
    <div className="p-8 bg-white dark:bg-black rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <NfdAvatar nfd={nfd} size={64} className="rounded-xl" />
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {nfd?.name || activeAddress}
            </h2>
            {nfd?.name && (
              <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {activeAddress}
              </p>
            )}
          </div>
        </div>

        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <p className="text-sm text-gray-500 dark:text-gray-400">Balance</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {formatNumber(algoBalance, { fractionDigits: 4 })} ALGO
          </p>
        </div>
      </div>

      {nfd?.properties?.userDefined &&
        Object.keys(nfd.properties.userDefined).length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
              NFD Properties
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(nfd.properties.userDefined).map(
                ([key, value]) => (
                  <div
                    key={key}
                    className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg"
                  >
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                      {key}
                    </p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {value}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        )}
    </div>
  );
}
