import { Test, TestingModule } from '@nestjs/testing';
import { LogisticaGateway } from './logistica.gateway';

describe('LogisticaGateway', () => {
  let gateway: LogisticaGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LogisticaGateway],
    }).compile();

    gateway = module.get<LogisticaGateway>(LogisticaGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
