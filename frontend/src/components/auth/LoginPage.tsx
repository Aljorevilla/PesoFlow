import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';

export function LoginPage() {
  const { login, signup, loginWithGoogle, isFirebaseEnabled } = useAuth();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Separate Sign Up Modal state
  const [signupOpen, setSignupOpen] = useState(false);
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupError, setSignupError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSubmitting(true);
    const result = await login(loginEmail, loginPassword);
    setSubmitting(false);
    if (!result.ok) {
      setLoginError(result.error ?? 'Failed to log in.');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    setSubmitting(true);
    const result = await signup(signupEmail, signupPassword);
    setSubmitting(false);
    if (!result.ok) {
      setSignupError(result.error ?? 'Failed to create account.');
    } else {
      setSignupOpen(false);
    }
  };

  const handleGoogle = async () => {
    setLoginError(null);
    setSubmitting(true);
    const result = await loginWithGoogle();
    setSubmitting(false);
    if (!result.ok) {
      setLoginError(result.error ?? 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-screen bg-muted/40 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left: Facebook-style Brand Showcase */}
        <div className="text-center lg:text-left space-y-4 px-2">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <img
              src="/pesoflow-logo.jpg"
              alt="PesoFlow logo"
              className="h-14 w-14 rounded-2xl object-cover shadow-md"
            />
            <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
              Peso<span className="text-emerald-600">Flow</span>
            </span>
          </div>
          <p className="text-lg sm:text-xl text-foreground/80 max-w-md mx-auto lg:mx-0 leading-relaxed">
            Track your salary, forecast upcoming cutoffs, and stay on top of every peso.
          </p>
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
            <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
              Salary &amp; Forecasts
            </span>
            <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
              Cutoff Budgets
            </span>
            <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
              Bills Calendar
            </span>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-md mx-auto">
          <Card className="shadow-xl border-0 ring-1 ring-border/60">
            <form onSubmit={handleLogin}>
              <CardContent className="pt-6 space-y-3.5">
                {loginError && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {loginError}
                  </div>
                )}

                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type={isFirebaseEnabled ? 'email' : 'text'}
                    placeholder={isFirebaseEnabled ? 'Email address' : 'Username (admin)'}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="h-11 pl-10 text-base"
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="Password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="h-11 pl-10 text-base"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 text-base font-semibold"
                  disabled={submitting}
                >
                  {submitting ? 'Logging in...' : 'Log In'}
                </Button>
              </CardContent>

              <CardFooter className="flex flex-col gap-3 pt-2 pb-6">
                {isFirebaseEnabled ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-10"
                      disabled={submitting}
                      onClick={handleGoogle}
                    >
                      Continue with Google
                    </Button>

                    <Separator className="my-1" />

                    <Button
                      type="button"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 h-10"
                      onClick={() => {
                        setSignupError(null);
                        setSignupOpen(true);
                      }}
                    >
                      Create new account
                    </Button>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground text-center">
                    Local mode: <span className="font-medium text-foreground">admin</span> /{' '}
                    <span className="font-medium text-foreground">admin</span>
                  </p>
                )}
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>

      {/* Separate Sign Up Modal */}
      <Dialog open={signupOpen} onOpenChange={setSignupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Sign Up</DialogTitle>
            <DialogDescription>
              Create a new PesoFlow account. It&apos;s quick and easy.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSignup} className="space-y-4">
            {signupError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {signupError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="signup-email">Gmail Address</Label>
              <Input
                id="signup-email"
                type="email"
                placeholder="you@gmail.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <p className="text-xs text-muted-foreground">
                Only @gmail.com addresses are allowed for registration.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">New Password</Label>
              <Input
                id="signup-password"
                type="password"
                placeholder="At least 6 characters"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-10"
                disabled={submitting}
              >
                {submitting ? 'Creating account...' : 'Sign Up'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
