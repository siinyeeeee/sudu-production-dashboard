export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const statuses = ['Pending', 'In Progress', 'Completed'];
export function validateOrder(body) {
  const { productName, quantity, dueDate } = body ?? {};
  if (typeof productName !== 'string' || !productName.trim() || productName.trim().length > 120) throw new ApiError(400, 'Product name must contain 1–120 characters.');
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000000) throw new ApiError(400, 'Quantity must be a positive integer up to 1 billion.');
  if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new ApiError(400, 'Due date must be YYYY-MM-DD.');
  const date = new Date(dueDate + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== dueDate || dueDate < '0001-01-01') throw new ApiError(400, 'Due date is not a valid calendar date.');
  return { productName: productName.trim(), quantity, dueDate };
}
export function validateTransition(current, next) {
  if (!statuses.includes(next)) throw new ApiError(400, 'Invalid status.');
  if (current === next) return;
  if (statuses.indexOf(next) !== statuses.indexOf(current)+1) throw new ApiError(409, 'Orders must progress from Pending to In Progress to Completed.');
}
export function priority(order, today = new Date().toISOString().slice(0,10)) {
  if (order.status === 'Completed') return 0;
  const days = (Date.parse(order.dueDate)-Date.parse(today))/86400000;
  return Math.round(70*Math.max(0,Math.min(1,(14-days)/14)) + 30*Math.min(1,order.quantity/1000));
}
export function listOptions(query) {
  const integer = (value, fallback, max) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value) || +value < 1 || +value > max) throw new ApiError(400,'Invalid pagination.');
    return +value;
  };
  const {status, search = ''} = query;
  if (status !== undefined && !statuses.includes(status)) throw new ApiError(400,'Invalid status filter.');
  if (typeof search !== 'string' || search.length > 120) throw new ApiError(400,'Invalid search.');
  return {page:integer(query.page,1,1000000),limit:integer(query.limit,20,100),status,search:search.trim()};
}
