jest.mock('../src/config/redis', () => ({
  get: jest.fn(),
  set: jest.fn(),
  on: jest.fn(),
}));

global.fetch = jest.fn();

const redisClient = require('../src/config/redis');
const githubService = require('../src/services/githubService');

describe('GitHubService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateRepoFormat', () => {
    it('should return true for valid repository formats', () => {
      expect(githubService.validateRepoFormat('facebook/react')).toBe(true);
      expect(githubService.validateRepoFormat('my-user_name/my.repo-123')).toBe(true);
    });

    it('should return false for invalid repository formats', () => {
      expect(githubService.validateRepoFormat('facebook')).toBe(false);
      expect(githubService.validateRepoFormat('/react')).toBe(false);
    });
  });

  describe('getLatestRelease', () => {
    const mockReleaseData = { tag_name: 'v1.0.0' };

    it('should return cached data if available in Redis (Cache Hit)', async () => {
      redisClient.get.mockResolvedValue(JSON.stringify(mockReleaseData));

      const result = await githubService.getLatestRelease('facebook/react');

      expect(result).toEqual(mockReleaseData);
      expect(global.fetch).not.toHaveBeenCalled();
      expect(redisClient.get).toHaveBeenCalledWith('github_release:facebook/react');
    });

    it('should fetch from GitHub and cache if not in Redis (Cache Miss)', async () => {
      redisClient.get.mockResolvedValue(null);
      global.fetch.mockResolvedValue({
        status: 200,
        json: async () => mockReleaseData,
      });

      const result = await githubService.getLatestRelease('facebook/react');

      expect(result).toEqual(mockReleaseData);
      expect(global.fetch).toHaveBeenCalled();
      expect(redisClient.set).toHaveBeenCalledWith(
        'github_release:facebook/react',
        JSON.stringify(mockReleaseData),
        'EX',
        600
      );
    });

    it('should return null and cache it when repository has no releases (status 404)', async () => {
      redisClient.get.mockResolvedValue(null);
      global.fetch.mockResolvedValue({ status: 404 });

      const result = await githubService.getLatestRelease('fake/repo');

      expect(result).toBeNull();
      expect(redisClient.set).toHaveBeenCalledWith(
        'github_release:fake/repo',
        JSON.stringify(null),
        'EX',
        600
      );
    });

    it('should throw an error on rate limit (status 403 or 429)', async () => {
      redisClient.get.mockResolvedValue(null);
      global.fetch.mockResolvedValue({ status: 429 });

      await expect(githubService.getLatestRelease('facebook/react')).rejects.toThrow(
        'GitHub API Rate Limit exceeded'
      );
    });
  });
});
