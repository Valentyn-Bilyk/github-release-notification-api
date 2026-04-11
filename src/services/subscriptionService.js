const { pool } = require('../config/db');
const githubService = require('./githubService');
const crypto = require('crypto');

class SubscriptionService {
  async subscribe(email, repoPath) {
    if (!githubService.validateRepoFormat(repoPath)) {
      const error = new Error('Invalid repository format. Expected format: owner/repo');
      error.status = 400;
      throw error;
    }

    await githubService.checkRepoExists(repoPath);

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const insertSubscriptionQuery = `
        INSERT INTO subscriptions (email, repository)
        VALUES ($1, $2)
        ON CONFLICT (email, repository) DO NOTHING;
      `;
      await client.query(insertSubscriptionQuery, [email, repoPath]);

      const insertTokenQuery = `
        INSERT INTO tokens (email, repository, token, type, expires_at)
        VALUES ($1, $2, $3, $4, $5);
      `;
      await client.query(insertTokenQuery, [email, repoPath, token, 'confirm', expiresAt]);

      await client.query('COMMIT');

      return token;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async confirmSubscription(token) {
    const getTokenQuery = `
      SELECT email, repository
      FROM tokens
      WHERE token = $1 AND type = 'confirm' AND expires_at > CURRENT_TIMESTAMP
    `;
    const result = await pool.query(getTokenQuery, [token]);

    if (result.rows.length === 0) {
      const error = new Error('Invalid or expired token');
      error.status = 404;
      throw error;
    }

    const { email, repository } = result.rows[0];

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const updateSubscriptionQuery = `
        UPDATE subscriptions
        SET is_active = true
        WHERE email = $1 AND repository = $2
      `;
      await client.query(updateSubscriptionQuery, [email, repository]);

      const deleteTokenQuery = `
        DELETE FROM tokens
        WHERE token = $1
      `;
      await client.query(deleteTokenQuery, [token]);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async unsubscribe(email, repoPath) {
    const deleteSubscriptionQuery = `
      DELETE FROM subscriptions
      WHERE email = $1 AND repository = $2
      RETURNING *
      `;
    const result = await pool.query(deleteSubscriptionQuery, [email, repoPath]);

    if (result.rows.length === 0) {
      const error = new Error('Subscription not found');
      error.status = 404;
      throw error;
    }
  }
}

module.exports = new SubscriptionService();
