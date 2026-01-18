const router = require('express').Router();
const { celebrate, Joi } = require('celebrate');
const auth = require('../middleware/auth');
// const {  } = require('../controllers/users');

router.post('/upload', celebrate({
    body: Joi.object().keys({
        email: Joi.string().email().required(),
        password: Joi.string().required().min(8),
    }),
}), auth, login);

module.exports = router;
