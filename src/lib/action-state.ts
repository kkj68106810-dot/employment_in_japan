export type FieldErrors = Partial<Record<string, string>>;

export type ActionState = {
  message: string;
  fieldErrors: FieldErrors;
} | null;

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors: FieldErrors };
