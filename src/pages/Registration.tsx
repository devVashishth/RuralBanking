import { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { useBankingStore } from '@/store/bankingStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Camera, UserPlus, CheckCircle, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const Registration = () => {
  const navigate = useNavigate();
  const setUser = useBankingStore((s) => s.setUser);
  const webcamRef = useRef<Webcam>(null);
  const [step, setStep] = useState<'details' | 'face' | 'done'>('details');
  const [capturedFace, setCapturedFace] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    accountNumber: '',
    bankName: '',
  });

  const handleInputChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.phone || !form.accountNumber || !form.bankName) {
      toast.error('Please fill all fields');
      return;
    }
    setStep('face');
  };

  const captureFace = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedFace(imageSrc);
      toast.success('Face captured successfully!');
    }
  }, []);

  const completeRegistration = () => {
    if (!capturedFace) {
      toast.error('Please capture your face first');
      return;
    }
    const user = {
      id: crypto.randomUUID(),
      ...form,
      faceData: capturedFace,
      isBlocked: false,
      registeredAt: new Date(),
    };
    setUser(user);
    setStep('done');
    toast.success('Registration complete!');
    setTimeout(() => navigate('/dashboard'), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-4">
            <Shield className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Rural DigiBank</h1>
          <p className="text-muted-foreground mt-1">Secure Digital Banking for Everyone</p>
        </div>

        {step === 'details' && (
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="w-5 h-5" /> Create Account
              </CardTitle>
              <CardDescription>Enter your banking details to get started</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDetailsSubmit} className="space-y-4">
                {[
                  { label: 'Full Name', field: 'fullName', type: 'text', placeholder: 'Rajesh Kumar' },
                  { label: 'Email ID', field: 'email', type: 'email', placeholder: 'rajesh@example.com' },
                  { label: 'Phone Number', field: 'phone', type: 'tel', placeholder: '+91 98765 43210' },
                  { label: 'Bank Account Number', field: 'accountNumber', type: 'text', placeholder: '1234567890' },
                  { label: 'Bank Name', field: 'bankName', type: 'text', placeholder: 'State Bank of India' },
                ].map(({ label, field, type, placeholder }) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={field}>{label}</Label>
                    <Input
                      id={field}
                      type={type}
                      placeholder={placeholder}
                      value={form[field as keyof typeof form]}
                      onChange={(e) => handleInputChange(field, e.target.value)}
                    />
                  </div>
                ))}
                <Button type="submit" className="w-full">
                  Next: Register Face <Camera className="ml-2 w-4 h-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 'face' && (
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="w-5 h-5" /> Face Registration
              </CardTitle>
              <CardDescription>Position your face in the frame and capture</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative rounded-xl overflow-hidden border-2 border-primary/30 aspect-[4/3]">
                {!capturedFace ? (
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: 'user', width: 640, height: 480 }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img src={capturedFace} alt="Captured face" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 border-4 border-dashed border-primary/20 rounded-xl pointer-events-none m-8" />
              </div>

              <div className="flex gap-3">
                {!capturedFace ? (
                  <Button onClick={captureFace} className="flex-1">
                    <Camera className="mr-2 w-4 h-4" /> Capture Face
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setCapturedFace(null)} className="flex-1">
                      Retake
                    </Button>
                    <Button onClick={completeRegistration} className="flex-1">
                      <CheckCircle className="mr-2 w-4 h-4" /> Complete Registration
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {step === 'done' && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-success mb-4">
              <CheckCircle className="w-10 h-10 text-success-foreground" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Registration Successful!</h2>
            <p className="text-muted-foreground mt-2">Redirecting to your dashboard...</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Registration;
