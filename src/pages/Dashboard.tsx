import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBankingStore } from '@/store/bankingStore';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Shield, Bell, ArrowDownLeft, ArrowUpRight,
  CheckCircle, XCircle, LogOut, MessageSquare, IndianRupee
} from 'lucide-react';
import type { Transaction } from '@/types/banking';
import FaceVerificationModal from '@/components/FaceVerificationModal';
import NotificationPanel from '@/components/NotificationPanel';
import { toast } from 'sonner';

const SUSPICIOUS_THRESHOLD = 10000;

// Pool of normal transactions that occur automatically
const normalTransactionPool: Omit<Transaction, 'id' | 'timestamp' | 'status'>[] = [
  { type: 'credit', amount: 25000, description: 'Salary Credit', merchant: 'Employer Corp' },
  { type: 'debit', amount: 3500, description: 'Grocery Purchase', merchant: 'D-Mart' },
  { type: 'debit', amount: 1200, description: 'Mobile Recharge', merchant: 'Jio' },
  { type: 'credit', amount: 5000, description: 'UPI Transfer Received', merchant: 'Amit Kumar' },
  { type: 'debit', amount: 800, description: 'Electricity Bill', merchant: 'MSEDCL' },
  { type: 'credit', amount: 2000, description: 'Cashback Reward', merchant: 'Bank Offer' },
  { type: 'debit', amount: 450, description: 'Bus Pass Recharge', merchant: 'KSRTC' },
  { type: 'debit', amount: 1500, description: 'Medicine Purchase', merchant: 'Apollo Pharmacy' },
  { type: 'credit', amount: 8000, description: 'Freelance Payment', merchant: 'Client X' },
  { type: 'debit', amount: 2200, description: 'Internet Bill', merchant: 'Airtel' },
];

