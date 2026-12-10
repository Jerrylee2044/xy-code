import { say } from '@xy-code/testkit/model';

import { expect, selfTest } from '../support/scenario';

selfTest('signOut', {
  positive: {
    'signs the user out, so the next sign-in gets a new token': {
      xyCodeAccount: 'only',
      run: async ({ product, model, xycode }) => {
        model.script(say('Signed in.'));
        await product.signIn();
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Signed in.');
        const token = xycode.accessToken;
        await product.signOut();
        await product.signIn();
        expect(xycode.accessToken).not.toBe(token);
        expect(xycode.requests('model').map((request) => request.accessToken)).toEqual([token]);
      },
    },
  },
  negative: {
    'fails when the scenario gave the product no account to sign out of': {
      run: async ({ product, model }) => {
        model.script(say('Still on the configured model.'));
        await expect(product.signOut()).rejects.toThrow('xyCodeAccount option');
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Still on the configured model.');
      },
    },
    'fails when nobody is signed in': {
      xyCodeAccount: 'only',
      run: async ({ product, model }) => {
        model.script(say('Signed in.'));
        await product.signIn();
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Signed in.');
        await product.signOut();
        await expect(product.signOut()).rejects.toThrow('nobody signed in');
        await product.expectReply('Signed in.');
      },
    },
  },
});
