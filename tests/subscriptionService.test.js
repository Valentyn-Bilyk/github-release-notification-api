jest.mock('../src/config/db', () => {
  const mClient = {
    query: jest.fn(),
    release: jest.fn(),
  };

  const mPool = {
    connect: jest.fn().mockResolvedValue(mClient),
    query: jest.fn(),
  };
  return { pool: mPool };
});

jest.mock('../src/config/redis', () => ({
  get: jest.fn(),
  set: jest.fn(),
  on: jest.fn(),
}));

const { pool } = require('../src/config/db');
const subscriptionService = require('../src/services/subscriptionService');

describe('SubscriptionService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('confirmSubscription', () => {
    it('should activate subscription and delete token successfully', async () => {
      const mockToken = 'valid-token-123';

      pool.query.mockResolvedValueOnce({
        rows: [{ email: 'test@example.com', repository: 'facebook/react' }],
      });

      const client = await pool.connect();
      client.query.mockResolvedValue();

      await subscriptionService.confirmSubscription(mockToken);

      expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('SELECT email, repository'), [
        mockToken,
      ]);

      expect(client.query).toHaveBeenNthCalledWith(1, 'BEGIN');
      expect(client.query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('UPDATE subscriptions'),
        ['test@example.com', 'facebook/react']
      );
      expect(client.query).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining('DELETE FROM tokens'),
        [mockToken]
      );
      expect(client.query).toHaveBeenNthCalledWith(4, 'COMMIT');

      expect(client.release).toHaveBeenCalled();
    });

    it('should throw 404 error if token is invalid or expired', async () => {
      const mockToken = 'invalid-token';

      pool.query.mockResolvedValueOnce({ rows: [] });

      try {
        await subscriptionService.confirmSubscription(mockToken);
      } catch (error) {
        expect(error.message).toBe('Invalid or expired token');
        expect(error.status).toBe(404);
      }

      const client = await pool.connect();
      expect(client.query).not.toHaveBeenCalledWith('BEGIN');
    });
  });
});
