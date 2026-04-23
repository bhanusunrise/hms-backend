export const passwordTemplate = (name: string, password: string) => {
  return {
    subject: 'Your Account Password',
    html: `
      <div style="font-family: Arial; padding: 20px;">
        <h2>Welcome ${name} 🎉</h2>
        <p>Your account has been created successfully.</p>

        <p><b>Your temporary password:</b></p>
        <div style="font-size: 20px; font-weight: bold; margin: 10px 0;">
          ${password}
        </div>

        <p>Please login and change your password immediately.</p>

        <hr/>
        <small>This is an automated email.</small>
      </div>
    `,
  };
};
