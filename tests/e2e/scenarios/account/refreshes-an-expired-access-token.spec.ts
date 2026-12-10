import { say } from '@xy-code/testkit/model';

import { expect, scenario } from '../../support/scenario';

scenario(
  'refreshes an access token the account no longer accepts, and answers without asking the user to sign in again',
  { xyCodeAccount: 'only' },
  async ({ product, model, xycode }) => {
    model.script(say('Before the token expired.'), say('After the token expired.'));

    await product.signIn();
    await product.send('First question.');
    await product.waitIdle();
    await product.expectReply('Before the token expired.');
    const firstToken = xycode.accessToken;

    xycode.expireAccessToken();
    await product.send('Second question.');
    await product.waitIdle();
    await product.expectReply('After the token expired.');

    expect(model.requests('main')).toHaveLength(2);
    expect(xycode.signIns()).toHaveLength(1);
    expect(xycode.requests('refresh')).toHaveLength(1);
    expect(xycode.accessToken).not.toBe(firstToken);
    expect(xycode.requests('model').at(-1)?.accessToken).toBe(xycode.accessToken);
  },
);
