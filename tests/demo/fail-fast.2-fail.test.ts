describe('Demo suite 2', () => {
  it('falla controladamente', () => {
    if (process.env.DEMO_FAIL_FAST === '1') {
      throw new Error('Fallo demostrativo aislado para validar --bail');
    }
    expect(true).toBe(true);
  });
});
