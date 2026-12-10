import { useState } from 'react';
import { LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';

export function VerifyEmailPage() {
  const { user, resendVerificationEmail, refreshVerificationStatus, logout } = useAuth();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  const handleCheckVerified = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setChecking(true);
    const verified = await refreshVerificationStatus();
    setChecking(false);
    if (!verified) {
      setErrorMessage(
        'Your email is not verified yet. Please click the verification link in your Gmail inbox (or Spam folder), then try again.',
      );
    }
  };

  const handleResend = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setResending(true);
    const result = await resendVerificationEmail();
    setResending(false);
    if (result.ok) {
      setStatusMessage('A new verification link has been sent to your Gmail.');
    } else {
      setErrorMessage(result.error ?? 'Could not resend verification email.');
    }
  };

  return (
    <div className="min-h-screen bg-muted/40 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg text-center">
        <CardHeader className="space-y-3">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
            <MailCheck className="h-7 w-7" />
          </div>
          <div>
            <CardTitle className="text-2xl">Verify Your Gmail</CardTitle>
            <CardDescription className="mt-1.5">
              We sent a verification link to{' '}
              <span className="font-medium text-foreground">{user?.username}</span>.
              Please open your inbox and click the link to activate your PesoFlow account.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {statusMessage && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage}
            </div>
          )}

          <Button
            className="w-full gap-2"
            disabled={checking}
            onClick={handleCheckVerified}
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking...' : "I've Verified My Email"}
          </Button>

          <Button
            variant="outline"
            className="w-full"
            disabled={resending}
            onClick={handleResend}
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </Button>
        </CardContent>

        <CardFooter className="justify-center pt-1">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={() => void logout()}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
