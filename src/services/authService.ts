export const requestOTP = async (phone: string, flatNumber: string): Promise<{ success: boolean }> => {
  console.log(`Mock OTP sent to ${phone} for flat ${flatNumber}`);
  return { success: true };
};

export const verifyOTP = async (otp: string): Promise<{ valid: boolean }> => {
  return { valid: otp === '123456' };
};
