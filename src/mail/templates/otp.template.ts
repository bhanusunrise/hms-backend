export const otpTemplate = (otp: string) => {
  return {
    subject: 'Your OTP Code',
    html: `
      <div>
        <h2>Your OTP Code</h2>
        <p>Your code is: <b>${otp}</b></p>
        <p>This code expires in 5 minutes.</p>
      </div>
    `,
  };
};
