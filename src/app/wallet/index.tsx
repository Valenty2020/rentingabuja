import {
  useCreateBankAccount,
  useFundWallet,
  useGetTransactions,
  useGetUserBankAccounts,
  useGetWallet,
  useRequestWithdrawal,
  useUpdateBankAccount,
} from '@/api/wallet';
import { useAuthStore } from '@/store/authStore';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Modal as RNModal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Divider,
  IconButton,
  List,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const generateMockRef = (): string => {
  return `PAY_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
};

const generateMockWithdrawRef = (): string => {
  return `WTH_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
};

const generateMockTxId = (): number => {
  return Math.floor(Math.random() * 100000);
};

const getLocalDateString = (): string => {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatTxDate = (createdAt: string): string => {
  try {
    return new Date(createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'N/A';
  }
};

interface Transaction {
  id: number;
  type: string;
  amount: number;
  status: string;
  reference: string;
  date: string;
}

const INITIAL_TRANSACTION_LOGS: Transaction[] = [
  {
    id: 1,
    type: 'Deposit',
    amount: 50000,
    status: 'success',
    reference: 'PAY_5f9a2e8c',
    date: 'May 28, 2026',
  },
  {
    id: 2,
    type: 'Withdrawal',
    amount: 15000,
    status: 'success',
    reference: 'WTH_9b8f2d1e',
    date: 'May 25, 2026',
  },
];

export default function WalletScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { referrer } = useLocalSearchParams();
  const { user, updateUser } = useAuthStore();

  const { data: walletData } = useGetWallet();
  const fundWalletMutation = useFundWallet();
  const transactionsQuery = useGetTransactions();
  const requestWithdrawalMutation = useRequestWithdrawal();
  const { data: bankAccounts } = useGetUserBankAccounts(user?.id || 0);
  const createBankAccountMutation = useCreateBankAccount(user?.id || 0);
  const updateBankAccountMutation = useUpdateBankAccount(user?.id || 0);

  const activeBank = bankAccounts && bankAccounts.length > 0 ? bankAccounts[0] : null;

  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTION_LOGS);

  // Fund Wallet State
  const [depositVisible, setDepositVisible] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');

  // Withdrawal State
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');

  // Bank Account State
  const [bankVisible, setBankVisible] = useState(false);
  const [bankName, setBankName] = useState(activeBank?.bank_name || '');
  const [accountNumber, setAccountNumber] = useState(activeBank?.account_number || '');
  const [accountName, setAccountName] = useState(activeBank?.account_name || user?.full_name || '');

  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (activeBank) {
      setBankName(activeBank.bank_name);
      setAccountNumber(activeBank.account_number);
      setAccountName(activeBank.account_name);
    }
  }, [activeBank]);

  const activeBalance = walletData?.balance ?? user?.wallet_balance ?? 75000;

  // Setup Bank Account Details
  const handleAddBank = () => {
    if (!bankName || !accountNumber || !accountName) {
      Toast.show({
        type: 'error',
        text1: 'Required Fields',
        text2: 'Please enter all bank details.',
      });
      return;
    }

    setLoading(true);
    if (activeBank) {
      updateBankAccountMutation.mutate(
        {
          id: activeBank.id,
          data: {
            bank_name: bankName,
            account_number: accountNumber,
            account_name: accountName,
          },
        },
        {
          onSuccess: () => {
            setLoading(false);
            setBankVisible(false);
            Toast.show({
              type: 'success',
              text1: 'Bank Account Updated',
              text2: `${bankName} account details updated successfully.`,
            });
          },
          onError: () => {
            setLoading(false);
            setBankVisible(false);
          },
        },
      );
    } else {
      createBankAccountMutation.mutate(
        {
          bank_name: bankName,
          account_number: accountNumber,
          account_name: accountName,
        },
        {
          onSuccess: () => {
            setLoading(false);
            setBankVisible(false);
            Toast.show({
              type: 'success',
              text1: 'Bank Account Registered',
              text2: `${bankName} account details configured securely.`,
            });
          },
          onError: () => {
            setLoading(false);
            setBankVisible(false);
          },
        },
      );
    }
  };

  // Fund Wallet (Deposit Gateway Checkout Simulator)
  const handleFundWallet = () => {
    const amount = Number(depositAmount);
    if (!depositAmount || isNaN(amount) || amount <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Amount',
        text2: 'Please enter a valid deposit amount.',
      });
      return;
    }

    setLoading(true);
    const mockRef = generateMockRef();
    fundWalletMutation.mutate(
      {
        amount,
        payment_reference: mockRef,
      },
      {
        onSuccess: () => {
          setLoading(false);
          setDepositVisible(false);

          // Update Balance in local store
          const newBalance = activeBalance + amount;
          updateUser({ wallet_balance: newBalance });

          // Add local transaction log for instant offline feed feedback
          const newTx: Transaction = {
            id: generateMockTxId(),
            type: 'Deposit',
            amount,
            status: 'success',
            reference: mockRef,
            date: getLocalDateString(),
          };
          setTransactions((prev) => [newTx, ...prev]);
          setDepositAmount('');

          Toast.show({
            type: 'success',
            text1: 'Funded Successfully',
            text2: `${formatCurrency(amount)} deposited successfully.`,
          });
        },
        onError: () => {
          setLoading(false);
          setDepositVisible(false);
        },
      },
    );
  };

  // Process Withdrawal Request
  const handleWithdrawal = () => {
    const amount = Number(withdrawAmount);
    if (!withdrawAmount || isNaN(amount) || amount <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Amount',
        text2: 'Please enter a valid withdrawal amount.',
      });
      return;
    }

    if (!bankName || !accountNumber) {
      Toast.show({
        type: 'error',
        text1: 'Bank Account Required',
        text2: 'Please setup your payout bank account details first.',
      });
      setWithdrawVisible(false);
      setBankVisible(true);
      return;
    }

    if (amount > activeBalance) {
      Toast.show({
        type: 'error',
        text1: 'Insufficient Balance',
        text2: 'You do not have enough funds to complete this withdrawal.',
      });
      return;
    }

    setLoading(true);
    requestWithdrawalMutation.mutate(
      {
        amount,
        bank_account_id: activeBank?.id,
      },
      {
        onSuccess: () => {
          setLoading(false);
          setWithdrawVisible(false);

          // Deduct balance locally too
          const newBalance = activeBalance - amount;
          updateUser({ wallet_balance: newBalance });

          const mockRef = generateMockWithdrawRef();
          const newTx: Transaction = {
            id: generateMockTxId(),
            type: 'Withdrawal',
            amount,
            status: 'success',
            reference: mockRef,
            date: getLocalDateString(),
          };
          setTransactions((prev) => [newTx, ...prev]);
          setWithdrawAmount('');

          Toast.show({
            type: 'success',
            text1: 'Withdrawal Initialized',
            text2: `₦${amount.toLocaleString()} requested. Will reflect in your account shortly.`,
          });
        },
        onError: () => {
          setLoading(false);
          setWithdrawVisible(false);
        },
      },
    );
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const serverTransactions = transactionsQuery.data?.transactions || [];
  const combinedTransactions = [
    ...serverTransactions.map((tx: any) => ({
      id: tx.id,
      type: tx.type === 'credit' ? 'Deposit' : 'Withdrawal',
      amount: Number(tx.amount),
      reference: tx.description.includes('PAY_')
        ? tx.description.split('via ')[1]
        : tx.id.toString(),
      date: formatTxDate(tx.created_at),
    })),
    ...transactions.filter(
      (t) => !serverTransactions.some((st: any) => String(st.id) === String(t.id)),
    ),
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 8,
          paddingBottom: 8,
          paddingTop: insets.top + 8,
          backgroundColor: 'transparent',
        }}
      >
        <IconButton
          icon="chevron-left"
          size={24}
          iconColor={theme.colors.primary}
          onPress={() => {
            if (referrer === 'profile') {
              router.replace('/(tabs)/profile');
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/profile');
            }
          }}
          style={{ margin: 0 }}
        />
        <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginLeft: 8 }}>
          My Wallet
        </Text>
        <View style={{ flex: 1 }} />
      </View>

      <View style={styles.content}>
        {/* Wallet balance display card */}
        <Card
          mode="contained"
          style={[
            styles.balanceCard,
            {
              backgroundColor: 'transparent',
              elevation: 0,
              shadowColor: 'transparent',
              borderWidth: 0,
            },
          ]}
        >
          <Card.Content>
            <Text style={{ color: theme.colors.outline, fontSize: 16 }}>Available Balance</Text>
            <Text
              style={{
                color: theme.colors.onSurface,
                fontSize: 36,
                fontWeight: 'bold',
                marginTop: 8,
                flexShrink: 1,
              }}
              numberOfLines={2}
            >
              {formatCurrency(activeBalance)}
            </Text>
            <View style={styles.cardActions}>
              <Button
                mode="contained"
                onPress={() => setDepositVisible(true)}
                style={styles.actionBtn}
                icon="plus-circle"
              >
                Fund Wallet
              </Button>
              <Button
                mode="outlined"
                onPress={() => setWithdrawVisible(true)}
                style={styles.actionBtn}
                icon="bank-transfer-out"
              >
                Withdraw
              </Button>
            </View>
          </Card.Content>
        </Card>

        {/* Bank settings button linking to SQL bank accounts table */}
        <Card
          mode="contained"
          style={[
            styles.bankCard,
            {
              backgroundColor: 'transparent',
              elevation: 0,
              shadowColor: 'transparent',
              borderWidth: 0,
            },
          ]}
          onPress={() => setBankVisible(true)}
        >
          <Card.Content style={styles.bankContent}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                Payout Bank Account
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 2 }}>
                {bankName
                  ? `${bankName} • ${accountNumber}`
                  : 'Setup target bank for secure withdrawals'}
              </Text>
            </View>
            <Button mode="contained-tonal" compact onPress={() => setBankVisible(true)}>
              {bankName ? 'Edit' : 'Setup'}
            </Button>
          </Card.Content>
        </Card>

        {/* Transaction History log list */}
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Transaction History
        </Text>
        {combinedTransactions.map((item) => (
          <View key={item.id}>
            <List.Item
              title={`${item.type} (${item.reference})`}
              titleStyle={{ fontWeight: 'bold' }}
              description={item.date}
              left={(props) => (
                <List.Icon
                  {...props}
                  icon={
                    item.type === 'Deposit'
                      ? 'arrow-down-bold-circle-outline'
                      : 'arrow-up-bold-circle-outline'
                  }
                  color={item.type === 'Deposit' ? '#00D084' : '#FF4B4B'}
                />
              )}
              right={() => (
                <Text
                  variant="titleMedium"
                  style={{
                    fontWeight: 'bold',
                    color: item.type === 'Deposit' ? '#00D084' : '#FF4B4B',
                    alignSelf: 'center',
                  }}
                >
                  {item.type === 'Deposit' ? '+' : '-'} {formatCurrency(item.amount)}
                </Text>
              )}
            />
            <Divider />
          </View>
        ))}
      </View>

      {/* Fund Wallet Modal */}
      <RNModal
        visible={depositVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDepositVisible(false)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDepositVisible(false)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                Deposit Funds
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setDepositVisible(false)}
                style={{ margin: 0 }}
              />
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 16 }}>
              Initialize secure instant checkout via Paystack or Flutterwave
            </Text>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              <TextInput
                label="Amount (₦)"
                value={depositAmount}
                onChangeText={setDepositAmount}
                mode="outlined"
                keyboardType="numeric"
                style={styles.modalInput}
              />
            </ScrollView>
            <View style={styles.bottomSheetActions}>
              <Button onPress={() => setDepositVisible(false)}>Cancel</Button>
              <Button
                mode="contained"
                onPress={handleFundWallet}
                loading={loading}
                disabled={loading}
                style={{ marginLeft: 8 }}
              >
                Pay Now
              </Button>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Withdrawal Form Modal */}
      <RNModal
        visible={withdrawVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setWithdrawVisible(false)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setWithdrawVisible(false)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                Request Withdrawal
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setWithdrawVisible(false)}
                style={{ margin: 0 }}
              />
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 16 }}>
              Transfer funds securely to your saved payout bank account.
            </Text>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              {bankName ? (
                <View
                  style={[
                    styles.payoutStatus,
                    { backgroundColor: theme.colors.secondaryContainer, marginBottom: 16 },
                  ]}
                >
                  <Text style={{ color: theme.colors.onSecondaryContainer, fontSize: 13 }}>
                    🏦 Sending to: **{bankName} ({accountNumber})**
                  </Text>
                </View>
              ) : (
                <View
                  style={[styles.payoutStatus, { backgroundColor: '#F8D7DA', marginBottom: 16 }]}
                >
                  <Text style={{ color: '#721C24', fontSize: 13 }}>
                    ⚠️ **Warning:** You must set up a bank account before executing withdrawals.
                  </Text>
                </View>
              )}
              <TextInput
                label="Amount to Withdraw (₦)"
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                mode="outlined"
                keyboardType="numeric"
                style={styles.modalInput}
              />
            </ScrollView>
            <View style={styles.bottomSheetActions}>
              <Button onPress={() => setWithdrawVisible(false)}>Cancel</Button>
              <Button
                mode="contained"
                onPress={handleWithdrawal}
                loading={loading}
                disabled={loading || !bankName}
                style={{ marginLeft: 8 }}
              >
                Withdraw Funds
              </Button>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Payout Bank Account Setup Modal */}
      <RNModal
        visible={bankVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBankVisible(false)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setBankVisible(false)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                Payout Bank Account
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setBankVisible(false)}
                style={{ margin: 0 }}
              />
            </View>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              <TextInput
                label="Bank Name"
                value={bankName}
                onChangeText={setBankName}
                mode="outlined"
                style={styles.modalInput}
              />
              <TextInput
                label="Account Number"
                value={accountNumber}
                onChangeText={setAccountNumber}
                mode="outlined"
                keyboardType="numeric"
                maxLength={10}
                style={styles.modalInput}
              />
              <TextInput
                label="Account Name"
                value={accountName}
                onChangeText={setAccountName}
                mode="outlined"
                style={styles.modalInput}
              />
            </ScrollView>
            <View style={styles.bottomSheetActions}>
              <Button onPress={() => setBankVisible(false)}>Cancel</Button>
              <Button
                mode="contained"
                onPress={handleAddBank}
                loading={loading}
                disabled={loading}
                style={{ marginLeft: 8 }}
              >
                Save Details
              </Button>
            </View>
          </View>
        </View>
      </RNModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backWrapper: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  content: {
    padding: 16,
  },
  balanceCard: {
    borderRadius: 20,
    paddingVertical: 16,
    marginBottom: 20,
    elevation: 8,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  actionBtn: {
    flex: 0.48,
    borderRadius: 12,
  },
  bankCard: {
    marginBottom: 24,
    borderRadius: 12,
  },
  bankContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modal: {
    padding: 24,
    margin: 20,
    borderRadius: 16,
  },
  modalInput: {
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  payoutStatus: {
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  bottomSheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  bottomSheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderTopWidth: 1,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bottomSheetTitle: {
    fontWeight: 'bold',
  },
  bottomSheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 12,
  },
});
