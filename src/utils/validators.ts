export const isValidPhone = (phone: string): boolean => {
  return /^[6-9]\d{9}$/.test(phone);
};

export const isValidFlat = (flat: string): boolean => {
  return /^[A-Za-z]-\d{3,4}$/.test(flat);
};

export const isValidOTP = (otp: string): boolean => {
  return /^\d{6}$/.test(otp);
};

export const isValidPlate = (plate: string): boolean => {
  return plate.trim().length >= 5;
};
