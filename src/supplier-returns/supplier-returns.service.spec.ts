import { Test, TestingModule } from '@nestjs/testing';
import { SupplierReturnsService } from './supplier-returns.service';

describe('SupplierReturnsService', () => {
  let service: SupplierReturnsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SupplierReturnsService],
    }).compile();

    service = module.get<SupplierReturnsService>(SupplierReturnsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
