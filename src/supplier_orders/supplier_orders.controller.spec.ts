import { Test, TestingModule } from '@nestjs/testing';
import { SupplierOrdersController } from './supplier_orders.controller';

describe('SupplierOrdersController', () => {
  let controller: SupplierOrdersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SupplierOrdersController],
    }).compile();

    controller = module.get<SupplierOrdersController>(SupplierOrdersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
