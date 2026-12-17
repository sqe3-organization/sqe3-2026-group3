import Ajv from 'ajv';
import { boardSchema } from './board.schema';

// El validador se compila una sola vez y se reutiliza en todas las pruebas.
const ajv = new Ajv({ allErrors: true, strict: false });
export const validateBoard = ajv.compile(boardSchema);

export const graphQLErrorSchema = {
  type: 'object',
  required: ['errors', 'data'],
  properties: {
    errors: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', minLength: 1 },
          extensions: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              status_code: { type: 'integer' }
            },
            additionalProperties: true
          },
          path: { type: 'array', items: { type: 'string' } }
        },
        additionalProperties: true
      }
    },
    data: { type: ['object', 'null'] }
  },
  additionalProperties: true
};

export const validateGraphQLError = ajv.compile(graphQLErrorSchema);

/** Devuelve los errores del último validateBoard en texto, útil para mensajes de fallo. */
export function boardErrors(): string {
  return ajv.errorsText(validateBoard.errors);
}
