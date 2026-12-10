import { say } from '@xy-code/testkit/model';

import { expect, scenario } from '../../support/scenario';

scenario(
  'signs a new install in to a XYCode account, chats with the model the account offers, and stays signed in after a restart',
  { xyCodeAccount: 'only' },
  async ({ product, model, xycode }) => {
    model.script(say('Hello from your XYCode plan.'), say('Still signed in.'));

    await product.signIn();
    await product.send('Hi there');
    await product.waitIdle();
    await product.expectReply('Hello from your XYCode plan.');

    await product.restart();
    await product.send('Are you still there?');
    await product.waitIdle();
    await product.expectReply('Still signed in.');

    const requests = model.requests('main');
    expect(requests).toHaveLength(2);
    expect(requests.map((request) => request.view.model)).toEqual([xycode.modelName, xycode.modelName]);
    expect(requests[1]?.texts('user').join('\n')).toContain('Hi there');
    expect(xycode.signIns()).toHaveLength(1);
    expect([...new Set(xycode.requests('model').map((request) => request.accessToken))]).toEqual([xycode.accessToken]);
  },
);
