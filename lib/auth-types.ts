export type AuthState = {
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  checkEmail?: string;
};
