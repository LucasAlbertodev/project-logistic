import { EstadoPedido as E } from '../common/enums';
import { HAPPY_PATH, allowedNext, isTerminal } from './lifecycle';

describe('order lifecycle', () => {
  it('walks the happy path from payment to delivery', () => {
    const visited: E[] = [E.PAGO_CONFIRMADO];
    while (HAPPY_PATH[visited[visited.length - 1]]) {
      visited.push(HAPPY_PATH[visited[visited.length - 1]]!);
    }
    expect(visited).toEqual([
      E.PAGO_CONFIRMADO, E.EN_PREPARACION, E.EN_PICKING, E.EN_EMPAQUE,
      E.EN_CONTROL_CALIDAD, E.EN_ZONA_DESPACHO, E.EN_TRANSITO, E.ENTREGADO,
    ]);
  });

  it('every happy-path step is an allowed transition', () => {
    for (const [from, to] of Object.entries(HAPPY_PATH)) {
      expect(allowedNext(from as E)).toContain(to);
    }
  });

  it('does not allow skipping steps', () => {
    expect(allowedNext(E.PAGO_CONFIRMADO)).not.toContain(E.ENTREGADO);
    expect(allowedNext(E.EN_PICKING)).not.toContain(E.EN_TRANSITO);
  });

  it('finished orders cannot move', () => {
    for (const s of [E.ENTREGADO, E.CANCELADO, E.EXTRAVIADO, E.DEVUELTO_A_DEPOSITO]) {
      expect(isTerminal(s)).toBe(true);
      expect(allowedNext(s)).toEqual([]);
    }
  });

  it('a held order resumes only to the state it was held from, or is cancelled', () => {
    expect(allowedNext(E.RETENIDO, E.EN_EMPAQUE)).toEqual([E.EN_EMPAQUE, E.CANCELADO]);
    expect(allowedNext(E.RETENIDO)).toEqual([E.CANCELADO]);
  });
});
