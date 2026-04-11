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
}

module.exports = new SubscriptionController();
