export function generatePassword(): string {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*';

  function pick(str: string, count: number) {
    return Array.from({ length: count }, () =>
      str[Math.floor(Math.random() * str.length)],
    );
  }

  const passwordArray = [
    ...pick(uppercase, 3),
    ...pick(lowercase, 2),
    ...pick(symbols, 2),
    ...pick(numbers, 3),
  ];

  // Shuffle
  for (let i = passwordArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [passwordArray[i], passwordArray[j]] = [
      passwordArray[j],
      passwordArray[i],
    ];
  }

  return passwordArray.join('');
}