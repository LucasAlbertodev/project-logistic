import { Test, TestingModule } from '@nestjs/testing';
import { OperariosService } from './operarios.service';

describe('OperariosService', () => {
  let service: OperariosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OperariosService],
    }).compile();

    service = module.get<OperariosService>(OperariosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
