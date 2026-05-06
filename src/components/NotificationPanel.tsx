import { motion } from 'framer-motion';
import { useBankingStore } from '@/store/bankingStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, AlertTriangle, CheckCircle, XCircle, Info } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const iconMap = {
  warning: AlertTriangle,
  success: CheckCircle,
  danger: XCircle,
  info: Info,
};

const colorMap = {
  warning: 'text-warning',
  success: 'text-success',
  danger: 'text-destructive',
  info: 'text-primary',
};

const NotificationPanel = ({ onClose }: Props) => {
  const { notifications, markNotificationRead } = useBankingStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed top-0 right-0 z-50 h-full w-full max-w-sm bg-card border-l border-border shadow-2xl"
    >
      <Card className="h-full rounded-none border-0">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border">
          <CardTitle className="text-lg">Notifications</CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 80px)' }}>
          {notifications.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">No notifications</p>
          ) : (
            notifications.map((n) => {
              const Icon = iconMap[n.type];
              return (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onClick={() => markNotificationRead(n.id)}
                  className={`p-4 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors ${
                    !n.read ? 'bg-primary/5' : ''
                  }`}
                >
                  <div className="flex gap-3">
                    <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${colorMap[n.type]}`} />
                    <div>
                      <p className="text-sm text-foreground">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{n.timestamp.toLocaleTimeString()}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default NotificationPanel;
