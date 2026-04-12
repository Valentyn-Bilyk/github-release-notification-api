const subscriptionService = require('../services/subscriptionService');

class SubscriptionController {
  async subscribeUser(req, res, next) {
    const { email, repository } = req.body;
    try {
      const tokens = await subscriptionService.subscribe(email, repository);

      res.status(200).json({ message: 'Subscription pending', tokens });
    } catch (error) {
      next(error);
    }
  }

  async confirmSubscription(req, res, next) {
    const { token } = req.params;
    try {
      await subscriptionService.confirmSubscription(token);

      res.status(200).json({ message: 'Subscription confirmed successfully' });
    } catch (error) {
      next(error);
    }
  }

  async unsubscribe(req, res, next) {
    const { token } = req.params;
    try {
      await subscriptionService.unsubscribe(token);
      res.status(200).json({ message: 'Unsubscribed successfully' });
    } catch (error) {
      next(error);
    }
  }

  async getSubscriptions(req, res, next) {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ error: 'Client Error', message: 'Email query parameter is required' });
    }

    try {
      const repos = await subscriptionService.getActiveSubscriptions(email);
      res.status(200).json({ email, activeSubscriptions: repos });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SubscriptionController();
