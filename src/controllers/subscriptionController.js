const subscriptionService = require('../services/subscriptionService');

class SubscriptionController {
  async subscribeUser(req, res, next) {
    const { email, repository } = req.body;
    try {
      const token = await subscriptionService.subscribe(email, repository);

      res.status(200).json({ message: 'Subscription pending confirmation', token });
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
    const { email, repository } = req.body;
    try {
      await subscriptionService.unsubscribe(email, repository);

      res.status(200).json({ message: 'Unsubscribed successfully' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SubscriptionController();
