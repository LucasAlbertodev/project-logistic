import { Test, TestingModule } from '@nestjs/testing';
import { OperariosController } from './operarios.controller';

describe('OperariosController', () => {
  let controller: OperariosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OperariosController],
    }).compile();

    controller = module.get<OperariosController>(OperariosController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
