const githubService = require('../src/services/githubService');

global.fetch = jest.fn();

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
    it('should return release data when status is 200', async () => {
      const mockReleaseData = { tag_name: 'v1.0.0' };
      global.fetch.mockResolvedValue({
        status: 200,
        json: async () => mockReleaseData,
      });

      const result = await githubService.getLatestRelease('facebook/react');

      expect(result).toEqual(mockReleaseData);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.github.com/repos/facebook/react/releases/latest',
        expect.any(Object)
      );
    });

    it('should return null when repository has no releases (status 404)', async () => {
      global.fetch.mockResolvedValue({ status: 404 });

      const result = await githubService.getLatestRelease('fake/repo');

      expect(result).toBeNull();
    });

    it('should throw an error on rate limit (status 403 or 429)', async () => {
      global.fetch.mockResolvedValue({ status: 429 });

      await expect(githubService.getLatestRelease('facebook/react')).rejects.toThrow(
        'GitHub API Rate Limit exceeded'
      );
    });
  });
});
