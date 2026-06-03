let counter = 0;

export function generateId() {
  counter++;
  const timestamp = Date.now();
  return `${timestamp}-${counter}`;
}
