import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Pizza, Lock, Eye, EyeOff, ArrowRight, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { resetPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    const result = await resetPassword(token, password);
    
    if (result.success) {
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="reset-password-invalid">
        <div className="w-full max-w-md text-center">
          <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-4">
            Invalid Reset Link
          </h2>
          <p className="text-[#6D6875] mb-8">
            This password reset link is invalid or has expired.
          </p>
          <Link to="/forgot-password">
            <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full">
              Request New Link
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="reset-password-success">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-[#2A9D8F] rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-4">
            Password Reset!
          </h2>
          <p className="text-[#6D6875] mb-8">
            Your password has been successfully reset. Redirecting to login...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="reset-password-page">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <div className="w-12 h-12 bg-[#E63946] rounded-full flex items-center justify-center">
            <Pizza className="w-7 h-7 text-white" />
          </div>
          <span className="text-2xl font-bold text-[#264653] font-['Outfit']">
            Pizza Builder <span className="text-[#E63946]">Pro</span>
          </span>
        </div>

        <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-2">
          Set New Password
        </h2>
        <p className="text-[#6D6875] mb-8">
          Enter your new password below.
        </p>

        {error && (
          <div className="mb-6 p-4 bg-[#E63946]/10 border border-[#E63946]/20 rounded-xl text-[#E63946] text-sm" data-testid="reset-password-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="password" className="text-[#264653] font-medium">
              New Password
            </Label>
            <div className="relative mt-2">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D6875]" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-12 pr-12 h-12 rounded-xl bg-white border-gray-200 focus:ring-[#E63946] focus:border-[#E63946]"
                required
                data-testid="reset-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6D6875] hover:text-[#264653]"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <Label htmlFor="confirmPassword" className="text-[#264653] font-medium">
              Confirm New Password
            </Label>
            <div className="relative mt-2">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D6875]" />
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-12 h-12 rounded-xl bg-white border-gray-200 focus:ring-[#E63946] focus:border-[#E63946]"
                required
                data-testid="reset-confirm-password-input"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[#E63946] hover:bg-[#D62828] text-white rounded-full font-semibold text-base"
            data-testid="reset-password-submit-button"
          >
            {loading ? (
              <div className="spinner" />
            ) : (
              <>
                Reset Password
                <ArrowRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
