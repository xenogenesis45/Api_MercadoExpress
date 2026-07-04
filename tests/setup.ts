// Mock del pool de base de datos para aislar las pruebas
jest.mock('../src/config/database', () => {
  const mockQuery = jest.fn();
  return {
    __esModule: true,
    default: {
      query: mockQuery,
    },
    mockQuery,
  };
});

export {};
