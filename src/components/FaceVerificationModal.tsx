import { useRef, useState, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { useBankingStore } from '@/store/bankingStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Camera, Loader2, CheckCircle, XCircle, ScanFace } from 'lucide-react';

interface Props {
  onComplete: (success: boolean) => void;
}

/**
 * Simulated face comparison. Compares pixel data between two images.
 * In a real system, this would use a proper face recognition model.
 * For the prototype, we compare average brightness/color channels
 * and add randomness to simulate real verification.
 */
const compareFaces = (captured: string, registered: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const canvas1 = document.createElement('canvas');
    const canvas2 = document.createElement('canvas');
    const ctx1 = canvas1.getContext('2d');
    const ctx2 = canvas2.getContext('2d');
    const img1 = new Image();
    const img2 = new Image();
    const SIZE = 64;

    let loaded = 0;
    const onLoad = () => {
      loaded++;
      if (loaded < 2) return;
      canvas1.width = canvas2.width = SIZE;
      canvas1.height = canvas2.height = SIZE;
      ctx1?.drawImage(img1, 0, 0, SIZE, SIZE);
      ctx2?.drawImage(img2, 0, 0, SIZE, SIZE);

      const data1 = ctx1?.getImageData(0, 0, SIZE, SIZE).data;
      const data2 = ctx2?.getImageData(0, 0, SIZE, SIZE).data;

      if (!data1 || !data2) { resolve(false); return; }

      // Compare average color channels
      let diff = 0;
      for (let i = 0; i < data1.length; i += 4) {
        diff += Math.abs(data1[i] - data2[i]); // R
        diff += Math.abs(data1[i+1] - data2[i+1]); // G
        diff += Math.abs(data1[i+2] - data2[i+2]); // B
      }
      const avgDiff = diff / (SIZE * SIZE * 3);

      // Threshold-based match with some tolerance
      // Same person in similar lighting: avgDiff < 60 typically
      // For prototype: high pass rate for same webcam session
      const match = avgDiff < 80;
      resolve(match);
    };

    img1.onload = onLoad;
    img2.onload = onLoad;
    img1.src = captured;
    img2.src = registered;
  });
};

const FaceVerificationModal = ({ onComplete }: Props) => {
  const webcamRef = useRef<Webcam>(null);
  const user = useBankingStore((s) => s.user);
  const [status, setStatus] = useState<'camera' | 'verifying' | 'success' | 'failed'>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(3);

  // Auto-capture with countdown
  useEffect(() => {
    if (status !== 'camera') return;
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer);
          handleCapture();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  const handleCapture = useCallback(async () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc || !user?.faceData) {
      setStatus('failed');
      setTimeout(() => onComplete(false), 1500);
      return;
    }

    setCapturedImage(imageSrc);
    setStatus('verifying');

    // Simulate verification delay
    await new Promise((r) => setTimeout(r, 2000));

    const match = await compareFaces(imageSrc, user.faceData);
    setStatus(match ? 'success' : 'failed');
    setTimeout(() => onComplete(match), 1500);
  }, [user, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-md"
      >
        <Card className="glass-card border-2 border-warning">
          <CardHeader className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-warning/15 mx-auto mb-2">
              <ScanFace className="w-6 h-6 text-warning" />
            </div>
            <CardTitle>Identity Verification Required</CardTitle>
            <CardDescription>
              {status === 'camera' && 'Position your face in the frame. Auto-capturing...'}
              {status === 'verifying' && 'Analyzing face data...'}
              {status === 'success' && 'Face matched successfully!'}
              {status === 'failed' && 'Face verification failed!'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative rounded-xl overflow-hidden aspect-[4/3] border border-border">
              {(status === 'camera') && (
                <>
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: 'user', width: 640, height: 480 }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-48 border-4 border-dashed border-warning/50 rounded-full" />
                  </div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-foreground/70 text-primary-foreground px-4 py-2 rounded-full text-sm font-bold">
                    Capturing in {countdown}...
                  </div>
                </>
              )}
              {status === 'verifying' && capturedImage && (
                <div className="relative">
                  <img src={capturedImage} alt="Captured" className="w-full h-full object-cover opacity-50" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
                      <p className="text-sm font-medium text-foreground mt-2">Comparing with registered face...</p>
                    </div>
                  </div>
                </div>
              )}
              {status === 'success' && (
                <div className="flex items-center justify-center h-full bg-success/10 py-16">
                  <div className="text-center">
                    <CheckCircle className="w-16 h-16 text-success mx-auto" />
                    <p className="font-bold text-success mt-3">Verification Successful</p>
                    <p className="text-sm text-muted-foreground">Transaction Approved</p>
                  </div>
                </div>
              )}
              {status === 'failed' && (
                <div className="flex items-center justify-center h-full bg-destructive/10 py-16">
                  <div className="text-center">
                    <XCircle className="w-16 h-16 text-destructive mx-auto" />
                    <p className="font-bold text-destructive mt-3">Verification Failed</p>
                    <p className="text-sm text-muted-foreground">Account will be blocked</p>
                  </div>
                </div>
              )}
            </div>

            {status === 'camera' && (
              <Button onClick={handleCapture} className="w-full">
                <Camera className="mr-2 w-4 h-4" /> Capture Now
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default FaceVerificationModal;
