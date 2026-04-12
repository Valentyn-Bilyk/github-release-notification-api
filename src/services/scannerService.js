const cron = require('node-cron');
const { pool } = require('../config/db');
const githubService = require('./githubService');

class ScannerService {
  constructor() {
    this.isScanning = false;
  }

  start() {
    console.log('Scanner Service started. Cron job scheduled.');

    cron.schedule('*/5 * * * *', async () => {
      if (this.isScanning) {
        console.log('Previous scan still running, skipping this tick...');
        return;
      }
      await this.scan();
    });
  }

  async scan() {
    this.isScanning = true;
    console.log(`[${new Date().toISOString()}] Starting GitHub release scan...`);

    try {
      const reposQuery = `
        SELECT DISTINCT repository
        FROM subscriptions
        WHERE is_active = true
      `;
      const { rows: repos } = await pool.query(reposQuery);

      for (const row of repos) {
        const repoPath = row.repository;
        try {
          const latestRelease = await githubService.getLatestRelease(repoPath);

          if (!latestRelease) continue;

          const latestTag = latestRelease.tag_name;

          const subscribersQuery = `
            SELECT id, email, last_seen_tag
            FROM subscriptions
            WHERE repository = $1 AND is_active = true
            AND (last_seen_tag IS NULL OR last_seen_tag != $2)
          `;
          const { rows: subscribers } = await pool.query(subscribersQuery, [repoPath, latestTag]);

          if (subscribers.length > 0) {
            console.log(
              `New release [${latestTag}] found for ${repoPath}! Notifying ${subscribers.length} users...`
            );

            for (const sub of subscribers) {
              await pool.query(
                `
                UPDATE subscriptions
                SET last_seen_tag = $1
                WHERE id = $2
                `,
                [latestTag, sub.id]
              );

              console.log(
                `[EMAIL SENT] To: ${sub.email} | Repo: ${repoPath} | New Version: ${latestTag}`
              );
            }
          }
        } catch (error) {
          if (error.status === 429) {
            console.error('GitHub Rate Limit hit during scan. Aborting current scan cycle.');
            break;
          }
          console.error(`Error scanning ${repoPath}:`, error.message);
        }
      }
    } catch (error) {
      console.error('Fatal error in Scanner:', error);
    } finally {
      this.isScanning = false;
      console.log(`[${new Date().toISOString()}] Scan cycle completed.`);
    }
  }
}

module.exports = new ScannerService();
