import React, { useState, useCallback } from 'react';

const Signup = () => {
  const [step, setStep] = useState(1); // 1: Form, 2: Success
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    surname: '',
    email: '',
    phone: '+254',
    nationalId: '',
    dob: '',
    role: 'client',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});

  // Restrict names to letters and spaces only
  const handleNameKeyDown = (e) => {
    if (!/[a-zA-Z\s]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Tab' && e.key !== 'Delete') {
      e.preventDefault();
    }
  };

  const validateField = (name, value) => {
    const newErrors = { ...errors };

    switch (name) {
      case 'firstName':
      case 'surname':
        newErrors[name] = value.trim().length < 2 ? 'Must be at least 2 characters' : undefined;
        break;

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        newErrors.email = !emailRegex.test(value) ? 'Please enter a valid email address' : undefined;
        break;

      case 'phone':
        newErrors.phone = !/^\+254[17]\d{8}$/.test(value.replace(/\s/g, ''))
          ? 'Phone must be in format +254 7XXXXXXXX'
          : undefined;
        break;

      case 'nationalId':
        newErrors.nationalId = value.length !== 8 || !/^\d{8}$/.test(value)
          ? 'National ID must be exactly 8 digits'
          : undefined;
        break;

      case 'dob':
        if (formData.role !== 'client' && !value) {
          newErrors.dob = 'Date of birth is required';
        } else if (value) {
          const age = calculateAge(value);
          if (formData.role !== 'client' && (age < 18 || age > 50)) {
            newErrors.dob = 'Age must be between 18 and 50 for staff/guards';
          } else {
            delete newErrors.dob;
          }
        }
        break;

      case 'password':
        newErrors.password = value.length < 8 || value.length > 12
          ? 'Password must be 8-12 characters'
          : undefined;
        break;

      case 'confirmPassword':
        newErrors.confirmPassword = value && value !== formData.password
          ? 'Passwords do not match'
          : undefined;
        break;

      default:
        break;
    }

    setErrors(newErrors);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let sanitizedValue = value;

    if (name === 'email') sanitizedValue = value.replace(/\s/g, '');
    else if (name === 'phone') sanitizedValue = value.replace(/[^0-9+]/g, '');
    else if (name === 'nationalId') sanitizedValue = value.replace(/\D/g, '').slice(0, 8);
    else if (['firstName', 'surname'].includes(name)) sanitizedValue = value.replace(/[^a-zA-Z\s]/g, '');

    setFormData(prev => ({ ...prev, [name]: sanitizedValue }));

    if (errors[name]) validateField(name, sanitizedValue);
  };

  const calculateAge = (dob) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.surname.trim()) newErrors.surname = 'Surname is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.phone) newErrors.phone = 'Phone number is required';
    if (!formData.nationalId) newErrors.nationalId = 'National ID is required';
    if (formData.role !== 'client' && !formData.dob) newErrors.dob = 'Date of birth is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // ==================== REGISTER ====================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    if (!validateForm()) {
      setIsSubmitting(false);
      return;
    }

    if (formData.role !== 'client') {
      const age = calculateAge(formData.dob);
      if (age < 18 || age > 50) {
        setErrors(prev => ({ ...prev, dob: 'Age must be between 18 and 50 for staff/guards' }));
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const response = await fetch('/api/users/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          surname: formData.surname,
          email: formData.email,
          phone: formData.phone,
          idNumber: formData.nationalId,        // ← Important: Sending as idNumber
          dob: formData.dob,
          role: formData.role,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Registration failed');
      }

      // Success
      setRegisteredEmail(formData.email);
      setSuccessMessage(data.message || "A welcome email has been sent to your address.");
      setStep(2);

    } catch (error) {
      console.error('Signup error:', error);
      alert(error.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        {/* Step 1: Registration Form */}
        {step === 1 && (
          <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white shadow-xl rounded-3xl">
            <div className="mb-4 text-center">
              <h2 className="text-3xl font-bold text-green-800">Create Account</h2>
              <p className="mt-2 text-green-700">Join us in a few simple steps</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block mb-1 text-sm font-medium text-green-800">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  onKeyDown={handleNameKeyDown}
                  className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                  placeholder="Gisore"
                  required
                />
                {errors.firstName && <p className="mt-1 text-sm text-red-500">{errors.firstName}</p>}
              </div>

              <div>
                <label htmlFor="surname" className="block mb-1 text-sm font-medium text-green-800">
                  Surname <span className="text-red-500">*</span>
                </label>
                <input
                  id="surname"
                  name="surname"
                  type="text"
                  value={formData.surname}
                  onChange={handleChange}
                  onKeyDown={handleNameKeyDown}
                  className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                  placeholder="Lawring"
                  required
                />
                {errors.surname && <p className="mt-1 text-sm text-red-500">{errors.surname}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block mb-1 text-sm font-medium text-green-800">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                placeholder="mansonsurv@gmail.com"
                required
              />
              {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="phone" className="block mb-1 text-sm font-medium text-green-800">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                name="phone"
                maxLength={13}
                value={formData.phone}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                placeholder="+254 712345678"
                required
              />
              {errors.phone && <p className="mt-1 text-sm text-red-500">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="nationalId" className="block mb-1 text-sm font-medium text-green-800">
                National ID <span className="text-red-500">*</span>
              </label>
              <input
                id="nationalId"
                name="nationalId"
                maxLength={8}
                value={formData.nationalId}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                placeholder="12345678"
                required
              />
              {errors.nationalId && <p className="mt-1 text-sm text-red-500">{errors.nationalId}</p>}
            </div>

            <div>
              <label htmlFor="role" className="block mb-1 text-sm font-medium text-green-800">
                Role <span className="text-red-500">*</span>
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full p-3 bg-white border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
              >
                <option value="client">Client</option>
                <option value="staff">Staff</option>
                <option value="guard">Guard</option>
              </select>
            </div>

            {formData.role !== 'client' && (
              <div>
                <label htmlFor="dob" className="block mb-1 text-sm font-medium text-green-800">
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <input
                  id="dob"
                  name="dob"
                  type="date"
                  value={formData.dob}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                  required
                />
                {errors.dob && <p className="mt-1 text-sm text-red-500">{errors.dob}</p>}
              </div>
            )}

            <div>
              <label htmlFor="password" className="block mb-1 text-sm font-medium text-green-800">
                Password (8-12 characters) <span className="text-red-500">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                minLength={8}
                maxLength={12}
                value={formData.password}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                placeholder="••••••••"
                required
              />
              {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block mb-1 text-sm font-medium text-green-800">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 outline-none rounded-xl focus:ring-2 focus:ring-green-700 focus:border-green-700"
                placeholder="••••••••"
                required
              />
              {errors.confirmPassword && <p className="mt-1 text-sm text-red-500">{errors.confirmPassword}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 mt-6 text-lg font-semibold text-white transition-all bg-green-800 shadow-md hover:bg-green-900 disabled:bg-green-700 rounded-2xl"
            >
              {isSubmitting ? 'Processing...' : 'Continue Registration'}
            </button>
          </form>
        )}

        {/* Step 2: Success Screen */}
        {step === 2 && (
          <div className="p-8 text-center bg-white shadow-xl rounded-3xl">
            <div className="mb-6 text-6xl">✅</div>
            
            <h2 className="mb-3 text-3xl font-bold text-green-800">Account Created Successfully!</h2>
            
            <p className="mb-8 text-green-700">
              {successMessage || `A welcome email has been sent to ${registeredEmail}`}
            </p>

            <div className="p-6 mb-8 text-left border border-green-200 bg-green-50 rounded-2xl">
              <p className="mb-2 font-medium text-green-800">Your account is currently under review.</p>
              <p className="text-green-600">
                Please wait for approval from HR / Concerned Officer. 
                You will receive another email notification once your account is approved.
              </p>
            </div>

            <button
              onClick={() => window.location.href = "/login"}
              className="w-full py-4 text-lg font-semibold text-white transition-all bg-green-800 hover:bg-green-900 rounded-2xl"
            >
              Go to Login
            </button>

            <p className="mt-6 text-sm text-green-600">
              Please check your inbox and spam folder
            </p>
          </div>
        )}

      </div>
    </div>
  );
};

export default Signup;