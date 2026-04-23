import { Test, TestingModule } from '@nestjs/testing';
import { SupplierReturnsController } from './supplier-returns.controller';

describe('SupplierReturnsController', () => {
  let controller: SupplierReturnsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SupplierReturnsController],
    }).compile();

    controller = module.get<SupplierReturnsController>(
      SupplierReturnsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
