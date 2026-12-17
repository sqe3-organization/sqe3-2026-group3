import { validateBoard, validateGraphQLError } from '../../src/schemas/validate';

describe('Validación de esquemas JSON', () => {
  it('acepta una respuesta de board válida', () => {
    expect(
      validateBoard({
        id: '123',
        name: 'Board QA',
        board_kind: 'public',
        state: 'active',
        description: null
      })
    ).toBe(true);
  });

  it('rechaza una propiedad obligatoria ausente', () => {
    expect(validateBoard({ id: '123', name: 'Board QA', board_kind: 'public' })).toBe(false);
  });

  it('rechaza un tipo de dato incorrecto', () => {
    expect(
      validateBoard({ id: 123, name: 'Board QA', board_kind: 'public', state: 'active' })
    ).toBe(false);
  });

  it('rechaza formatos inválidos', () => {
    expect(
      validateBoard({ id: 'no-numerico', name: 'Board QA', board_kind: 'public', state: 'active' })
    ).toBe(false);
  });

  it('rechaza una estructura de error incorrecta', () => {
    expect(validateGraphQLError({ data: null, errors: [{ extensions: {} }] })).toBe(false);
  });

  it('acepta una estructura de error GraphQL válida', () => {
    expect(
      validateGraphQLError({
        data: null,
        errors: [
          { message: 'No autorizado', extensions: { code: 'NOT_AUTHENTICATED', status_code: 401 } }
        ]
      })
    ).toBe(true);
  });
});