// Pool of suspicious high-value debit transactions
const suspiciousTransactionPool: Omit<Transaction, 'id' | 'timestamp' | 'status'>[] = [
  { type: 'debit', amount: 12500, description: 'Online Purchase', merchant: 'Unknown Seller' },
  { type: 'debit', amount: 15000, description: 'Wire Transfer', merchant: 'Foreign Account' },
  { type: 'debit', amount: 11000, description: 'ATM Withdrawal', merchant: 'Remote ATM' },
  { type: 'debit', amount: 14000, description: 'POS Transaction', merchant: 'Unverified Terminal' },
  { type: 'debit', amount: 10500, description: 'Fund Transfer', merchant: 'Unknown Beneficiary' },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    user, transactions, notifications, isAccountBlocked,
    isVerifying, verificationResult, pendingTransaction,
    addTransaction, addNotification, setIsVerifying,
    setVerificationResult, setPendingTransaction, setAccountBlocked,
    updateTransactionStatus, setUser,
  } = useBankingStore();

  const [showNotifications, setShowNotifications] = useState(false);
  const [balance, setBalance] = useState(50000);
  const [monitoringActive, setMonitoringActive] = useState(true);
  const txCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Handle suspicious transaction detection - triggers notification + verification
  const handleSuspiciousDetection = useCallback((transaction: Transaction) => {
    setPendingTransaction(transaction);

    addNotification({
      id: crypto.randomUUID(),
      message: `⚠️ Suspicious debit of ₹${transaction.amount.toLocaleString('en-IN')} detected from "${transaction.merchant}". Identity verification required.`,
      type: 'warning',
      timestamp: new Date(),
      read: false,
      transactionId: transaction.id,
    });

    toast.warning(`🚨 Suspicious transaction detected: ₹${transaction.amount.toLocaleString('en-IN')}`, {
      description: 'Automatic face verification initiating...',
      duration: 5000,
    });

    // Automatically trigger face verification after brief delay for user awareness
    setTimeout(() => {
      setIsVerifying(true);
    }, 1500);
  }, [addNotification, setPendingTransaction, setIsVerifying]);

  // Automatic real-time transaction monitoring
  useEffect(() => {
    if (!user || isAccountBlocked || isVerifying || pendingTransaction) return;

    // Seed initial history
    if (transactions.length === 0) {
      normalTransactionPool.slice(0, 5).forEach((tx, i) => {
        setTimeout(() => {
          addTransaction({
            ...tx,
            id: crypto.randomUUID(),
            timestamp: new Date(Date.now() - (i + 1) * 3600000),
            status: 'approved',
          });
        }, i * 200);
      });
    }

    // Start auto-monitoring: new transaction every 5-8 seconds
    timerRef.current = setInterval(() => {
      if (useBankingStore.getState().isVerifying || useBankingStore.getState().isAccountBlocked || useBankingStore.getState().pendingTransaction) return;

      txCountRef.current++;
      const isSuspicious = txCountRef.current % 4 === 0; // Every 4th transaction is suspicious

      if (isSuspicious) {
        const txData = suspiciousTransactionPool[Math.floor(Math.random() * suspiciousTransactionPool.length)];
        const transaction: Transaction = {
          ...txData,
          id: crypto.randomUUID(),
          timestamp: new Date(),
          status: 'flagged',
        };
        addTransaction(transaction);
        handleSuspiciousDetection(transaction);
      } else {
        const txData = normalTransactionPool[Math.floor(Math.random() * normalTransactionPool.length)];
        const transaction: Transaction = {
          ...txData,
          id: crypto.randomUUID(),
          timestamp: new Date(),
          status: 'approved',
        };
        addTransaction(transaction);

        // Auto-deduct balance for approved debits
        if (txData.type === 'debit') {
          setBalance((b) => b - txData.amount);
        } else {
          setBalance((b) => b + txData.amount);
        }

        toast.info(`New transaction: ${txData.type === 'credit' ? '+' : '-'}₹${txData.amount.toLocaleString('en-IN')} – ${txData.description}`, {
          duration: 2000,
        });
      }
    }, Math.random() * 3000 + 5000); // 5-8 second intervals

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [user, isAccountBlocked, isVerifying, pendingTransaction, transactions.length]);

  const handleVerificationComplete = (success: boolean) => {
    setIsVerifying(false);
    setVerificationResult(success ? 'success' : 'failed');

    if (success && pendingTransaction) {
      updateTransactionStatus(pendingTransaction.id, 'approved');
      setBalance((b) => b - pendingTransaction.amount);
      addNotification({
        id: crypto.randomUUID(),
        message: `✅ Transaction of ₹${pendingTransaction.amount.toLocaleString('en-IN')} approved after successful verification.`,
        type: 'success',
        timestamp: new Date(),
        read: false,
      });
      toast.success('Verification successful – Transaction approved!');
      setPendingTransaction(null);
    } else if (!success && pendingTransaction) {
      updateTransactionStatus(pendingTransaction.id, 'blocked');
      setAccountBlocked(true);
      addNotification({
        id: crypto.randomUUID(),
        message: `🚫 Verification failed. Account has been temporarily blocked for security.`,
        type: 'danger',
        timestamp: new Date(),
        read: false,
      });
      toast.error('Verification failed – Account blocked! Redirecting to AI Support...', { duration: 3000 });
      setPendingTransaction(null);

      // Auto-redirect to AI Support for account recovery
      setTimeout(() => navigate('/support'), 3000);
    }

    setTimeout(() => setVerificationResult(null), 4000);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = () => {
    setUser(null);
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-foreground text-lg leading-tight">Rural DigiBank</h1>
              <p className="text-xs text-muted-foreground">Welcome, {user.fullName.split(' ')[0]}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Account Blocked Banner */}
        <AnimatePresence>
          {isAccountBlocked && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-destructive bg-destructive/10">
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <XCircle className="w-6 h-6 text-destructive" />
                    <div>
                      <p className="font-semibold text-destructive">Account Temporarily Blocked</p>
                      <p className="text-sm text-muted-foreground">Face verification failed. Contact support to unblock.</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate('/support')}>
                    <MessageSquare className="mr-2 w-4 h-4" /> Contact Support
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Verification Result */}
        <AnimatePresence>
          {verificationResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className={verificationResult === 'success' ? 'border-success bg-success/10' : 'border-destructive bg-destructive/10'}>
                <CardContent className="py-4 flex items-center gap-3">
                  {verificationResult === 'success' ? (
                    <>
                      <CheckCircle className="w-6 h-6 text-success" />
                      <p className="font-semibold text-success">Verification Successful – Transaction Approved</p>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 text-destructive" />
                      <p className="font-semibold text-destructive">Verification Failed – Suspicious Activity Detected</p>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Balance + Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="glass-card md:col-span-2">
            <CardContent className="py-6">
              <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
              <div className="flex items-baseline gap-1">
                <IndianRupee className="w-6 h-6 text-foreground" />
                <span className="text-4xl font-bold text-foreground">{balance.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">A/C: {user.accountNumber} • {user.bankName}</p>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardContent className="py-6 flex flex-col justify-center gap-3">
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-2.5 h-2.5 rounded-full ${isAccountBlocked ? 'bg-destructive' : 'bg-success animate-pulse'}`} />
                <span className="text-sm font-semibold text-foreground">
                  {isAccountBlocked ? 'Monitoring Paused' : 'Live Monitoring Active'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {isAccountBlocked
                  ? 'Account blocked. Contact support to resume.'
                  : 'Transactions are being monitored in real time. Suspicious debits ≥₹10,000 will trigger automatic face verification.'}
              </p>
              {isAccountBlocked && (
                <Button variant="outline" size="sm" onClick={() => navigate('/support')}>
                  <MessageSquare className="mr-2 w-4 h-4" /> AI Support
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transactions */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No transactions yet</p>
              ) : (
                transactions.map((tx) => (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        tx.type === 'credit' ? 'bg-success/15' : tx.status === 'flagged' || tx.status === 'blocked' ? 'bg-destructive/15' : 'bg-muted'
                      }`}>
                        {tx.type === 'credit' ? (
                          <ArrowDownLeft className="w-5 h-5 text-success" />
                        ) : (
                          <ArrowUpRight className={`w-5 h-5 ${tx.status === 'flagged' || tx.status === 'blocked' ? 'text-destructive' : 'text-muted-foreground'}`} />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{tx.merchant} • {tx.timestamp.toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${tx.type === 'credit' ? 'text-success' : 'text-foreground'}`}>
                        {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                      </p>
                      <Badge variant={
                        tx.status === 'approved' ? 'default' :
                        tx.status === 'flagged' ? 'destructive' :
                        tx.status === 'blocked' ? 'destructive' : 'secondary'
                      } className="text-[10px]">
                        {tx.status === 'flagged' && '⚠️ '}{tx.status.toUpperCase()}
                      </Badge>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Notification Panel */}
      <AnimatePresence>
        {showNotifications && (
          <NotificationPanel onClose={() => setShowNotifications(false)} />
        )}
      </AnimatePresence>

      {/* Face Verification Modal */}
      <AnimatePresence>
        {isVerifying && (
          <FaceVerificationModal onComplete={handleVerificationComplete} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
