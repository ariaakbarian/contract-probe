export default {
  cases: [{ name: 'same', input: { count: 1 } }],
  left: { name: 'left', async validateBatch(inputs: unknown[]) {
    return inputs.map(value => ({ success: true, value }));
  } },
  right: { name: 'right', async validateBatch(inputs: unknown[]) {
    return inputs.map(value => ({ success: true, value }));
  } }
};
