import { Injectable } from '@nestjs/common';

@Injectable()
export class BarcodeService {
  private barcodeStore = new Map<number, string>();

  handleScan(userId: number, value: string) {
    // 🔥 overwrite previous barcode
    this.barcodeStore.set(userId, value);

    // ⏱ auto delete after 60 seconds
    setTimeout(() => {
      this.barcodeStore.delete(userId);
    }, 60000);

    // 🔥 TODO: emit socket event (next step)
    console.log('User:', userId, 'Barcode:', value);

    return { success: true, value };
  }

  getLatest(userId: number) {
    return this.barcodeStore.get(userId) || null;
  }
}