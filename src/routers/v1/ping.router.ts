import express from 'express';
import { pingHandler } from '../../controllers/index.controller';
import { pingSchema, validateRequestBody } from '../../validators';

const pingRouter = express.Router();

pingRouter.get('/', validateRequestBody(pingSchema), pingHandler); // TODO: Resolve this TS compilation issue

pingRouter.get('/health', (req, res) => {
    res.status(200).send('OK');
});

export default pingRouter;
