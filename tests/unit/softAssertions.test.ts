import { SoftAssertions } from '../../src/testing/SoftAssertions';

describe('SoftAssertions', () => {
  it('permite acumular varias verificaciones sin fallar mientras quedan pendientes', () => {
    const soft = new SoftAssertions();
    soft.expectStatus(200, 200);
    soft.expectProperty('board-1', 'El id debe existir');
    expect(soft.failuresSnapshot).toEqual([]);
  });

  it('acumula fallos y presenta un resumen descriptivo', () => {
    const soft = new SoftAssertions();
    soft.expectStatus(401, 200);
    soft.check(false, 'El nombre no coincide');
    expect(soft.failuresSnapshot).toHaveLength(2);
    expect(() => soft.assertAll()).toThrow(
      /Soft assertions fallidas \(2\).*El nombre no coincide/s
    );
  });
});
