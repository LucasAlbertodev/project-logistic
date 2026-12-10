import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Operario } from '../common/entities';
import { EstadoOperario, TipoOperario } from '../common/enums';
import { CreateOperatorDto, UpdateOperatorStatusDto } from './dto/operator.dto';

@Injectable()
export class OperariosService {
  constructor(@InjectRepository(Operario) private readonly repo: Repository<Operario>) {}

  list(type?: TipoOperario, status?: EstadoOperario) {
    return this.repo.find({
      where: { activo: true, ...(type && { tipo: type }), ...(status && { estadoActual: status }) },
      order: { nombre: 'ASC' },
    });
  }

  create(dto: CreateOperatorDto) {
    return this.repo.save(
      this.repo.create({
        nombre: dto.name.trim(),
        tipo: dto.type,
        email: dto.email,
        telefono: dto.phone,
        pedidosAsignados: [],
      }),
    );
  }

  async updateStatus(id: string, dto: UpdateOperatorStatusDto) {
    const op = await this.repo.findOne({ where: { id } });
    if (!op) throw new NotFoundException('Operario no encontrado');
    op.estadoActual = dto.status;
    return this.repo.save(op);
  }
}
