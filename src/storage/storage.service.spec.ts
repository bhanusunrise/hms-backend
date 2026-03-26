import { Test, TestingModule } from '@nestjs/testing';
import { StorgeService } from './storage.service';

describe('StorgeService', () => {
  let service: StorgeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StorgeService],
    }).compile();

    service = module.get<StorgeService>(StorgeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
