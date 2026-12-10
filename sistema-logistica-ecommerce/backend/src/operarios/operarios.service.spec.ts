import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Operario } from '../common/entities';
import { EstadoOperario, TipoOperario } from '../common/enums';
import { OperariosService } from './operarios.service';

describe('OperariosService', () => {
  let service: OperariosService;
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => x),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [OperariosService, { provide: getRepositoryToken(Operario), useValue: repo }],
    }).compile();
    service = module.get(OperariosService);
  });

  it('lists only active operators and applies the filters', async () => {
    repo.find.mockResolvedValue([]);
    await service.list(TipoOperario.PICKER, EstadoOperario.DISPONIBLE);
    expect(repo.find).toHaveBeenCalledWith({
      where: { activo: true, tipo: TipoOperario.PICKER, estadoActual: EstadoOperario.DISPONIBLE },
      order: { nombre: 'ASC' },
    });
  });

  it('creates an operator with an empty assignment list', async () => {
    const created = await service.create({ name: '  Ana  ', type: TipoOperario.REPARTIDOR });
    expect(created).toMatchObject({ nombre: 'Ana', tipo: TipoOperario.REPARTIDOR, pedidosAsignados: [] });
  });

  it('updates availability', async () => {
    repo.findOne.mockResolvedValue({ id: '1', estadoActual: EstadoOperario.DISPONIBLE });
    const op = await service.updateStatus('1', { status: EstadoOperario.DESCANSO });
    expect(op.estadoActual).toBe(EstadoOperario.DESCANSO);
  });

  it('rejects an unknown operator', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.updateStatus('x', { status: EstadoOperario.OFFLINE })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
