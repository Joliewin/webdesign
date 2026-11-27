/**
 * Tests inject conceptual backend operations through this function type.
 * It intentionally defines no endpoint, protocol, or production contract.
 */
export type BackendOperation<Input, Output> = (input: Input) => Promise<Output>;
