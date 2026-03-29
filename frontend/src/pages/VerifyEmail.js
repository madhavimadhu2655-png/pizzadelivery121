import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Pizza, Check, X, Loader } from 'lucide-react';
import { Button } from '../components/ui/button';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { verifyEmail } = useAuth();

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setError('Invalid verification link');
        setLoading(false);
        return;
      }

      const result = await verifyEmail(token);
      
      if (result.success) {
        setSuccess(true);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };

    verify();
  }, [token, verifyEmail]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="verify-email-loading">
        <div className="w-full max-w-md text-center">
          <Loader className="w-16 h-16 text-[#E63946] mx-auto animate-spin" />
          <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mt-6 mb-2">
            Verifying your email...
          </h2>
          <p className="text-[#6D6875]">
            Please wait while we verify your email address.
          </p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="verify-email-success">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-[#2A9D8F] rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-4">
            Email Verified!
          </h2>
          <p className="text-[#6D6875] mb-8">
            Your email has been successfully verified. You can now enjoy all features of Pizza Builder Pro!
          </p>
          <Link to="/dashboard">
            <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="go-to-dashboard-button">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FCFBF7] p-8" data-testid="verify-email-error">
      <div className="w-full max-w-md text-center">
        <div className="w-20 h-20 bg-[#E63946] rounded-full flex items-center justify-center mx-auto mb-6">
          <X className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-4">
          Verification Failed
        </h2>
        <p className="text-[#6D6875] mb-8">
          {error || 'The verification link is invalid or has expired.'}
        </p>
        <Link to="/login">
          <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="back-to-login-button">
            Back to Login
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default VerifyEmail;
