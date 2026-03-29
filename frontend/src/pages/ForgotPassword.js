import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Pizza, Mail, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await forgotPassword(email);
    
    if (result.success) {
      setSuccess(true);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="forgot-password-success">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-[#2A9D8F] rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-4">
            Check your email
          </h2>
          <p className="text-[#6D6875] mb-8">
            We've sent a password reset link to <strong>{email}</strong>. 
            Please check your inbox and follow the instructions.
          </p>
          <Link to="/login">
            <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="back-to-login-button">
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="forgot-password-page">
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
          Forgot Password?
        </h2>
        <p className="text-[#6D6875] mb-8">
          No worries, we'll send you reset instructions.
        </p>

        {error && (
          <div className="mb-6 p-4 bg-[#E63946]/10 border border-[#E63946]/20 rounded-xl text-[#E63946] text-sm" data-testid="forgot-password-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="email" className="text-[#264653] font-medium">
              Email
            </Label>
            <div className="relative mt-2">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D6875]" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="pl-12 h-12 rounded-xl bg-white border-gray-200 focus:ring-[#E63946] focus:border-[#E63946]"
                required
                data-testid="forgot-password-email-input"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[#E63946] hover:bg-[#D62828] text-white rounded-full font-semibold text-base"
            data-testid="forgot-password-submit-button"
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

        <p className="mt-8 text-center text-[#6D6875]">
          <Link to="/login" className="text-[#E63946] font-semibold hover:underline inline-flex items-center" data-testid="back-to-login-link">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
