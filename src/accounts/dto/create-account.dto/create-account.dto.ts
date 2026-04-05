export class CreateAccountDto {
  name: string;
  type: 'cash' | 'bank' | 'wallet';
}
