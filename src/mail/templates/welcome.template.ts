export const welcomeTemplate = (name: string) => {
  return {
    subject: 'Welcome!',
    html: `
      <h1>Welcome ${name} 🎉</h1>
      <p>Thanks for joining our platform.</p>
    `,
  };
};
