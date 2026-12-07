export type ActionState = {
  error?: string;
  success?: string;
  orderId?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};
