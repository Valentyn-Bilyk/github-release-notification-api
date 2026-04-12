const redisClient = require('../config/redis');

class GitHubService {
  validateRepoFormat(repoPath) {
    const regex = /^[\w.-]+\/[\w.-]+$/;
    return regex.test(repoPath);
  }

  async checkRepoExists(repoPath) {
    try {
      const response = await fetch(`https://api.github.com/repos/${repoPath}`, {
        method: 'GET',
        headers: {
          'User-Agent': 'github-release-notification-api',
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (response.status === 200) {
        return true;
      }

      if (response.status === 404) {
        const error = new Error(`Repository '${repoPath}' not found on GitHub`);
        error.status = 404;
        throw error;
      }

      if (response.status === 403 || response.status === 429) {
        const error = new Error('GitHub API rate limit exceeded');
        error.status = 429;
        throw error;
      }

      const error = new Error('Unexpected error from GitHub API');
      error.status = response.status;
      throw error;
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new Error(`Failed to fetch from GitHub: ${error.message}`);
    }
  }

  async getLatestRelease(repoPath) {
    const cacheKey = `github_release:${repoPath}`;
    const cachedData = await redisClient.get(cacheKey);

    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const response = await fetch(`https://api.github.com/repos/${repoPath}/releases/latest`, {
      method: 'GET',
      headers: {
        'User-Agent': 'github-release-notification-api',
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (response.status === 200) {
      const data = await response.json();

      await redisClient.set(cacheKey, JSON.stringify(data), 'EX', 600);

      return data;
    }

    if (response.status === 404) {
      await redisClient.set(cacheKey, JSON.stringify(null), 'EX', 600);

      return null;
    }

    if (response.status === 403 || response.status === 429) {
      const error = new Error('GitHub API Rate Limit exceeded');
      error.status = 429;
      throw error;
    }

    throw new Error(`GitHub API returned status ${response.status}`);
  }
}

module.exports = new GitHubService();
