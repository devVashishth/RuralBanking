import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBankingStore } from '@/store/bankingStore';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Shield, Send, ArrowLeft, Bot, User, CheckCircle, XCircle, Lock } from 'lucide-react';
import type { ChatMessage } from '@/types/banking';
import { toast } from 'sonner';

type VerificationStep = 'greeting' | 'security_q1' | 'security_q2' | 'otp_sent' | 'otp_verify' | 'identity_confirm' | 'success' | 'failed';

const MOCK_OTP = '483926';

const SupportChat = () => {
  const navigate = useNavigate();
  const { user, isAccountBlocked, setAccountBlocked, chatMessages, addChatMessage, resetChat } = useBankingStore();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [step, setStep] = useState<VerificationStep>('greeting');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [otpValue, setOtpValue] = useState('');
  const [otpAttempts, setOtpAttempts] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  const MAX_FAILED = 3;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [chatMessages, isTyping]);

  // Initial greeting
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    resetChat();

    setTimeout(() => {
      addBotMessage(
        isAccountBlocked
          ? "🔒 Hello! I'm your AI Banking Security Assistant. I can see your account has been temporarily blocked due to a failed face verification.\n\nDon't worry — I'll help you verify your identity and restore access through a few quick steps.\n\nLet's begin the verification process. I'll ask you some security questions first.\n\n**Question 1:** What is your registered full name on this account?"
          : "Hello! I'm your AI Banking Security Assistant. Your account is currently active. How can I help you today?"
      );
      if (isAccountBlocked) setStep('security_q1');
    }, 800);
  }, []);

  const addBotMessage = (content: string) => {
    addChatMessage({
      id: crypto.randomUUID(),
      role: 'assistant',
      content,
      timestamp: new Date(),
    });
  };

  const addUserMessage = (content: string) => {
    addChatMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    });
  };

  const simulateTyping = (callback: () => void, delay = 1200) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      callback();
    }, delay);
  };

  const handleSend = () => {
    if (!input.trim() || isTyping) return;
    const msg = input.trim();
    addUserMessage(msg);
    setInput('');
    processStep(msg);
  };

  const processStep = (userInput: string) => {
    if (step === 'success' || step === 'failed') return;

    switch (step) {
      case 'security_q1':
        handleSecurityQ1(userInput);
        break;
      case 'security_q2':
        handleSecurityQ2(userInput);
        break;
      case 'otp_verify':
        // OTP handled separately via OTP input
        break;
      case 'identity_confirm':
        handleIdentityConfirm(userInput);
        break;
      default:
        simulateTyping(() => {
          addBotMessage("I can help you with account recovery. Would you like to start the identity verification process? Please type **yes** to begin.");
          if (userInput.toLowerCase().includes('yes')) {
            setStep('security_q1');
            addBotMessage("**Question 1:** What is your registered full name on this account?");
          }
        });
    }
  };

  const handleSecurityQ1 = (answer: string) => {
    simulateTyping(() => {
      if (user && answer.toLowerCase().trim() === user.fullName.toLowerCase().trim()) {
        addBotMessage("✅ Name verified successfully!\n\n**Question 2:** What is the email address registered with your bank account?");
        setStep('security_q2');
      } else {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);
        if (attempts >= MAX_FAILED) {
          handleMaxFailed();
        } else {
          addBotMessage(`❌ That doesn't match our records. You have ${MAX_FAILED - attempts} attempt(s) remaining.\n\nPlease try again: What is your registered full name?`);
        }
      }
    });
  };

  const handleSecurityQ2 = (answer: string) => {
    simulateTyping(() => {
      if (user && answer.toLowerCase().trim() === user.email.toLowerCase().trim()) {
        addBotMessage(`✅ Email verified successfully!\n\nNow I'll send a One-Time Password (OTP) to your registered phone number ending in ****${user.phone.slice(-4)}.\n\n📱 OTP has been sent! Please enter the 6-digit code below.\n\n_For this prototype, use OTP: **${MOCK_OTP}**_`);
        setStep('otp_sent');
        // Auto-transition to OTP input
        setTimeout(() => setStep('otp_verify'), 500);
      } else {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);
        if (attempts >= MAX_FAILED) {
          handleMaxFailed();
        } else {
          addBotMessage(`❌ Email doesn't match our records. You have ${MAX_FAILED - attempts} attempt(s) remaining.\n\nPlease try again: What is your registered email address?`);
        }
      }
    });
  };

  const handleOTPSubmit = () => {
    if (otpValue.length !== 6) return;
    addUserMessage(`OTP: ${otpValue}`);

    simulateTyping(() => {
      if (otpValue === MOCK_OTP) {
        addBotMessage("✅ OTP verified successfully!\n\nOne final step — for additional identity confirmation:\n\n**What is your bank account number?**");
        setStep('identity_confirm');
        setOtpValue('');
      } else {
        const attempts = otpAttempts + 1;
        setOtpAttempts(attempts);
        setOtpValue('');
        if (attempts >= 3) {
          handleMaxFailed();
        } else {
          addBotMessage(`❌ Invalid OTP. You have ${3 - attempts} attempt(s) remaining. Please try again.`);
        }
      }
    });
  };

  const handleIdentityConfirm = (answer: string) => {
    simulateTyping(() => {
      if (user && answer.replace(/\s/g, '') === user.accountNumber.replace(/\s/g, '')) {
        setStep('success');
        setAccountBlocked(false);
        addBotMessage(
          "🎉 **Identity Verified Successfully!**\n\nYour account has been successfully unblocked. You can now continue using your banking services.\n\n✅ All security checks passed:\n• Full name — Verified\n• Email address — Verified\n• OTP — Verified\n• Account number — Verified\n\nYour account is now fully active. You will be redirected to your dashboard shortly."
        );
        toast.success('Account successfully unblocked!', {
          description: 'Your identity has been verified. Full access restored.',
        });
        setTimeout(() => navigate('/dashboard'), 5000);
      } else {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);
        if (attempts >= MAX_FAILED) {
          handleMaxFailed();
        } else {
          addBotMessage(`❌ Account number doesn't match. You have ${MAX_FAILED - attempts} attempt(s) remaining.\n\nPlease try again: What is your bank account number?`);
        }
      }
    });
  };

  const handleMaxFailed = () => {
    setStep('failed');
    addBotMessage(
      "🚫 **Verification Failed**\n\nYou have exceeded the maximum number of attempts. Your account remains blocked for security purposes.\n\n⚠️ Please contact your bank directly for manual verification:\n\n📞 Helpline: 1800-XXX-XXXX\n📧 Email: support@ruraldigibank.com\n🏦 Visit your nearest branch with a valid government ID.\n\nWe take your account security very seriously. This measure is in place to protect you from unauthorized access."
    );
    toast.error('Verification failed. Account remains blocked.', {
      description: 'Please contact your bank for manual verification.',
    });
  };

  const isInputDisabled = step === 'success' || step === 'failed' || step === 'otp_verify' || isTyping;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h1 className="font-bold text-foreground leading-tight">AI Security Assistant</h1>
            <p className="text-xs text-success">Online • Identity Verification</p>
          </div>
          {isAccountBlocked && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-destructive/15">
              <Lock className="w-3.5 h-3.5 text-destructive" />
              <span className="text-xs font-medium text-destructive">Blocked</span>
            </div>
          )}
        </div>
      </header>

      {/* Step Progress */}
      {isAccountBlocked && step !== 'success' && step !== 'failed' && (
        <div className="max-w-3xl mx-auto w-full px-4 pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <StepDot active={step === 'security_q1'} done={(['security_q2', 'otp_sent', 'otp_verify', 'identity_confirm'] as string[]).includes(step)} label="Security Q1" />
            <div className="flex-1 h-px bg-border" />
            <StepDot active={step === 'security_q2'} done={(['otp_sent', 'otp_verify', 'identity_confirm'] as string[]).includes(step)} label="Security Q2" />
            <div className="flex-1 h-px bg-border" />
            <StepDot active={step === 'otp_verify' || step === 'otp_sent'} done={(['identity_confirm'] as string[]).includes(step)} label="OTP" />
            <div className="flex-1 h-px bg-border" />
            <StepDot active={step === 'identity_confirm'} done={false} label="Confirm" />
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto max-w-3xl w-full mx-auto px-4 py-6 space-y-4">
        {chatMessages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-primary-foreground" />
              </div>
            )}
            <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm whitespace-pre-line ${
              msg.role === 'user'
                ? 'bg-primary text-primary-foreground rounded-br-md'
                : 'bg-muted text-foreground rounded-bl-md'
            }`}>
              {renderMarkdownLite(msg.content)}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </motion.div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Bot className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="bg-muted px-4 py-3 rounded-2xl rounded-bl-md">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        {/* OTP Input Widget */}
        <AnimatePresence>
          {step === 'otp_verify' && !isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex justify-center"
            >
              <Card className="w-full max-w-sm">
                <CardContent className="pt-6 flex flex-col items-center gap-4">
                  <p className="text-sm font-medium text-foreground">Enter 6-digit OTP</p>
                  <InputOTP maxLength={6} value={otpValue} onChange={setOtpValue}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                  <Button onClick={handleOTPSubmit} disabled={otpValue.length !== 6} className="w-full">
                    Verify OTP
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success / Failed banners */}
        <AnimatePresence>
          {step === 'success' && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <Card className="border-success bg-success/10">
                <CardContent className="py-4 flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-success" />
                  <div>
                    <p className="font-semibold text-success">Account Unblocked Successfully</p>
                    <p className="text-sm text-muted-foreground">Redirecting to dashboard...</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
          {step === 'failed' && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <Card className="border-destructive bg-destructive/10">
                <CardContent className="py-4 flex items-center gap-3">
                  <XCircle className="w-6 h-6 text-destructive" />
                  <div>
                    <p className="font-semibold text-destructive">Verification Failed</p>
                    <p className="text-sm text-muted-foreground">Please contact your bank for manual verification.</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input */}
      <div className="sticky bottom-0 border-t border-border bg-card/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={
              step === 'otp_verify' ? 'Use the OTP input above...' :
              step === 'success' ? 'Account unblocked! Redirecting...' :
              step === 'failed' ? 'Contact your bank for assistance' :
              'Type your answer...'
            }
            disabled={isInputDisabled}
            className="flex-1"
          />
          <Button onClick={handleSend} disabled={!input.trim() || isInputDisabled}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// Simple step dot indicator
const StepDot = ({ active, done, label }: { active: boolean; done: boolean; label: string }) => (
  <div className="flex flex-col items-center gap-1">
    <div className={`w-3 h-3 rounded-full border-2 transition-colors ${
      done ? 'bg-success border-success' :
      active ? 'bg-primary border-primary' :
      'bg-transparent border-muted-foreground/40'
    }`} />
    <span className={`text-[10px] ${done ? 'text-success' : active ? 'text-primary' : 'text-muted-foreground'}`}>
      {label}
    </span>
  </div>
);

// Simple markdown-like renderer for bold text
const renderMarkdownLite = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
};

export default SupportChat;
